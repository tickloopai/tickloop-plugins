import { FRONT, Street } from './buildings.mjs';
import { BUILT, CARD, SPEAKS, VIEW_TALL, actCard, asPicture, loaded, matrixOf, sceneOf, shiningOn, shopCard } from './mine-card.mjs';
import { WIDE, doorOf, drawLot, drawRent, housePartsOf, openOf, penOf, placesOn, sheetOfShop, wear } from './mine-house.mjs';
import { SPEECH_LETTERS, copy, isAShop, lengthOf, shopOf } from './mine-words.mjs';
import words from './mine.json' with { type: 'json' };
import { painterOf, readPalette } from './painter.mjs';
import { fill } from './question.mjs';
import { root } from './root.mjs';

/*
 * The visitor's own shop: one line, a house that fits it, a card to pass on, and first words for the AI. What they
 * write stays in this tab: nothing here asks a network for anything.
 */
/*
 * `acts`: the `mine` of every act of the town, by the id of its lot; `lead`: the look of the lead of the
 * shop, who comes to see it; `start`: answers the address of a new Chat for a question and the id of the lot it is from,
 * if it is from one.
 */
function mineOf({ acts, lead, start }) {
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches,
    actOf = id => acts[id] ?? words.lot,
    [first] = Object.values(acts), // the vacant lot lies beside the first act and the last
    lotBoard = first?.words?.board ?? copy.board,
    shopWritten = (act, values) => ({ ...shopOf(actOf(act), values), act });
  const SMALL = 380,
    SAID = 3.6; // in a small window the words would stay over the sign: they go once they were read twice
  const MEMORY_OF_SHOP = 'town-mine';
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  let written = {}; // the last words for each field, whichever act asked; the same field asks for the same kind of thing in every act
  /* Kept as it was made: the page of another shop has not the act whose line it was written into. */
  let shop = (() => {
    try {
      const kept = JSON.parse(sessionStorage.getItem(MEMORY_OF_SHOP));
      written = { ...kept?.written };
      return kept?.shop ?? null;
    } catch {
      return null;
    }
  })(); // a browser may refuse storage to a framed page: then only this load remembers
  if (shop) wear(shop.look);
  const keepShop = made => {
    shop = made;
    wear(made.look);
    try {
      sessionStorage.setItem(MEMORY_OF_SHOP, JSON.stringify({ shop: made, written }));
    } catch {
      /* see above */
    }
  };
  const carriedInto = about =>
    Object.fromEntries(
      Object.keys(about.hints).map(key => [key, key === 'shop' && about !== words.lot && !isAShop(written.shop ?? '') ? '' : (written[key] ?? '')]),
    );
  const STOPS = /^[，。？！、：；]*/;
  const dialogOf = label => {
    const dialog = make('dialog', 'mine');
    dialog.setAttribute('aria-label', label);
    const shut = make('button', 'mine-shut');
    shut.type = 'button';
    shut.setAttribute('aria-label', copy.close);
    shut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    dialog.append(shut);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'click']) dialog.addEventListener(type, e => e.stopPropagation());
    return { dialog, shut };
  }; // the town listens for swipes and arrows on the window
  const closed = dialog =>
    new Promise(go =>
      dialog.addEventListener(
        'close',
        () => {
          dialog.remove();
          go();
        },
        { once: true },
      ),
    );
  function bigCard(alt) {
    const box = make('div', 'mine-card'),
      img = make('img'),
      hint = make('p');
    img.alt = alt;
    hint.append(make('span', '', copy.hold), make('span', '', copy.press));
    box.append(img, hint);
    return { box, img };
  }

  async function card({ act, scene, picture, sum }) {
    const about = actOf(act),
      alt = fill(copy.actCard, { ...about, question: about.question.replace('\n', '') }),
      { dialog, shut } = dialogOf(alt),
      { box, img } = bigCard(alt);
    dialog.append(box);
    shut.addEventListener('click', () => dialog.close());
    root().append(dialog);
    dialog.showModal();
    const draw = async () => {
      await document.fonts.ready;
      img.src = await actCard(about, { scene, picture, sum });
    };
    draw().catch(error => {
      reportError(error);
      dialog.close();
    });
    await closed(dialog); // which a visitor may do before the card is drawn
  }

  /*
   * One canvas for every time the page is opened: a browser gives a page few drawing contexts, and takes the street's
   * own away when there are too many.
   */
  let easel = null;
  function easelOf() {
    if (easel) return easel;
    const canvas = make('canvas'),
      gl = canvas.getContext('webgl2', { antialias: true });
    canvas.setAttribute('aria-hidden', 'true');
    easel = { canvas, gl, painter: gl && painterOf(gl), redraw: null };
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      easel.painter = painterOf(gl);
      easel.redraw?.();
    });
    return easel;
  }

  /* The way through: the line, the building, then the shop with its card and its first words. */
  async function open({ act = 'lot' } = {}) {
    const about = actOf(act),
      { title, board, sample, again: another } = { ...copy, ...(about === words.lot ? { board: lotBoard } : about.words) },
      { dialog, shut } = dialogOf(title),
      { canvas, gl } = easelOf(),
      still = make('img', 'mine-still'),
      form = make('div', 'mine-ask'), // no form: the frame an Artifact's page stands in sends none
      says = make('p', 'mine-says'),
      made = make('section', 'mine-made'),
      { box, img: large } = bigCard('');
    still.alt = '';
    for (const el of [still, says, made, box]) el.hidden = true;
    made.setAttribute('aria-live', 'polite');
    const line = make('p', 'mine-line'),
      inputs = {},
      isLot = about === words.lot,
      carried = carriedInto(about);
    let field;
    for (const piece of about.line.split(/(\{\w+\})/)) {
      const key = piece.match(/^\{(\w+)\}$/)?.[1];
      if (!key) {
        const [stops] = piece.match(STOPS);
        field?.append(stops);
        line.append(piece.slice(stops.length));
        continue;
      }
      const input = (inputs[key] = make('input', isLot ? 'is-wide' : ''));
      Object.assign(input, {
        type: 'text',
        placeholder: about.hints[key],
        value: carried[key],
        autocomplete: 'off',
        spellcheck: false,
        enterKeyHint: 'go',
        maxLength: 200,
      });
      input.setAttribute(
        'aria-label',
        about.line.replace(/\{(\w+)\}/g, (_, k) => (k === key ? '＿＿' : about.hints[k])),
      );
      field = make('span', isLot ? '' : 'mine-field');
      field.append(input);
      line.append(field);
    }
    const grow = () => {
      for (const input of Object.values(inputs)) input.style.width = `${Math.min(13, Math.max(2, lengthOf(input.value || input.placeholder)) + 1.3)}em`;
    };
    line.addEventListener('input', grow);
    const goKey = Object.assign(make('button', 'mine-go', about.go), { type: 'button' });
    form.append(make('h2', '', isLot ? copy.title : ''), line);
    if (!isLot) {
      form.firstChild.remove();
      form.classList.add('is-of-act');
    }
    const ideas = make('div', 'mine-ideas'),
      choices = isLot ? words.suggestions.map(shop => ({ shop })) : about.choices,
      keys = choices.map(choice => Object.assign(make('button', '', choice[about.pick ?? 'shop']), { type: 'button' }));
    ideas.append(...keys);
    form.append(ideas);
    const mark = () => {
      if (!isLot)
        keys.forEach((key, i) =>
          key.setAttribute(
            'aria-pressed',
            Object.entries(choices[i]).every(([name, value]) => inputs[name].value === value),
          ),
        );
    };
    line.addEventListener('input', mark);
    mark();
    grow();
    keys.forEach((key, i) =>
      key.addEventListener('click', () => {
        for (const [name, value] of Object.entries(choices[i])) inputs[name].value = value;
        grow();
        mark();
        if (isLot) build();
      }),
    ); // on the empty lot the line is one word: it builds at once
    form.append(goKey, make('p', 'mine-private', copy.private));
    dialog.append(canvas, still, says, form, made, box);
    root().append(dialog);
    dialog.showModal();
    if (matchMedia('(hover: hover)').matches) Object.values(inputs)[0].focus();
    else dialog.focus();

    let palette = readPalette(),
      sheet = sheetOfShop(null, board),
      scene = sceneOf(null, lead),
      builtAt = -1,
      seen = null,
      size = [0, 0],
      isStale = true,
      round = 0,
      isOver = false;
    const show = () => {
      if (easel.painter) {
        easel.painter.stage(scene.things);
        easel.painter.hang(sheet);
      }
      isStale = true;
    };
    const viewNow = () => {
      // the free part of the window, and the lot in the middle of it
      const [w, h] = size,
        isMade = !made.hidden,
        isWide = w > h,
        free = {
          left: 0,
          right: isMade && isWide ? made.offsetLeft : w,
          top: isMade || builtAt >= 0 ? (isWide ? 10 : 52) : form.offsetTop + form.offsetHeight + 8,
          bottom: isMade && !isWide ? made.offsetTop : h,
        },
        tall = builtAt >= 0 ? 10.6 : 4.2,
        foot = builtAt >= 0 ? 2.1 : 1.6,
        u = Math.min((free.right - free.left) / (builtAt >= 0 ? 9 : 8.4), Math.max(60, free.bottom - free.top) / (tall + foot), 88);
      return { u, x: (free.left + free.right) / 2, y: free.bottom - foot * u - Math.max(0, (free.bottom - free.top - (tall + foot) * u) * 0.35), yaw: 0 };
    };
    const layStill = () => {
      const isWide = size[0] > size[1];
      still.style.width = isWide && !made.hidden ? `${made.offsetLeft - 20}px` : '100%';
      still.style.height = isWide || made.hidden ? '100%' : `${made.offsetTop + 24}px`;
    }; // beside the shop's words, or above them
    const fit = () => {
      const { width, height } = dialog.getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio);
      size = [width, height];
      layStill();
      canvas.width = width * d;
      canvas.height = height * d;
      seen = null;
      isStale = true;
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(dialog);
    fit();
    show();
    const night = matchMedia('(prefers-color-scheme: dark)'),
      relight = () => {
        palette = readPalette();
        isStale = true;
      };
    night.addEventListener('change', relight);
    easel.redraw = show;
    function pinWords(m) {
      const { s, y, z } = scene.speaker,
        q = [0, 1, 3].map(r => m[r] * -s + m[4 + r] * y + m[8 + r] * z + m[12 + r]),
        x = ((q[0] / q[2] + 1) / 2) * size[0],
        v = ((1 - q[1] / q[2]) / 2) * size[1],
        wide = says.offsetWidth,
        left = Math.max(
          10,
          Math.min((!made.hidden && size[0] > size[1] ? made.offsetLeft : size[0]) - wide - 10, x - wide * (0.5 + 0.34 * scene.speaker.away)),
        );
      says.style.transform = `translate(${left.toFixed(1)}px,${(v - says.offsetHeight - 14).toFixed(1)}px)`;
      says.style.setProperty('--tail', `${Math.max(12, Math.min(wide - 34, x - left - 10)).toFixed(1)}px`);
    }
    let last = 0;
    if (gl)
      requestAnimationFrame(function tick(ms) {
        if (isOver) return;
        requestAnimationFrame(tick);
        const now = ms / 1000,
          dt = Math.min(0.05, now - last);
        last = now;
        if (isStill && !isStale) return;
        isStale = false;
        const t = builtAt < 0 ? now : isStill ? BUILT : now - builtAt,
          want = viewNow(),
          k = seen && !isStill ? 1 - Math.exp(-dt * 3.4) : 1;
        want.yaw = isStill ? 0.1 : builtAt < 0 ? Math.sin(now * 0.3) * 0.06 : 0.42 * Math.exp(-t * 0.9) + 0.08 + Math.sin(now * 0.3) * 0.05;
        seen = seen ? Object.fromEntries(Object.keys(want).map(n => [n, seen[n] + (want[n] - seen[n]) * k])) : want;
        for (const move of scene.moves) move(t, isStill);
        const m = matrixOf(seen, ...size);
        easel.painter.draw(m, palette, shiningOn(scene), scene.people(t));
        if (!says.hidden) pinWords(m);
      });

    async function build() {
      const mine = ++round,
        made2 = shopWritten(act, Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value]))),
        isGone = () => isOver || mine !== round;
      for (const [key, value] of Object.entries(made2.values)) if (value || carried[key]) written[key] = value;
      keepShop(made2);
      palette = readPalette();
      document.activeElement?.blur();
      form.hidden = true;
      sheet = sheetOfShop(made2);
      scene = sceneOf(made2, lead);
      builtAt = performance.now() / 1000;
      says.textContent = made2.said;
      show();
      const wait = seconds => new Promise(go => setTimeout(go, isStill ? 0 : seconds * 1000)),
        thumb = make('img'),
        later = (gl ? wait(BUILT + 0.5) : Promise.resolve()).then(() => (isGone() ? null : shopCard(made2, sheet, lead)))
          .catch(error => {
            reportError(error);
            return null;
          });
      thumb.alt = '';
      if (gl) {
        await wait(SPEAKS);
        if (isGone()) return;
        says.hidden = false;
        isStale = true;
        if (Math.min(...size) < SMALL)
          setTimeout(() => {
            if (!isGone()) says.hidden = true;
          }, SAID * 1000);
        await wait(BUILT - SPEAKS + 0.9);
        if (isGone()) return;
      }
      const see = Object.assign(make('button', 'mine-see'), { type: 'button', disabled: true }), // until its card is drawn
        frame = make('span'),
        heading = make('h2', '', sample),
        begin = make('a', 'mine-go', copy.start),
        again = Object.assign(make('button', 'mine-again', another), { type: 'button' }),
        text = make('div');
      see.setAttribute('aria-label', fill(copy.seeName, { name: made2.name }));
      see.append(frame, copy.see);
      heading.tabIndex = -1;
      text.append(heading, make('blockquote', '', made2.message));
      Object.assign(begin, { href: start(made2.message, made2.act in acts ? made2.act : undefined), target: '_blank', rel: 'noopener' });
      made.replaceChildren(see, text, begin, again);
      made.hidden = false;
      isStale = true;
      heading.focus({ preventScroll: true });
      see.addEventListener('click', () => {
        box.hidden = false;
        made.inert = true;
        shut.focus();
      });
      again.addEventListener('click', () => {
        round++;
        made.hidden = says.hidden = still.hidden = true;
        large.removeAttribute('src');
        form.hidden = false;
        builtAt = -1;
        sheet = sheetOfShop(null, board);
        scene = sceneOf(null, lead);
        show();
        const [first] = Object.values(inputs);
        first.focus();
        first.select();
      });
      const picture = await later;
      if (isGone()) return;
      if (!picture) {
        see.remove();
        return;
      }
      const [up, down, top] = made2.couplet;
      large.alt = fill(copy.cardOf, { name: made2.name, line: made2.line, up, down, top });
      thumb.src = large.src = picture;
      frame.append(thumb);
      see.disabled = false;
      if (!gl) {
        const whole = await loaded(picture),
          pen = penOf(CARD[0], VIEW_TALL - 40);
        pen.drawImage(whole, 0, 0);
        still.src = asPicture(pen);
        still.hidden = false;
        layStill();
      } // the card without its words
    }
    const COMPOSING = 229; // the code of a key that belongs to a word still being composed: Safari says so by nothing else at its end
    goKey.addEventListener('click', build);
    line.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === COMPOSING) return;
      e.preventDefault();
      build();
    });
    const back = () => {
      if (box.hidden) dialog.close();
      else {
        box.hidden = true;
        made.inert = false;
        made.querySelector('.mine-see').focus();
      }
    };
    shut.addEventListener('click', back);
    dialog.addEventListener('cancel', e => {
      if (box.hidden) return;
      e.preventDefault();
      back();
    });
    await closed(dialog);
    isOver = true;
    round++;
    sizes.disconnect();
    night.removeEventListener('change', relight);
    easel.redraw = null;
    canvas.width = canvas.height = 1;
    return shop;
  }

  /* ---------- For the street: the lot beside 慢半拍 ---------- */
  const stateIn = act => (shop ? actOf(act).shop : 'to-let');
  function lot(state) {
    const isEmpty = !shop || state === 'to-let',
      look = shop?.look;
    return {
      wide: WIDE,
      picture: sheetOfShop(shop, lotBoard),
      room: isEmpty ? null : openOf(look),
      person: isEmpty ? null : look.person,
      her: isEmpty
        ? null
        : {
            s: doorOf(look) - look.door * 1.42,
            y: FRONT + 0.85,
            turn: 0,
            mood: state === 'taken' ? 'calm' : 'glad',
            arms: state === 'taken' ? 'read' : 'down',
            holds: state === 'taken' ? 'papers' : 'nothing',
          },
      draw(g) {
        const own = new Street(placesOn(g.places.mine));
        if (isEmpty) {
          drawLot(own);
          drawRent(own);
        } else
          for (const { draw, at: [s, y, z] = [0, 0, 0], size = 1 } of housePartsOf(shop, state)) {
            const from = own.data.length;
            draw(own);
            for (let i = from; i < own.data.length; i += 10) {
              own.data[i] = own.data[i] * size - s;
              own.data[i + 1] = own.data[i + 1] * size + y;
              own.data[i + 2] = own.data[i + 2] * size + z;
            }
          }
        for (const n of own.data) g.data.push(n);
      },
    };
  }
  function mention(act) {
    const { shop: state, mention: said } = actOf(act),
      isOfEmptyLot = state === 'to-let'; // what is said of a lot that is to let is not said of a shop
    if (!said || isOfEmptyLot !== !shop) return null;
    if (!shop) return said;
    const own = fill(said, { name: `「${shop.name}」` });
    return lengthOf(own) <= SPEECH_LETTERS ? own : fill(said, { name: words.nextDoor });
  }
  return {
    open,
    card,
    stateIn,
    lot,
    mention,
    get shop() {
      return shop;
    },
  };
}

export { mineOf };
