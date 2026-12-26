import { smooth } from './actors.mjs';
import { BAR, NAME, TALL, layOut } from './buildings.mjs';
import { clausesOf } from './clauses.mjs';
import { HOURS, hourly } from './hours.mjs';
import { mineOf } from './mine.mjs';
import { FAR, NEAR, lookAt, multiply, painterOf } from './painter.mjs';
import { HUD_HIGH, PLAY_BAR, eyeOf, kindOf, placeOf, viewOfLot, viewOfShot } from './place.mjs';
import { root } from './root.mjs';
import { soundKey } from './sound-key.mjs';
import { blendViews, keeperOf, metronomeAt } from './stage.mjs';
import { FRESH, SCREEN_PIXELS, TAKEN, TO_LET, buildStreet, housesOf, move, paintSheet, shining, shopNear, withoutBadActs } from './street.mjs';

const $ = (selector, within = document) => within.querySelector(selector);
const MEMORY = 'town';
const LOST_SECONDS = 3; // how long the picture may be gone before a context the browser took counts as not given back
const rethrow = error => {
  throw error;
};
/*
 * Where the visitor stood, what they saw and whether they turned the sound off: the page may be loaded anew when they
 * come back from a replay. A browser may refuse storage to a framed page.
 */
const remembered = () => {
  try {
    return JSON.parse(sessionStorage.getItem(MEMORY)) ?? {};
  } catch {
    return {};
  }
};

/**
 * Brings the page to life that page.mjs has laid out for this street (town.mjs), a shop's. What it is told, and what it
 * tells a page around the stage: `TownOptions` in scene.d.mts.
 */
