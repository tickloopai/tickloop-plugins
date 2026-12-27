// Photographs every beat of an act in a real browser that is on this machine: node browser.mjs <page.html> <act> <folder for the pictures> [phone|wide]
// The page comes from stage/build.mjs. Chrome, Chromium or Edge, or the program named in CHROME; without one it says so, and the sketch is all there is.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const PROGRAMS = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'];
const WINDOWS = { phone: { width: 390, height: 800, deviceScaleFactor: 2, mobile: true }, wide: { width: 1280, height: 756, deviceScaleFactor: 1, mobile: false } };
const LATE = 0.8, OPENS_WITHIN = 30000, SETTLES = 250, SAYS_WITHIN = 1000; // the part of a beat that is photographed; the rest in milliseconds
const REASON_LINES = 3;
const [page, act, to, shape = 'phone'] = process.argv.slice(2);
if (!to || !WINDOWS[shape]) throw new Error('node browser.mjs <page.html> <act> <folder for the pictures> [phone|wide]');
const program = PROGRAMS.find(one => one && existsSync(one));
if (!program || typeof WebSocket === 'undefined') {
  console.log(program ? 'not looked at in a browser: this needs node 22 or later' : 'not looked at in a browser: there is no Chrome, Chromium or Edge here. Name one with CHROME=<program>, or say in your report that only the sketch was looked at.');
  process.exit(2);
}

/** Why a browser ended, out of all it said: a crash prints its stack and registers after the reason. */
function reasonIn(said) {
  const lines = said.split(/\r?\n/).filter(line => line.trim());
  const telling = [/fatal/i, /error/i].map(kind => lines.filter(line => kind.test(line))).find(found => found.length) ?? lines;
  return telling.slice(0, REASON_LINES).join('\n');
}

// A profile of its own, and a keychain of its own: the person's passwords are never asked for.
const profile = mkdtempSync(join(tmpdir(), 'shop-browser-'));
const browser = spawn(program, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--use-mock-keychain', '--password-store=basic', '--mute-audio', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wait = ms => new Promise(done => setTimeout(done, ms));
let failed = false;
try {
  const address = await new Promise((done, fail) => {
    let said = '';
    browser.stderr.on('data', piece => { said += piece; const found = said.match(/ws:\/\/\S+/); if (found) done(found[0]); });
    const ended = () => fail(new Error(`the browser ended: ${reasonIn(said)}`));
    // `close` comes once all it said is read, and a child that outlives the browser holds it back.
    browser.on('close', ended);
    browser.on('exit', () => setTimeout(ended, SAYS_WITHIN).unref());
    setTimeout(() => fail(new Error('the browser did not start')), OPENS_WITHIN).unref();
  });
  const socket = new WebSocket(address), waiting = new Map(), errors = [];
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('the browser does not answer')); });
  let last = 0, broken; // what the page threw and nobody caught: the stage stops at it
  socket.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (id) { const { done, fail } = waiting.get(id); waiting.delete(id); error ? fail(new Error(error.message)) : done(result); }
    if (method === 'Runtime.exceptionThrown') { const { exception, text } = params.exceptionDetails, thrown = exception?.description ?? text; broken ??= thrown; errors.push(thrown); }
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map(({ value, description }) => value ?? description).join(' '));
    if (method === 'Network.requestWillBeSent' && /^https?:/.test(params.request.url)) errors.push(`asked for ${params.request.url}`);
  };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { waiting.set(++last, { done, fail }); socket.send(JSON.stringify({ id: last, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const ask = (method, params) => send(method, params, sessionId);
  const run = async expression => { const { result, exceptionDetails } = await ask('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (broken) throw new Error(`the stage broke down: ${broken}`); if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text); return result.value; };
  const until = async (expression, what) => { for (let ms = 0; ms < OPENS_WITHIN; ms += SETTLES) { if (await run(expression)) return; await wait(SETTLES); } throw new Error(`${what}${errors.length ? `: ${errors.join('; ')}` : ''}`); };

  for (const domain of ['Page', 'Runtime', 'Network']) await ask(`${domain}.enable`);
  await ask('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
  await ask('Emulation.setDeviceMetricsOverride', WINDOWS[shape]);
  // The stage hands its workings to a `checkStage` that is there before the page's own scripts: a function that answers them.
  await ask('Page.addScriptToEvaluateOnNewDocument', { source: 'window.checkStage = workings => { window.askStage = workings; };' });
  await ask('Page.navigate', { url: pathToFileURL(resolve(page)).href });
  await until('!!window.askStage && !!document.querySelector("#still.is-over")', 'the page did not open');
  const lot = await run(`askStage().lots.find(({ id }) => id.endsWith(${JSON.stringify(`/${act}`)}))?.id`);
  if (!lot) throw new Error(`no act "${act}" on this page`);
  await run(`askStage().lot.id === ${JSON.stringify(lot)} || document.querySelector('[data-stop=${JSON.stringify(lot)}]').click()`);
  await until(`askStage().lot.id === ${JSON.stringify(lot)} && !askStage().isTravelling`, `the page did not go to "${act}"`);
  await run('askStage().jump(0)');
  const beats = await run('askStage().play.stage.beats.map(({ name, start, seconds }) => ({ name, start, seconds }))');
  mkdirSync(to, { recursive: true });
  for (const [i, { name, start, seconds }] of beats.entries()) {
    await run(`askStage().jump(${start + seconds * LATE - SETTLES / 1000}); new Promise(done => setTimeout(done, ${SETTLES}))`);
    const { data } = await ask('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(to, `${act}-${shape}-${String(i + 1).padStart(2, '0')}-${name}.png`), Buffer.from(data, 'base64'));
  }
  for (const error of errors) console.log(`FAIL ${error}`);
  console.log(`${to}: ${beats.length} beats of ${act} in a browser, ${shape}; ${errors.length} errors`);
  failed = errors.length > 0;
  await send('Browser.close').catch(() => {});
  socket.close();
} finally {
  browser.kill();
  await wait(SETTLES);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
process.exitCode = failed ? 1 : 0;
