import { makeScore } from './score.mjs';
import { diceOf, streetSound } from './sound.mjs';

/*
 * The visitor's one key. Silent until it is pressed, and whenever the page is out of sight or a replay is open.
 */
const VOLUME = 1,
  FADE_SECONDS = 0.12,
  REST_MS = 600,
  LISTEN_MS = 100,
  PAUSE_MS = 20,
  AHEAD_SECONDS = 0.6,
  GREET_AGAIN_MS = 25000;
function soundKey(button, whereIsReader) {
  // `whereIsReader` answers { ear, span, isNight }
  let lots = [],
    ctx,
    master,
    street,
    score,
    isWanted = false,
    isAway = false,
    isResting = false,
    rest = 0,
    heard = '',
    wasNight;
  const greeted = {};
  const isHeard = () => isWanted && !isAway && !isResting && !document.hidden,
    pause = () => new Promise(go => setTimeout(go, PAUSE_MS));
  function settle() {
    button.setAttribute('aria-pressed', isWanted);
    if (!ctx) return;
    clearTimeout(rest);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(isHeard() ? VOLUME : 0, ctx.currentTime, FADE_SECONDS);
    if (isHeard()) ctx.resume();
    else rest = setTimeout(() => ctx.suspend(), REST_MS);
  }
  function begin() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    score = makeScore(ctx, master);
    street = streetSound(ctx, score.street, diceOf(Date.now() | 0));
    street.stand(lots);
    score.prepare(pause);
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
  button.addEventListener('click', () => {
    isWanted = !isWanted;
    button.classList.add('is-known');
    isAway = false;
    if (!ctx) begin();
    settle();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) isAway = false;
    settle();
  });
  const back = () => {
    if (isAway || (isHeard() && ctx.state !== 'running')) {
      isAway = false;
      settle();
    }
  }; // a replay may have opened beside this window; a phone may have stopped the sound for a call
  addEventListener('focus', back);
  addEventListener('pointerdown', back);
  addEventListener('keydown', back);
  addEventListener('click', e => {
    if (!isHeard() || e.defaultPrevented || !e.target.closest('a, button')) return;
    street.press();
    if (e.target.closest('a')) {
      isAway = true;
      settle();
    }
  });
  return {
    score: () => (isHeard() ? score : null),
    stand(there) {
      lots = there;
      if (!street) return;
      street.stand(lots);
      heard = '';
      street.prepare(pause);
    },
    /* Silent while the town rests. */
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
