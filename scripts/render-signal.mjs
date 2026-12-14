// Regenerate with node scripts/render-signal.mjs. Integrate a 2D field of
// luminous filaments at build time. No canvas or shaders needed on first paint.
import sharp from 'sharp';
import { saveSignal } from './signal-assets.mjs';
import { mkdir } from 'node:fs/promises';
const out = 'public/signal';
await mkdir(out, { recursive: true });
const W = 1680,
  H = 1440;
const { PI, sin, cos, pow, min, max } = Math;
const tau = PI * 2;
let seed = 9203;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function scatter() {
  return random() + random() + random() - 1.5;
}
const field = new Float32Array(W * H);
function dot(x, y, e) {
  x = x * W + W / 2;
  y = y * W + H / 2;
  const i = Math.floor(x),
    j = Math.floor(y);
  if (i < 0 || i >= W - 1 || j < 0 || j >= H - 1) return;
  const k = j * W + i,
    fx = x - i,
    fy = y - j;
  field[k] += e * (1 - fx) * (1 - fy);
  field[k + 1] += e * fx * (1 - fy);
  field[k + W] += e * (1 - fx) * fy;
  field[k + W + 1] += e * fx * fy;
}

function cross(t, u, side, noise) {
  const a = t * 6.2 + u * 1.7 + (side === 1 ? -0.19 : 2.83);
  const twist = 0.087 * sin(a) + 0.047 * sin(2 * a + side * 0.7) + 0.08 * u;
  const taper = 0.61 + 0.39 * sin(PI * t) ** 2;
  const bend = 0.009 * cos(t * 6.3 + side * 0.6) + taper * twist * 0.98 + noise;
  const x = 0.65 * t + 0.002 + bend * 0.7 + 0.034 * cos(a) * u;
  const y = side * (0.495 * t - bend * 0.7 + 0.031 * sin(4 * t + u));
  const light =
    pow(max(0, cos(t * PI * 0.93)), 0.79) *
    (0.21 + 0.79 * pow(sin(3.5 * u + 0.7), 4)) *
    (0.94 - 0.49 * cos(12 * t + 0.52 * side));
  return [x, y, light];
}
function iris(t, u, side, noise) {
  const a = t * tau;
  const r = 0.249 + 0.088 * sin(5 * a + u * 2.5) + 0.041 * cos(3 * a + 2 * u) + noise;
  return [r * cos(a + 0.35 * u), r * sin(a + 0.35 * u), 0.33 + 0.3 * cos(3 * a + 2 * u)];
}
function loop(t, u, side, noise) {
  const a = t * tau;
  const b = 0.13 * u;
  const r = 0.301 + 0.07 * sin(3 * a + 1.5 * u) + noise;
  return [
    r * cos(a) + b * 0.42,
    0.215 * sin(2 * a + 0.55 * u) - 0.073 * cos(a) + b * 0.77,
    0.35 + 0.26 * cos(3 * a + u),
  ];
}
function draw(shape, side) {
  for (let i = 0; i < 2500; i++) {
    const u = (random() - 0.5) * 2;
    const fringe = random() < 0.13;
    const grain = fringe ? 0.045 : 0.002;
    const phase = random() * tau,
      spread = scatter() * grain;
    const amp = pow(random(), 11) * 1.16 + 0.015;
    const mode = random();
    for (let j = 0; j < 2600; j++) {
      const t = j / 2600 - 0.5;
      const n = spread * sin(phase + t * 6) + 0.0003 * sin(21 * t + u * 9 + phase);
      const [x, y, p] = shape(t, u, side, n);
      if (mode < 0.24) {
        if (random() > 0.22) continue;
        const jitter = random() ** 4 * 0.062 + 0.001;
        dot(x + scatter() * jitter, y + scatter() * jitter, p * (amp + 0.06) * random() * 11);
      } else {
        dot(x, y, p * amp * (fringe ? 0.35 : 1));
      }
    }
  }
}
const colors = [
  [0, 0, 0],
  [30, 13, 68],
  [74, 39, 211],
  [97, 114, 255],
  [139, 200, 255],
  [210, 241, 255],
  [252, 255, 255],
];
function mapColor(v, c) {
  const t = min(colors.length - 1.001, Math.log(1 + v * 2.9) * 2.5),
    k = Math.floor(t);
  return colors[k][c] + (colors[k + 1][c] - colors[k][c]) * (t - k);
}
async function render(name, shape) {
  field.fill(0);
  draw(shape, 1);
  if (shape === cross) draw(shape, -1);
  const raw = { width: W, height: H, channels: 3 };
  const pixels = Buffer.alloc(W * H * 3);
  for (let i = 0; i < field.length; i++) {
    for (let c = 0; c < 3; c++) pixels[3 * i + c] = mapColor(field[i], c);
  }
  const glow = await sharp(pixels, { raw }).blur(23).raw().toBuffer();
  const soft = await sharp(pixels, { raw }).blur(3).raw().toBuffer();
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = min(255, pixels[i] + soft[i] * 0.15 + glow[i] * 0.44);
  await saveSignal(name, pixels, raw);
}
await render('cross', cross);
await render('iris', iris);
await render('loop', loop);
