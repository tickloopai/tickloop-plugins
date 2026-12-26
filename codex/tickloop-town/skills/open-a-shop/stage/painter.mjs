import { ROOM, TALL } from './buildings.mjs';
import { PAINT, ink } from './paint.mjs';
import { root } from './root.mjs';
import { unit } from './shape.mjs';

/* ---------- Drawing it: loading this file touches no page, so that mine.mjs draws with it too ---------- */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a, b) => a.map((v, i) => v - b[i]);
const NEAR_LAMPS = 6,
  NEAR_BOARDS = 5,
  NEAR_ROOMS = 3; // how many of each shine at once: those nearest to the visitor
const VERTEX = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 m; layout(location=3) in vec4 at; layout(location=4) in vec3 as;
uniform mat4 view, light, pose; out vec3 world, normal; out vec4 inLight; out vec2 onSheet; flat out int paint; flat out float lit;
void main() { float c = cos(at.w), s = sin(at.w); vec3 q = p * vec3(as.x, as.x, as.x * as.z); q = vec3(q.x*c - q.y*s, q.x*s + q.y*c, q.z);
  world = (pose * vec4(q + at.xyz, 1.)).xyz; normal = mat3(pose) * vec3(n.x*c - n.y*s, n.x*s + n.y*c, n.z); paint = int(m.x < 0. ? as.y + .5 : m.x + .5); lit = m.y; onSheet = m.zw; inLight = light * vec4(world, 1.); gl_Position = view * vec4(world, 1.); }`;
const SHADE_SIZE = 2048;
/*
 * The light of a room fills it to `from` and is gone at `to`, on the pavement, so that no line runs over a face that
 * leans out of it. Out there it falls between `low` and `high`: over the threshold and under the beam.
 */
const ROOM_LIGHT = { from: ROOM.front - 0.07, to: ROOM.front + 0.35, low: ROOM.floor + 0.03, high: ROOM.top - 0.03 };
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 world, normal; in vec4 inLight; in vec2 onSheet; flat in int paint; flat in float lit; out vec4 color;
uniform vec3 paints[${PAINT.length}], lamps[${NEAR_LAMPS}], sun, sunLight, skyLight; uniform vec4 boards[${NEAR_BOARDS}]; uniform vec2 rooms[${NEAR_ROOMS}]; uniform float night; uniform sampler2DShadow shade; uniform sampler2D sheet;
void main() {
  if (paint == ${ink('art')} && texture(sheet, onSheet).a < .5) discard; // the round corners of the sign
  vec3 base = pow(paint == ${ink('art')} ? texture(sheet, onSheet).rgb : paints[paint], vec3(2.2)), n = normalize(normal), s = inLight.xyz * .5 + .5; float open = 0., slope = max(dot(n, sun), 0.);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) open += texture(shade, vec3(s.xy + vec2(i, j) * ${(1.3 / SHADE_SIZE).toFixed(7)}, s.z - .0012 - .002 * (1. - slope)));
  open = paint == ${ink('far')} || any(greaterThan(abs(s.xy - .5), vec2(.498))) ? 1. : open / 9.; // the skyline is beyond the reach of the shade
  float ground = mix(.74, 1., smoothstep(0., 1.4, world.z + (n.z > .9 ? 1.4 : 0.)));
  vec3 light = mix(vec3(.30, .27, .24), skyLight, n.z * .5 + .5) * .66 * ground + sunLight * slope * open * mix(.8, .3, night);
  if (night > .02) for (int i = 0; i < ${NEAR_LAMPS}; i++) { vec3 d = lamps[i] - world; float r2 = dot(d, d); light += vec3(1., .62, .26) * 1.7 * night * max(dot(n, normalize(d)) * .75 + .25, 0.) / (.7 + r2 * .8); }
  for (int i = 0; i < ${NEAR_BOARDS}; i++) { // a screen shines from its nearest point
    vec4 b = boards[i]; vec3 from = vec3(clamp(world.x, b.x - b.w, b.x + b.w), b.y, clamp(world.z, b.z, b.z + b.w * ${(TALL * 2).toFixed(3)})), d = from - world; float r2 = dot(d, d);
    if (world.y > b.y) light += vec3(.72, .86, 1.) * mix(.1, .85, night) * max(dot(n, normalize(d)) * .7 + .3, 0.) / (1. + r2 * .1);
  }
  float indoors = 0.;
  for (int i = 0; i < ${NEAR_ROOMS}; i++) { vec2 r = rooms[i]; bool isOut = world.y > ${ROOM_LIGHT.from.toFixed(3)};
    vec2 heights = isOut ? vec2(${ROOM_LIGHT.low.toFixed(3)}, ${ROOM_LIGHT.high.toFixed(3)}) : vec2(${(ROOM.floor - 0.01).toFixed(3)}, ${(ROOM.top + 0.01).toFixed(3)});
    if (world.x > r.x && world.x < r.y && world.y > ${(ROOM.back - 0.01).toFixed(3)} && world.z > heights.x && world.z < heights.y) indoors = 1. - smoothstep(${ROOM_LIGHT.from.toFixed(3)}, ${ROOM_LIGHT.to.toFixed(3)}, world.y); // the lamps of a room
    if (night > .02 && world.y > ${ROOM.front}) { vec3 from = vec3(clamp(world.x, r.x, r.y), ${ROOM.front}, clamp(world.z, ${ROOM.floor}, ${ROOM.top})), d = from - world; light += vec3(1., .7, .34) * .9 * night * max(dot(n, normalize(d)) * .6 + .4, 0.) / (1. + dot(d, d) * .5); } // and what falls out on the pavement
  }
  light = mix(light, paint == ${ink('art')} ? vec3(1.) : vec3(1., .89, .72) * mix(1.02, 1.12, night) * (.6 + .5 * max(dot(n, vec3(.4, .6, .69)) * .75 + .25, 0.)), indoors);
  vec3 c = base * light;
  if (paint == ${ink('glass')}) c = mix(mix(c, vec3(1.), .16), lit > .5 ? vec3(1., .66, .24) * 1.1 : base * .35, night);
  if (paint == ${ink('lamp')}) c = mix(c, vec3(1., .82, .45) * 1.4, night);
  if (paint == ${ink('glow')}) c = base * 1.15; // it shines by itself: a telephone, a screen that is on
  if (paint == ${ink('art')}) c = lit > .5 ? base : max(c, base * mix(.75, .62, night));
  color = vec4(pow(min(c, vec3(1.)), vec3(1. / 2.2)), 1.);
}`;
const SHADE_FRAGMENT = `#version 300 es
precision mediump float; void main() {}`;
const multiply = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
function lookAt(eye, to) {
  const z = unit(minus(eye, to)),
    x = unit(cross([0, 0, 1], z)),
    y = cross(z, x),
    d = v => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]);
}
const NEAR = 1,
  FAR = 300;
