import { makeScore } from './score.mjs';
import { diceOf, streetSound } from './sound.mjs';

/*
 * The sound is on until the visitor turns it off with its one key, and then off until they turn it on again. A browser
 * may keep a page silent until it is touched: so long the key offers the sound, and the first touch of anything brings
 * it. Silent until the town is drawn, and whenever the page is out of sight or a replay is open.
 */
const VOLUME = 1,
  FADE_SECONDS = 0.12,
  REST_MS = 600,
  LISTEN_MS = 100,
  PAUSE_MS = 20,
  AHEAD_SECONDS = 0.6,
  GREET_AGAIN_MS = 25000,
  CLICK_MS = 400, // within which a browser makes a click out of a press
  GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']; // which of them lets a page sound differs from browser to browser
/* `whereIsReader` answers { ear, span, isNight }; `onTurned` hears whether the visitor wants the sound, when they turn it. */
function soundKey(button, whereIsReader, { isWanted, onTurned }) {
  let lots = [],
    street,
    score,
    isAllowed = false, // by the browser, which never takes it back
    isAway = false,
    isResting = true, // until the town is drawn
    rest = 0,
    heard = '',
    wasNight,
    isPressing = false,
    release = 0;
  const greeted = {};
  const ctx = new AudioContext(),
    master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const isOn = () => isWanted && isAllowed,
    isOffered = () => isWanted && !isAllowed,
    isDue = () => isWanted && !isAway && !isResting && !document.hidden,
    isHeard = () => isAllowed && isDue(),
    pause = () => new Promise(go => setTimeout(go, PAUSE_MS));
  function settle() {
    button.setAttribute('aria-pressed', isOn());
    if (!isOffered() && !isPressing) button.classList.add('is-known');
    clearTimeout(rest);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(isHeard() ? VOLUME : 0, ctx.currentTime, FADE_SECONDS);
    if (isDue()) ctx.resume();
    else rest = setTimeout(() => ctx.suspend(), REST_MS);
  }
  function begin() {
    score = makeScore(ctx, master);
    street = streetSound(ctx, score.street, diceOf(Date.now() | 0));
    street.stand(lots);
    score.prepare(pause, lots.find(({ music }) => music)?.music);
    setInterval(() => {
      if (!isHeard() || ctx.state !== 'running') return;
      const place = whereIsReader(),
        now = JSON.stringify(place);
      if (now !== heard) {
        heard = now;
        street.listen(place);
      }
      if (place.isNight !== wasNight) {
        wasNight = place.isNight;
        street.prepare(pause).then(() => {
          heard = '';
        });
      }
      street.go(AHEAD_SECONDS);
    }, LISTEN_MS);
  }
  button.hidden = false;
  ctx.addEventListener('statechange', () => {
    if (isAllowed || ctx.state !== 'running') return;
    isAllowed = true;
    begin();
    settle();
  });
  settle();
  button.addEventListener('click', () => {
    isWanted = !isOn();
    isAway = false;
    onTurned(isWanted);
    settle();
    if (isWanted) ctx.resume(); // also while the street is held: only a press gets the browser's leave, and the key shows it
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) isAway = false;
    settle();
  });
  const back = e => {
    if (!isAllowed && e.composedPath().includes(button)) return; // or the sound would be on before the key is let go, which then turned it off
    if (isAway || (isDue() && ctx.state !== 'running')) {
      isAway = false;
      settle();
    }
  }; // a replay may have opened beside this window; a phone may have stopped the sound for a call
  addEventListener('focus', e => {
    if (isAllowed) back(e);
  }); // it lets no page sound, and in a frame it comes amid the first press on the key, which then turned the sound off
  /* The key gives up its words only once nothing is pressed: the keys beside it would move from under the finger. */
  addEventListener(
    'pointerdown',
    () => {
      clearTimeout(release);
      isPressing = true;
    },
    true,
  );
  for (const end of ['pointerup', 'pointercancel'])
    addEventListener(
      end,
      () => {
        release = setTimeout(() => {
          isPressing = false;
          settle();
        }, CLICK_MS);
      },
      true,
    );
  for (const gesture of GESTURES) addEventListener(gesture, back, true); // before anything there can keep it to itself
  addEventListener('click', e => {
    if (e.defaultPrevented || !e.target.closest('a, button')) return;
    if (isHeard()) street.press();
    if (e.target.closest('a')) {
      isAway = true;
      settle();
    }
  });
  return {
    /* Whether the browser still keeps back the sound the visitor may have. */
    isOffered,
    score: () => (isHeard() ? score : null),
    /* The act is over, or the visitor goes on. Told while nobody hears it too, or what lay under the act would lie under the street once the sound is back. */
    end: () => score?.cue('act-end', {}),
    hush: () => score?.hush(),
    stand(there) {
      lots = there;
      if (!street) return;
      street.stand(lots);
      heard = '';
      street.prepare(pause);
    },
    /* Silent while the town rests, as it does until it is drawn. */
    rest(is) {
      isResting = is;
      settle();
    },
    greet(id) {
      if (!isHeard() || performance.now() - (greeted[id] ?? -Infinity) < GREET_AGAIN_MS) return;
      greeted[id] = performance.now();
      street.greet(id);
    },
  };
}

export { soundKey };
