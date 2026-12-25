// Puts a held talk in the place of an act's rehearsal, every turn whole and copied by machine:
// node record.mjs <folder of a shop> <act> <file> [<file> ...]
// A file is one answer of ChatRead, saved as it came: {"status", "messages", "before", "total_exchanges"}. ChatRead gives the last round only, so save one file for each step back with `before`, in any order; a round that comes twice is taken once.
// Refuses a talk that still runs, an answer that was not finished, a question or an answer that is missing, and fewer or more rounds than ChatRead counted.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const FINISHED = ['completed', 'done'];
const refuse = why => { throw new Error(why); };
const [folder, act, ...files] = process.argv.slice(2);
if (!files.length) refuse('node record.mjs <folder of a shop> <act> <file> [<file> ...]');
const record = join(resolve(folder), 'records', `${act}.json`);
if (!existsSync(record)) refuse(`no ${record}: an act on a talk gets one from open.mjs`);
const { person } = JSON.parse(readFileSync(record, 'utf8')), pages = files.map(file => ({ file, ...JSON.parse(readFileSync(file, 'utf8')) }));
for (const { file, status = 'done' } of pages) if (status !== 'done') refuse(`${file}: the talk is not done but "${status}"`);

const isAsked = ({ role }) => role === 'user';
const byTime = new Map(pages.flatMap(({ messages }) => messages).map(message => [`${message.created_at} ${isAsked(message) ? 0 : 1}`, message])); // a question and its answer carry the same time
const messages = [...byTime].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, message]) => message);
messages.forEach((message, i) => {
  if (isAsked(message) !== (i % 2 === 0)) refuse(`a question or an answer is missing before ${message.created_at}`);
  if (!FINISHED.includes(message.status ?? 'done')) refuse(`the answer of ${message.created_at} was not finished but "${message.status}"`);
});
if (messages.length % 2) refuse('the last question has no answer yet');
const rounds = messages.length / 2, counted = Math.max(0, ...pages.map(({ total_exchanges = 0 }) => total_exchanges));
if (counted && counted !== rounds) refuse(`the talk has ${counted} rounds, the files hold ${rounds}; go back with \`before\` until it is null`);

const textOf = parts => parts.filter(({ type }) => type === 'text').map(({ text }) => text).join('\n\n');
/** What was said in a message, in order: a `follow_up` in an answer is what the person added while it was being written. */
function turnsOf({ role, parts }) {
  const who = role === 'user' ? person : 'AI', said = [{ who, parts: [] }];
  for (const part of parts) {
    if (part.type === 'follow_up' && !part.origin) said.push({ who: person, parts: part.content }, { who, parts: [] });
    else said.at(-1).parts.push(part);
  }
  return said.map(({ who, parts }) => ({ who, text: textOf(parts) })).filter(({ text }) => text);
}
// A prompt or a follow-up with an `origin` was typed by nobody, or is a comment on a work, and comes without its words.
const turns = messages.filter(({ origin }) => !origin).flatMap(turnsOf);
writeFileSync(record, `${JSON.stringify({ person, turns }, null, 2)}\n`);
console.log(`${record}: ${turns.length} turns. Read it whole: what an act quotes is quoted from here, and "asks" in shop.json is one of its questions.`);