const SUN = unit([0.55, 0.62, 0.85]),
  SUN_HIGH = 45.7, // degrees
  SUN_GOES = 1.1; // degrees round, for one it climbs
const sunAt = high => {
  const [up, off] = [(high * Math.PI) / 180, ((SUN_HIGH - high) * SUN_GOES * Math.PI) / 180 + Math.atan2(0.62, 0.55)];
  return [Math.cos(up) * Math.cos(off), Math.cos(up) * Math.sin(off), Math.sin(up)];
};
const SHADE_REACH = 21,
  SHADE = new Float32Array([1 / SHADE_REACH, 0, 0, 0, 0, 1 / SHADE_REACH, 0, 0, 0, 0, -2 / 90, 0, 0, 0, -1, 1]);
const lightAt = (s, reach = SHADE_REACH, sun = SUN) => {
  const middle = [-s, 1, 2],
    shade = SHADE.slice();
  shade[0] = shade[5] = 1 / reach;
  return multiply(
    shade,
    lookAt(
      middle.map((v, i) => v + sun[i] * 45),
      middle,
    ),
  );
}; // the shade goes with the visitor
const HOME = [0, 0, 0, 0, 1, 0, 1],
  UNMOVED = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
class Thing {
  // one shape, standing at many places; a place is x, y, z, turn, size, colour, stretch
  constructor(shape, places = [HOME], hasShade = true) {
    this.mesh = new Float32Array(shape.data);
    this.hasShade = hasShade;
    this.put(places);
  }
  put(places) {
    this.places = new Float32Array(places.flat());
  }
}
const place = (s, y, z, turn, size, coat = 0) => [-s, y, z, turn, size, coat, 1];