function openTown(shopStreet, { start, at: begunAt, onDrawn = () => {}, onFailed, onAct = () => {}, isReading = () => false, onPlayed = () => {}, onTry = () => {} }) {
  const box = root();
  const street = { ...shopStreet, lots: withoutBadActs(shopStreet.lots) },
    { lots } = street;
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = $('#town');
  const mine = mineOf({
    acts: Object.fromEntries(lots.map(lot => [lot.id, lot.mine])),
    lead: street.lead,
    start,
  });
  /* ---------- The camera ---------- */
  const SWAY = 0.035;
  let size = [0, 0],
    matrix,
    seen,
    isStale = true;
  const kind = () => kindOf(...size);
  function camera(view) {
    const [w, h] = size,
      { to, far, u, x, y } = (seen = view);
    matrix = multiply(
      new Float32Array([
        (2 * u * far) / w,
        0,
        0,
        0,
        0,
        (2 * u * far) / h,
        0,
        0,
        1 - (2 * x) / w,
        (2 * y) / h - 1,
        (FAR + NEAR) / (NEAR - FAR),
        -1,
        0,
        0,
        (2 * FAR * NEAR) / (NEAR - FAR),
        0,
      ]),
      lookAt(eyeOf(view), to),
    );
  }
  const clip = ([x, y, z, w = 1]) => [0, 1, 3].map(r => matrix[r] * x + matrix[4 + r] * y + matrix[8 + r] * z + matrix[12 + r] * w);
  const onScreen = ([s, y, z]) => {
    const [x, v, w] = clip([-s, y, z]);
    return [((x / w + 1) / 2) * size[0], ((1 - v / w) / 2) * size[1]];
  };
  /* Lays an element flat on the model: its left upper corner, and how long one of its pixels is there. */
  function lay(el, { s, y, z, w }, pixels, tall) {
    const step = w / pixels,
      px = ([x, v, k]) => [((x + k) / 2) * size[0], ((k - v) / 2) * size[1], k];
    const o = px(clip([-(s - w / 2), y, z + tall])),
      u = px(clip([-step, 0, 0, 0])),
      v = px(clip([0, 0, -step, 0])),
      k = o[2];
    el.style.transform = `matrix3d(${[u[0], u[1], 0, u[2], v[0], v[1], 0, v[2], 0, 0, 1, 0, o[0], o[1], 0, o[2]].map(n => (n / k).toFixed(7)).join()})`;
  }
  const elements = Object.fromEntries([...document.querySelectorAll('.case')].map(el => [el.dataset.case, { el, board: $('.board', el) }]));
  const townName = $('#town-name'),
    bar = $('#bar'),
    hud = $('#hud'),
    bubble = $('#line'),
    SCREENS_FROM = 20; // units: nearer than this the big screens are out of the picture
  function pin(now, isAct) {
    const { plan } = street,
      isNear = seen.far < SCREENS_FROM,
      name = plan.name[kind()];
    townName.classList.toggle('is-away', isNear);
    box.classList.toggle('is-near', isNear);
    if (isNear) return;
    lay(townName, name, SCREEN_PIXELS, name.w * NAME[kind()].tall);
    lots.forEach(({ id }, i) => {
      const { board } = elements[id],
        { screen } = plan.lots[i];
      lay(board, screen, SCREEN_PIXELS, screen.w * TALL);
      board.classList.toggle('is-here', i === now && !isAct);
    });
  }
  /*
   * The words of this moment: one bubble, over the head of who speaks, or at the edge if they come through the
   * telephone.
   */
  const EDGE = 12,
    TAIL = 11,
    OVER_HEAD = 16,
    UNDER_HEAD = { collar: 1.05, feet: 1.78 }; // pixels; units: for a bubble that would hide what is spoken of
  let written = '';
  function speak(beat, head, caller) {
    // `caller`: the name that stands over the words, or none
    const [who, words] = beat?.say ?? [];
    bubble.hidden = !who;
    if (!who) {
      written = '';
      return;
    }
    const isCall = !head,
      key = `${beat.name} ${who}`;
    if (key !== written) {
      written = key;
      $('span', bubble).textContent = words;
      if (caller) $('span', bubble).dataset.caller = caller;
      else delete $('span', bubble).dataset.caller;
      bubble.dataset.who = who;
      bubble.classList.toggle('is-call', isCall);
      bubble.classList.toggle('is-loud', isCall && beat.say[2] === 'surprised');
      bubble.classList.remove('is-new');
      bubble.getBoundingClientRect();
      bubble.classList.add('is-new');
    }
    const isUnder = !isCall && !!beat.under;
    bubble.classList.toggle('is-under', isUnder);
    if (isCall) {
      bubble.style.transform = '';
      return;
    }
    const [x, y] = onScreen(isUnder ? [head[0], head[1], head[2] - UNDER_HEAD[beat.under]] : head),
      { offsetWidth: wide, offsetHeight: tall } = bubble,
      left = Math.max(EDGE, Math.min(size[0] - wide - EDGE, x - wide * 0.5)),
      top = Math.max(HUD_HIGH + 2, Math.min(size[1] - PLAY_BAR[kind()] - tall - 4, isUnder ? y + TAIL : y - tall - OVER_HEAD));
    bubble.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
    bubble.style.setProperty('--tail', `${Math.max(14, Math.min(wide - 36, x - left - TAIL)).toFixed(1)}px`);
  }
  const phone = $('#phone'),
    mark = $('#mark'),
    PHONE_PIXELS = 300,
    MARK_PIXELS = 1000,
    WORDS_FROM = 0.08,
    WORK_FROM = 0.3,
    WORK_TILL = 0.8, // parts of the beat
    WORK_SECONDS = 0.5; // how long the AI is seen at work on a screen that is the whole picture
  const span = (...inside) => {
    const el = document.createElement('span');
    el.append(...inside);
    return el;
  };
  function overlay(asks, marked, hour) {
    // the telephone's screen and the mark lie on the model as the big screens do
    phone.hidden = !asks;
    if (asks) {
      const { words, k, at, tall, isWhole, left } = asks,
        works = isWhole ? 1 - left / WORK_SECONDS : (k - WORK_FROM) / (WORK_TILL - WORK_FROM);
      phone.classList.toggle('is-whole', isWhole);
      phone.classList.toggle('is-dimmed', hour === 'late'); // a white screen after a dark room hurts the eyes
      phone.style.height = isWhole ? '' : `${(PHONE_PIXELS * tall) / at.w}px`;
      if ($('p', phone).textContent !== words)
        $('p', phone).replaceChildren(...clausesOf(words).map(clause => span(...clause.map(word => span(word)))));
      $('p', phone).style.opacity = +(isWhole || k > WORDS_FROM);
      $('div', phone).style.opacity = +(works > 0);
      phone.style.setProperty('--k', Math.min(1, Math.max(0, works)).toFixed(3));
      if (isWhole) phone.style.transform = '';
      else lay(phone, at, PHONE_PIXELS, tall);
    }
    mark.hidden = !marked?.k;
    if (marked?.k) {
      const {
        part: [x, y, w, h],
        k,
        at,
        tall,
      } = marked;
      mark.style.height = `${(MARK_PIXELS * tall) / at.w}px`;
      mark.style.opacity = k;
      mark.classList.toggle('is-light', marked.isLight);
      Object.assign($('i', mark).style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
      lay(mark, at, MARK_PIXELS, tall);
    }
  }
  const purse = $('#purse'),
    daysLeft = $('#days'),
    pulse = $('#pulse'),
    thousands = new Intl.NumberFormat('en-US');
  /** `swing`: where the metronome is, or `null` in an act without one. */
  function count({ money, days }, swing) {
    purse.hidden = money === null;
    if (money !== null) {
      $('b', purse).textContent = thousands.format(money).replace('-', '−');
      purse.classList.toggle('is-short', money < 0);
    }
    daysLeft.hidden = days === null;
    if (days !== null) $('b', daysLeft).textContent = days;
    pulse.hidden = swing === null;
    if (swing !== null) $('i', pulse).style.transform = `rotate(${(swing * 27).toFixed(1)}deg)`;
  }

  /* ---------- The acts of the shop, one after another ---------- */
  const numberOf = id => lots.findIndex(lot => lot.id === id);
  const go = $('#go'),
    again = $('#again'),
    card = $('#card'),
    tryKey = $('#try'),
    still = document.getElementById('still');
  const before = remembered();
  let at = Math.max(0, numberOf(begunAt ?? before.at));
  const played = new Set(before.played ?? []);
  let isSilent = !!before.isSilent;
  function nameKeys() {
    const lot = lots[at],
      next = lots[at + 1];
    $('small', go).hidden = !next;
    $('span', go).textContent = next?.title ?? '从头看';
    for (const el of hud.querySelectorAll('[data-to]')) {
      const address = lot[el.dataset.to]; // a work alone has no replay, and half a shop may lack both
      el.hidden = !address;
      if (address) el.href = address;
    }
    again.hidden = card.hidden = !lot.act || !played.has(lot.id);
  }
  card.addEventListener('click', () => {
    const lot = lots[at];
    aside(() => mine.card({ act: lot.id, scene: lot.card, picture: lot.picture, sum: lot.sum }));
  });
  let walkTo = next => {
    at = next;
  }; // before there is a town, it only names where it will begin
  let isResting = false,
    onRest = () => {};
  let aside = show => show(); // what lies over the town for a while; once there is a town, it stands still behind it
  tryKey.addEventListener('click', () => {
    const { id } = lots[at];
    onTry(id);
    aside(() => mine.open({ act: id }));
  });
  const keep = () => {
    try {
      sessionStorage.setItem(MEMORY, JSON.stringify({ at: lots[at].id, played: [...played], isSilent }));
    } catch {
      /* a browser may refuse storage to a framed page: then only this visit remembers */
    }
  };

  /* ---------- The street comes to life ---------- */
  const STILL_MOMENT = 15,
    ARRIVE_SECONDS = 1,
    LEAVE_SECONDS = 1.5,
    LINGER_SECONDS = 4,
    RUSH = 9,
    NEAR_LOTS = 16; // seconds; how long the street is seen before the next act of a shop that `runs`; how much faster the rest of a beat goes by; units
  async function raise(gl) {
    const layOutStreet = () => {
      street.plan = layOut(lots, street.yours[mine.shop ? 'shop' : 'vacant'], street.runs);
    };
    let last = 0,
      lightOf = hourly(isStill),
      painter = painterOf(gl);
    layOutStreet();
    let built = buildStreet(street, mine),
      idle = 0,
      walked = 0;
    let play = null,
      way = null,
      lingers = null,
      less = 0; // seconds since the act ended, while the next one is to come by itself; the act that runs: { stage, t, until }; the way of the camera from one view to the next: { from, t, lasts }
    let isVisit = false,
      isAside = false,
      isHeld = false;
    const nextDoor = $('#next-door'),
      nearestOf = s => street.plan.yours.toSorted((a, b) => Math.abs(a - s) - Math.abs(b - s))[0],
      VISIT = { high: 5.6, wide: 8, yaw: -8, pitch: 5, far: 15 }; // the visitor's lot, looked at from the street
    const lotView = () =>
        isVisit ? viewOfShot(VISIT, [nearestOf(street.plan.lots[at].s), 1, 2.3], ...size) : viewOfLot(placeOf(street.plan, at, ...size)),
      travel = lasts => {
        way = { from: seen, t: 0, lasts: isStill || isHeld ? 0 : lasts };
        isStale = true;
      };
    /*
     * Whose pictures are there: an act's own and those of the houses it looks into or stands beside; the neighbours'
     * once it is over, when the visitor looks along the street.
     */
    const wanted = new Set();
    function want(some) {
      const before = wanted.size;
      for (const { id } of some) $('img', elements[id].board)?.setAttribute('loading', 'eager');
      for (const id of some.flatMap(housesOf)) wanted.add(id);
      return wanted.size > before;
    }
    const wantAround = () => want(lots.slice(Math.max(0, at - 1), at + 2));
    const isWanted = ({ text, lots }) => (text && still.classList.contains('is-over')) || [...lots].some(id => wanted.has(id)); // the letters of the other houses follow the first picture
    const paint = async () => {
      const { sheet } = built,
        painted = await paintSheet(sheet, isWanted);
      if (sheet === built.sheet) {
        painter.hang(painted);
        isStale = true;
      }
    };
    const hang = async () => {
      const signs = built.sheet.slots.filter(slot => slot.text && isWanted(slot)),
        letters = [`900 40px ${getComputedStyle(box).fontFamily}`, signs.map(({ text }) => text).join('')],
        isLettered = document.fonts.check(...letters);
      await paint();
      if (!isLettered) document.fonts.load(...letters).then(paint, paint);
    }; // WebKit fetches no font for what is only written on a canvas; what does not come stays in plain letters
    const fit = () => {
      const { width, height } = canvas.getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio);
      size = [width, height];
      canvas.width = width * d;
      canvas.height = height * d;
      isStale = true;
    };
    const stageHere = () => built.stages[lots[at].id],
      timeOf = id => (play?.id === id ? play.t : played.has(id) ? built.stages[id].lasts : 0),
      hourNow = () => stageHere()?.hourAt(timeOf(lots[at].id)) ?? 'day',
      whereIsReader = () => ({ ear: seen.ear, span: size[0] / seen.u, isNight: HOURS[hourNow()].night > 0.5 }),
      sound = soundKey($('#sound'), whereIsReader, {
        isWanted: !isSilent,
        onTurned(isWanted) {
          isSilent = !isWanted;
          keep();
        },
      });
    const standOn = () => {
      painter.stage(built.things);
      sound.stand(lots.map(({ id, sound, music }, i) => ({ id, sound, music, s: street.plan.lots[i].s })));
    };
    const markStop = () => {
      nameKeys();
      for (const stop of bar.querySelectorAll('.stops button')) {
        const isHere = stop.dataset.stop === lots[at].id;
        if (isHere) {
          stop.setAttribute('aria-current', 'step');
          const rail = stop.closest('.stops');
          rail.scrollLeft = stop.offsetLeft - (rail.clientWidth - stop.offsetWidth) / 2;
        } else stop.removeAttribute('aria-current');
      }
    };
    const stay = () => {
      lingers = null;
      go.style.removeProperty('--k');
    };
    function begin() {
      const { id } = lots[at],
        stage = built.stages[id];
      less = 0;
      play = stage ? { id, stage, t: isStill ? stage.less[0] : 0, until: null } : null;
      box.classList.toggle('is-playing', !!play);
      isStale = true;
    }
    function visit(is) {
      isVisit = is;
      nextDoor.hidden = !(is && !mine.shop);
      box.classList.toggle('is-asking', !nextDoor.hidden);
      if (!nextDoor.hidden) $('p', nextDoor).textContent = mine.mention(lots[at].id);
    }
    function finish() {
      if (!play) return;
      sound.end();
      heard = null;
      tempo = undefined;
      played.add(play.id);
      keep();
      const { id } = play;
      play = null;
      if (wantAround()) hang();
      box.classList.remove('is-playing');
      nameKeys();
      visit(!mine.shop && !!mine.mention(id));
      if (street.runs && lots[at + 1] && !isVisit) lingers = 0;
      onPlayed(id);
      travel(Math.cos(seen.yaw) < 0 ? 0 : LEAVE_SECONDS); // from the inside of a house no way leads out but through its walls
    }
    function onward() {
      // a press beside the keys: the next beat
      if (!play) return;
      hold(false);
      wakeKeys();
      const { stage, t } = play;
      if (isStill) {
        less += 1;
        if (less >= stage.less.length) finish();
        else {
          play.t = stage.less[less];
          isStale = true;
        }
        return;
      }
      quiet();
      play.until = stage.beatAt(t).end;
    }
    const AWAKE_MS = 2600;
    let sleep = 0;
    const wakeKeys = () => {
      box.classList.add('is-awake');
      clearTimeout(sleep);
      sleep = setTimeout(() => (bar.querySelector(':focus-visible') ? wakeKeys() : box.classList.remove('is-awake')), AWAKE_MS);
    }; // a key never goes from under the keyboard's focus
    /* The score hears of every beat as it begins; of one that is under way, only the tempo. */
    const JUST_NOW = 0.3;
    let heard = null,
      tempo;
    const quiet = () => {
      sound.hush();
      heard = null;
      tempo = undefined;
    }; // seconds
    function perform(beat) {
      const score = sound.score();
      if (!score) {
        heard = null;
        tempo = undefined;
        return;
      }
      if (beat === heard) return;
      heard = beat;
      if (beat.tick !== tempo) {
        tempo = beat.tick;
        score.tempo(tempo);
      }
      score.scene({ music: lots[at].music, full: beat.music, room: beat.room, isAsked: !!beat.asks });
      if (play.t - beat.start > JUST_NOW) return;
      const { seconds, cue = [], say } = beat;
      for (const name of cue) score.cue(name, { seconds });
      if (say) score.say(play.stage.voiceOf(say[0]), say[1], { seconds, mood: say[2] });
    }
    const reel = $('#reel');
    reel.replaceChildren(...lots.map(() => document.createElement('span')));
    const follow = () => {
      [...reel.children].forEach((el, i) => {
        const isHere = i === at;
        el.classList.toggle('is-here', isHere);
        el.classList.toggle('is-over', played.has(lots[i].id));
        el.style.setProperty('--k', isHere ? (play.t / play.stage.lasts).toFixed(3) : 0);
      });
    };
    walkTo = (next, { isAgain = false, isChosen = true } = {}) => {
      stay();
      visit(false);
      hold(false);
      quiet();
      play = null;
      box.classList.remove('is-playing');
      const lot = lots[next],
        isElsewhere = at !== next;
      at = next;
      keep();
      markStop();
      if (isElsewhere) onAct(lot.id, { isChosen });
      if (want([lot])) hang();
      sound.greet(lot.id);
      travel(street.runs || Object.keys(built.shops).length ? 0 : ARRIVE_SECONDS); // no way leads from a shop to itself at another time
      if (isAgain || !played.has(lot.id)) begin();
      else if (wantAround()) hang();
    };
    /** To the next act; after the last one the shop begins anew. */
    const goOn = () => {
      const isOver = at === lots.length - 1;
      if (isOver) for (const { id } of lots) played.delete(id);
      walkTo(isOver ? 0 : at + 1);
    };
    box.classList.add('is-town', 'is-near'); // near until it is seen from where: the screens over the houses would ask for their letters
    fit();
    standOn();
    markStop();
    if (!played.has(lots[at].id)) begin();
    seen = play ? play.stage.view(play.t, ...size) : lotView();
    /*
     * While something of mine.mjs lies over the town, the town stands still. Then the visitor's shop stands next door,
     * and the visitor looks at it first, unless they have gone on before it is painted.
     */
    aside = async show => {
      quiet();
      isAside = true;
      const before = mine.shop;
      try {
        await show();
        if (mine.shop === before) return;
        layOutStreet();
        lightOf = hourly(isStill);
        built = buildStreet(street, mine);
        standOn();
        play = null;
        box.classList.remove('is-playing');
        nameKeys();
        visit(true);
        way = null;
        isStale = true;
        await hang();
      } finally {
        isAside = false;
      }
    };
    $('#open-mine').addEventListener('click', () => {
      box.focus({ preventScroll: true }); // the dialog gives the focus back to what had it, and this key is gone once a shop is open
      aside(() => mine.open());
    });
    $('#rather-play').addEventListener('click', goOn);
    /* Before act 1 is over the lot is to let; whoever has just opened a shop sees it open, with its flags. */
    const shopState = id => {
      if (isVisit && mine.shop) return FRESH;
      const state = built.yourStates[id];
      return state === TO_LET && mine.shop && !play ? TAKEN : state;
    };
    let drawn = []; // the looks of whoever of the acts stands in the last picture
    function draw(dt) {
      const lot = lots[at];
      let view,
        beat = null,
        drag = grip?.by ?? 0;
      if (play) {
        const { stage } = play;
        beat = stage.beatAt(play.t);
        view = stage.view(play.t, ...size);
      } else {
        view = lotView();
        if (!isStill) view.yaw = Math.sin(idle * 0.22) * SWAY * Math.min(1, way ? way.t / Math.max(0.01, way.lasts) : 1);
      }
      if (way) {
        way.t += dt;
        const k = way.lasts ? smooth(way.t / way.lasts) : 1;
        if (k >= 1) way = null;
        else view = blendViews(way.from, view, k);
      }
      if (drag) view = { ...view, x: view.x + drag };
      camera(view);
      const isNear = view.far < SCREENS_FROM,
        isOn = play ? play.stage.screenOn(play.t) : true,
        eye = eyeOf(view),
        inside = beat?.inside,
        state = built.yours.size ? shopState(lot.id) : null,
        shop = shopNear(lot),
        yoursAt = nearestOf(view.ear),
        about = { inside, state, yoursAt, shop, isDark: beat?.dark !== undefined && play.t - beat.start >= beat.dark, sunHigh: built.stages[lot.id]?.sunAt(timeOf(lot.id)) };
      walked += dt * (beat?.pace ?? 1);
      move(built, street.plan.name[kind()], idle + STILL_MOMENT, walked + STILL_MOMENT, {
        isNear,
        isUpright: kind() === 'phone',
        isClose: isNear && !beat?.crowd,
        looksOut: Math.cos(view.yaw) < 0,
        hasAct: !!built.stages[lot.id] && !beat?.crowd,
        ...about,
      });
      drawn = [];
      const nearestFirst = [...lots.keys()].sort((a, b) => Math.abs(a - at) - Math.abs(b - at)); // whoever is in the act in view is not drawn again next door
      const parts = nearestFirst.flatMap(k => {
        const { id } = lots[k],
          stage = built.stages[id];
        if (!stage) return [];
        if (id === lot.id) return stage.parts(timeOf(id), idle, eye, true, drawn);
        if (Math.abs(street.plan.lots[k].s - view.ear) > NEAR_LOTS || id === inside || (id in built.shops && id !== shop)) return [];
        return !isNear ? stage.parts(timeOf(id), idle, eye, false, drawn) : k < at ? stage.scenery(stage.lasts, true) : [];
      }); // near by, what the acts before have left stands there, whether the visitor saw them or not
      if (inside) parts.push(...metronomeAt(built.insides[inside].s + BAR.metronome, BAR.y + 0.32, BAR.high + 0.07, 0.62, play.stage.swingAt(play.t)));
      const own = built.yours.get(state);
      if (own?.person && Math.abs(yoursAt - view.ear) < NEAR_LOTS) parts.push(...keeperOf(own, yoursAt, idle));
      const isCutTo = play && (street.runs || play.t > play.stage.beats[0].end); // within an act, and between those of a shop that runs, the hour changes with a cut, at once
      painter.draw(matrix, lightOf(hourNow(), isCutTo ? Infinity : dt), shining(built, view.ear, isNear ? 11 : undefined, about), parts);
      elements[lot.id].board.classList.toggle('is-off', !isOn);
      pin(at, !!play && !isOn);
      overlay(play?.stage.asksAt(play.t), play?.stage.markAt(play.t), hourNow());
      if (play) follow();
      const head = beat?.say && play.stage.headOf(beat.say[0], play.t),
        isFirstCall = beat?.say && !head && (isStill || beat === play.stage.beats.find(({ say }) => say?.[0] === beat.say[0]));
      speak(beat, head, head ? play.stage.labelOf(beat.say[0], beat) : isFirstCall && play.stage.calledOf(beat.say[0]));
      count(
        play ? play.stage.counts(play.t) : (built.stages[lot.id]?.counts(built.stages[lot.id].lasts) ?? { money: null, days: null }),
        !built.stages[lot.id]?.isTicking ? null : play ? play.stage.swingAt(play.t) : Math.sin(((idle * 52) / 60) * Math.PI),
      );
      const caption = beat?.answer ?? beat?.note;
      $('#note').hidden = !caption;
      $('#note').classList.toggle('is-answer', !!beat?.answer);
      $('#note').classList.toggle('is-large', !!beat?.large);
      $('#note').classList.toggle('is-small', !!beat?.small);
      if (caption) $('#note').textContent = caption.replace(/^……/, '……\u2060'); // the words left out never stand on a line of their own
    }
    let grip = null;
    draw(0); // the words and the links are there from the start
    want([lots[at]]);
    if (!play) wantAround();
    await hang();
    new ResizeObserver(() => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width === size[0] && height === size[1]) return;
      fit();
      way = null;
    }).observe(canvas);
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      isGivenBack = true;
    });
    lots.forEach(({ id }, i) =>
      elements[id].el.addEventListener('focusin', e => {
        if (e.target.matches(':focus-visible') && at !== i) walkTo(i, { isChosen: false });
      }),
    );
    bar.addEventListener('click', e => {
      const stop = e.target.closest('[data-stop]');
      if (stop) walkTo(numberOf(stop.dataset.stop));
      if (e.target.closest('#go')) goOn();
      const dot = e.target.closest('#reel span');
      if (dot) walkTo([...reel.children].indexOf(dot), { isAgain: true });
    });
    again.addEventListener('click', () => walkTo(at, { isAgain: true }));
    /* A press beside the keys brings the next beat; a swipe, a drag and the arrow keys walk down the street. */
    const SLIP = 8,
      FLICK = 40, // pixels
      SLIDE_BACK_SECONDS = 0.4;
    let hasWalked = false,
      wasSoundOffered = false,
      hasGivenAPress = false;
    /*
     * The visitor's first press on the picture, or of the space bar, only brings the sound the browser waited for. One
     * alone: some browser may never let the page sound. Whether it waited is known as the press begins, for the sound
     * may be there by its end; a scroll never comes to its end here. A swipe and the arrow keys walk on all the same.
     */
    const spendOnSound = isOffered => {
      if (hasGivenAPress || !isOffered) return false;
      hasGivenAPress = true;
      return true;
    };
    const step = by => {
      if (lots[at + by]) walkTo(at + by);
      else travel(SLIDE_BACK_SECONDS);
    };
    box.addEventListener('dragstart', e => e.preventDefault()); // a mouse would carry off the picture on the screen, and the swipe would end there
    box.addEventListener('pointerdown', e => {
      if (!e.target.closest('#hold, #sound')) stay(); // the visitor looks round
      hasWalked = false;
      wasSoundOffered = sound.isOffered();
      grip = e.button || e.target.closest('#bar, #hud, #next-door, dialog') ? null : { x: e.clientX, by: 0 };
    });
    addEventListener('pointermove', e => {
      if (!grip) return;
      const dx = e.clientX - grip.x;
      if (Math.abs(dx) > SLIP) hasWalked = true;
      if (hasWalked) {
        grip.by = dx;
        isStale = true;
      }
    });
    for (const type of ['pointerup', 'pointercancel'])
      addEventListener(type, e => {
        if (!grip) return;
        const dx = e.clientX - grip.x;
        grip = null;
        if (!hasWalked) return;
        if (Math.abs(dx) > FLICK) step(-Math.sign(dx));
        else travel(SLIDE_BACK_SECONDS); // the act goes on
      });
    box.addEventListener(
      'click',
      e => {
        if (!hasWalked) return;
        e.preventDefault();
        e.stopPropagation();
        hasWalked = false;
      },
      true,
    );
    canvas.addEventListener('click', () => {
      if (!spendOnSound(wasSoundOffered)) onward();
    }); // on the canvas itself: iOS makes no click out of a tap on what has no listener of its own
    box.addEventListener('keydown', e => {
      if (!e.target.closest('#hold, #sound')) stay();
      hasWalked = false;
      if (e.key === 'Tab') wakeKeys();
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // the browser's own: back and forward, a page up
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key],
        isOnward = e.key === ' ' && !e.target.closest('a, button');
      if (isOnward) e.preventDefault();
      if (by) step(by);
      else if (isOnward && !spendOnSound(sound.isOffered())) onward();
    });
    /* The visitor stops the whole street and lets it go on: its act, its passers-by and its voices. */
    const holdKey = $('#hold');
    holdKey.hidden = isStill;
    function hold(is) {
      if (is === isHeld) return;
      isHeld = is;
      holdKey.setAttribute('aria-pressed', is);
      if (is) quiet();
      sound.rest(isHeld || isResting);
    }
    holdKey.addEventListener('click', () => hold(!isHeld));
    onRest = () => {
      if (isResting) quiet();
      sound.rest(isHeld || isResting);
    };
    let lost = 0, // seconds
      isGivenBack = false;
    function frame(dt) {
      if (isAside || isResting) return;
      if (gl.isContextLost()) {
        lost += dt;
        if (lost > LOST_SECONDS) throw new Error('The browser took the WebGL context and has not given it back');
        return;
      }
      if (isGivenBack) {
        isGivenBack = false;
        lost = 0;
        painter = painterOf(gl);
        painter.stage(built.things);
        hang();
      }
      const isMoving = !isStill && !isHeld;
      if (isMoving) {
        idle += dt;
        if (play) {
          play.t += dt * (play.until ? RUSH : 1);
          if (play.until && play.t >= play.until) {
            play.t = play.until;
            play.until = null;
          }
          if (play.t >= play.stage.lasts) finish();
          else if (!play.until) perform(play.stage.beatAt(play.t));
        } else if (lingers !== null && isReading()) stay();
        else if (lingers !== null) {
          lingers += dt;
          go.style.setProperty('--k', Math.min(1, lingers / LINGER_SECONDS).toFixed(3));
          if (lingers >= LINGER_SECONDS) walkTo(at + 1, { isAgain: true, isChosen: false });
        }
      }
      if (isMoving || isStale) {
        isStale = false;
        draw(isMoving ? dt : 0);
      }
      if (!still.classList.contains('is-over')) {
        still.classList.add('is-over');
        opening.remove();
        sound.rest(isHeld);
        onDrawn();
        hang();
      }
    }
    requestAnimationFrame(function tick(ms) {
      const now = ms / 1000,
        dt = Math.min(0.05, now - last);
      last = now;
      try {
        frame(dt);
      } catch (error) {
        sound.rest(true);
        fail(error);
        return;
      }
      requestAnimationFrame(tick);
    });
    window.checkStage?.(() => ({
      play,
      view: seen,
      isTravelling: !!way,
      jump(t) {
        if (!play) begin();
        play.t = t;
        way = null;
        isStale = true;
      },
      at,
      drawn,
      lot: lots[at],
      lots,
      played,
      boardOf: id => elements[id].board,
      mine,
    })); // a check in a browser has put it there before the page's own scripts
  }
  nameKeys();
  const gl = canvas.getContext('webgl2', { antialias: true });
  const opening = $('p', still); // over the empty sky; a page with a picture of its own underneath shows the stage once it is drawn
  function fail(error) {
    opening.remove();
    (onFailed ?? rethrow)(error);
  }
  if (gl)
    requestAnimationFrame(() => {
      opening.innerHTML = '正在打开<i></i><i></i><i></i>'; // written only now: a screen reader tells what comes into a status
      setTimeout(() => raise(gl).catch(fail)); // the page is painted first: making the shaders holds it up
    });
  else {
    still.remove();
    box.classList.add('is-flat');
    go.addEventListener('click', () => {
      at = (at + 1) % lots.length;
      nameKeys();
      elements[lots[at].id].el.scrollIntoView({ block: 'center' });
    });
    setTimeout(() => onFailed?.(new Error('The browser gives no WebGL 2 context')));
  } // the same acts as cards
  return {
    plays: id => !!lots.find(lot => lot.id === id)?.act,
    /** Takes the visitor to a lot; whoever stands there already stays. */
    goTo(id) {
      if (lots[at].id !== id) walkTo(numberOf(id));
    },
    /** While `is`, the town neither moves nor sounds: nobody sees it. */
    rest(is) {
      isResting = is;
      onRest();
    },
  };
}

export { openTown };
