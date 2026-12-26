/*
 * How a lot stands in a window. The camera is always as far away and looks the same way; a window only cuts out another
 * part of what it sees, and larger or smaller.
 * A place is: `s` where the eye is, `u` pixels to one unit, `x` and `y` where in the window the point s, LOOK_AT high,
 * comes to lie.
 */
const LOOK_AT = 4.5,
  PITCH = 0.15,
  EYE_FAR = 26,
  BELOW = LOOK_AT + 0.5; // units, radians, units; how far below the point looked at the pavement's edge is seen
const KINDS_OF_WINDOW = {
  // pixels kept for the bar below, for the pavement, and free above for the corner; how much of the width a screen takes; where what is left over goes
  wide: { bar: 68, words: 40, air: 52, share: 0.4, above: 0.5 },
  low: { bar: 48, words: 6, air: 52, share: 0.4, above: 0.5 },
  phone: { bar: 124, words: 56, air: 52, share: 0.85, above: 0.42 },
};
const LEFT_OF_MIDDLE = 0.035,
  BEYOND = 0.7; // on a phone the next lot looks in from the right; units the picture may show past the first and the last lot
/* How far above the point looked at the camera sees what is `z` high and `y` back: what is high up is nearer to it, and looks higher than it is. */
function seenAbove(z, y) {
  const up = z - LOOK_AT;
  return ((up * Math.cos(PITCH) - y * Math.sin(PITCH)) * EYE_FAR) / (EYE_FAR - y * Math.cos(PITCH) - up * Math.sin(PITCH));
}
const kindOf = (W, H) => (W < H ? 'phone' : H <= 480 ? 'low' : 'wide');
function placeOf({ from, to, lots, name }, i, W, H) {
  const lot = lots[i],
    kind = kindOf(W, H),
    { bar, words, air, share, above } = KINDS_OF_WINDOW[kind],
    { s, w } = lot.screen,
    high = H - bar - words - air,
    widest = (W * share) / w,
    screenTop = seenAbove(lot.top, lot.screen.y),
    signTop = kind === 'phone' && lot.signTop && seenAbove(lot.signTop, lot.screen.y),
    hasRoofSign = signTop && high / (signTop + BELOW) >= widest, // the sign on the roof is shown where it costs the screen nothing
    top = i === 0 && name ? Math.max(screenTop, seenAbove(name[kind].top, name[kind].y)) : hasRoofSign ? signTop : screenTop;
  const u = Math.min(widest, high / (top + BELOW)),
    y = air + (high - (top + BELOW) * u) * above + top * u;
  let x = W * (0.5 - (kind === 'phone' ? LEFT_OF_MIDDLE : 0));
  if (kind !== 'phone') {
    const most = (s - from + BEYOND) * u,
      least = W - (to + BEYOND - s) * u;
    x = most < least ? (most + least) / 2 : Math.min(most, Math.max(least, x));
  }
  return { s, u, x, y, ear: s };
}
/*
 * How a shot of an act stands in a window. A view is: `to`, the point looked at (in the painter's x, y, z), from where
 * (`yaw` to the visitor's right, `pitch` up, `far`), `u` pixels to one unit there, and `x`, `y` where in the window
 * that point lies. A lot's place is one of them.
 */
const PLAY_BAR = { wide: 60, low: 44, phone: 94 }; // pixels kept below while an act plays: the keys that stay, and on a phone the line above them
const HUD_HIGH = 58,
  SHOT_MIDDLE = 0.53,
  FACE_WIDE = 0.6; // pixels kept above; how far down what is looked at lies, below its bubble; how wide a shot is at least, in parts of its height
const viewOfLot = ({ s, u, x, y, ear }) => ({ to: [-s, 0, LOOK_AT], yaw: 0, pitch: PITCH, far: EYE_FAR, u, x, y, ear });
function viewOfShot({ high, wide = high * FACE_WIDE, yaw = 0, pitch = 4, far = 8, side = 0, lift = 0 }, [s, y, z], W, H, zoom = 1) {
  const free = H - HUD_HIGH - PLAY_BAR[kindOf(W, H)],
    u = Math.min(free / high, (W * 0.94) / wide) * zoom;
  return {
    to: [-(s + side), y, z + lift],
    yaw: (yaw * Math.PI) / 180,
    pitch: (pitch * Math.PI) / 180,
    far,
    u,
    x: W / 2,
    y: HUD_HIGH + free * SHOT_MIDDLE,
    ear: s,
  };
}
/* Where the eye of a view is, in the painter's x, y, z. */
const eyeOf = ({ to, yaw, pitch, far }) => [
  to[0] - far * Math.cos(pitch) * Math.sin(yaw),
  to[1] + far * Math.cos(pitch) * Math.cos(yaw),
  to[2] + far * Math.sin(pitch),
];

export { HUD_HIGH, PLAY_BAR, eyeOf, kindOf, placeOf, viewOfLot, viewOfShot };