function painterOf(gl) {
  const MESH_FLOATS = 10,
    PLACE_FLOATS = 7;
  const program = fragment => {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    return {
      p,
      at: Object.fromEntries(
        ['view', 'light', 'pose', 'paints', 'lamps', 'boards', 'rooms', 'sun', 'sunLight', 'skyLight', 'night', 'shade', 'sheet'].map(n => [
          n,
          gl.getUniformLocation(p, n),
        ]),
      ),
    };
  };
  const paint = program(FRAGMENT),
    shade = program(SHADE_FRAGMENT);
  const shadeMap = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadeMap);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE_SIZE, SHADE_SIZE);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const shadeFrame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFrame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadeMap, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.enable(gl.DEPTH_TEST);
  const sheet = gl.createTexture(),
    sharper = gl.getExtension('EXT_texture_filter_anisotropic');
  let copies = [];
  const copyOf = thing => {
    const vao = gl.createVertexArray(),
      places = gl.createBuffer();
    gl.bindVertexArray(vao);
    const mesh = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    gl.bufferData(gl.ARRAY_BUFFER, thing.mesh, gl.STATIC_DRAW);
    for (const [i, size, from] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, 4, 24],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, MESH_FLOATS * 4, from);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, places);
    for (const [i, size, from] of [
      [3, 4, 0],
      [4, 3, 16],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, PLACE_FLOATS * 4, from);
      gl.vertexAttribDivisor(i, 1);
    }
    return { thing, vao, mesh, places };
  };
  const drawCopies = list => {
    for (const c of list) {
      gl.bindVertexArray(c.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, c.thing.mesh.length / MESH_FLOATS, c.thing.places.length / PLACE_FLOATS);
    }
  };
  /* The parts of what moves on a stage: each has one place, its `pose`, and a colour for what is TINTED. */
  const made = new WeakMap(),
    copyFor = thing => {
      if (!made.has(thing)) made.set(thing, copyOf(thing));
      return made.get(thing);
    };
  const drawParts = (parts, at) => {
    for (const { thing, pose, coat = 0 } of parts) {
      const c = copyFor(thing);
      gl.bindVertexArray(c.vao);
      gl.disableVertexAttribArray(3);
      gl.disableVertexAttribArray(4);
      gl.vertexAttrib4f(3, 0, 0, 0, 0);
      gl.vertexAttrib3f(4, 1, coat, 1);
      gl.uniformMatrix4fv(at, false, pose);
      gl.drawArrays(gl.TRIANGLES, 0, thing.mesh.length / MESH_FLOATS);
    }
  };
  return {
    /* Takes the things of one street in, and those of the street before out of the machine's memory. */
    stage(things) {
      for (const c of copies) {
        gl.deleteVertexArray(c.vao);
        gl.deleteBuffer(c.mesh);
        gl.deleteBuffer(c.places);
      }
      copies = things.map(copyOf);
    },
    hang(picture) {
      gl.bindTexture(gl.TEXTURE_2D, sheet);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (sharper) gl.texParameterf(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    },
    draw(matrix, palette, { light, sun = SUN, lamps, boards, rooms }, parts = []) {
      for (const c of copies) {
        gl.bindBuffer(gl.ARRAY_BUFFER, c.places);
        gl.bufferData(gl.ARRAY_BUFFER, c.thing.places, gl.DYNAMIC_DRAW);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFrame);
      gl.viewport(0, 0, SHADE_SIZE, SHADE_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shade.p);
      gl.uniformMatrix4fv(shade.at.view, false, light);
      gl.uniformMatrix4fv(shade.at.light, false, light);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      gl.uniformMatrix4fv(shade.at.pose, false, UNMOVED);
      drawCopies(copies.filter(c => c.thing.hasShade));
      drawParts(
        parts.filter(({ thing }) => thing.hasShade),
        shade.at.pose,
      );
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(paint.p);
      const at = paint.at;
      gl.uniformMatrix4fv(at.view, false, matrix);
      gl.uniformMatrix4fv(at.light, false, light);
      gl.uniform3fv(at.paints, palette.paints);
      gl.uniform3fv(at.lamps, lamps);
      gl.uniform4fv(at.boards, boards);
      gl.uniform2fv(at.rooms, rooms);
      gl.uniform3fv(at.sun, sun);
      gl.uniform3fv(at.sunLight, palette.sun);
      gl.uniform3fv(at.skyLight, palette.sky);
      gl.uniform1f(at.night, palette.night);
      gl.uniform1i(at.shade, 0);
      gl.uniform1i(at.sheet, 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, sheet);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shadeMap);
      gl.uniformMatrix4fv(at.pose, false, UNMOVED);
      drawCopies(copies);
      drawParts(parts, at.pose);
    },
  };
}
const PLAIN_PAINT = {
  '--t-grey': '#8d93a6',
  '--t-blush': '#ff9d8f',
  '--t-glow': '#dff1ff',
  '--t-mine-wall': '#e79a78',
  '--t-mine-trim': '#fff0d2',
  '--t-mine-accent': '#ff8a6b',
}; // for a page whose style sheet does not name them
/** A colour of the style, each part from 0 to 1. A built page writes `#ffffff` as `#fff`. */
const rgb = name => {
  const [, ...digits] = getComputedStyle(root()).getPropertyValue(name).trim() || PLAIN_PAINT[name],
    each = digits.length / 3;
  return [0, 1, 2].map(i => parseInt(digits.slice(i * each, (i + 1) * each).join('').padEnd(2, digits[i * each]), 16) / 255);
};
const readPalette = () => ({
  paints: PAINT.flatMap(n => rgb(`--t-${n}`)),
  sun: rgb('--sun-light'),
  sky: rgb('--sky-light'),
  night: +getComputedStyle(root()).getPropertyValue('--night'),
});

export { FAR, HOME, NEAR, NEAR_BOARDS, NEAR_LAMPS, NEAR_ROOMS, SUN, Thing, cross, lightAt, lookAt, minus, multiply, painterOf, place, readPalette, rgb, sunAt };
