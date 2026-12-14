// Run with node scripts/render-spectrum.mjs. Paint two streams of light in the
// image plane, then grade them separately so the foreground strand stays legible.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { saveSignal } from './signal-assets.mjs';
const out = 'public/signal';
await mkdir(out, { recursive: true });
async function renderCross() {
  const W = 1680,
    H = 1440,
    tau = 2 * Math.PI;
  const { sin, cos, max, min, pow, abs } = Math;
  let seed = 146723;
  function r() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function normal() {
    return r() + r() + r() - 1.5;
  }
  const field = new Float32Array(W * H);
  function pt(x, y, e) {
    x = W * (x + 0.5);
    y = W * y + H / 2;
    const i = x | 0,
      j = y | 0;
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return;
    const k = i + j * W;
    const fx = x - i,
      fy = y - j;
    field[k] += e * (1 - fx) * (1 - fy);
    field[k + 1] += e * fx * (1 - fy);
    field[k + W] += e * (1 - fx) * fy;
    field[k + W + 1] += e * fx * fy;
  }
  function layer(side, sign) {
    for (let n = 0; n < 1600; n++) {
      const s = r() * 2 - 1,
        phase = r() * tau;
      const thin = r() < 0.14,
        noise = normal() * (thin ? 0.035 : 0.0016);
      const scatter = r() < 0.21;
      const exposure = (0.035 + pow(r(), 14) * 3.5) * (thin ? 0.33 : 1);
      const length = 0.92 + 0.055 * normal();
      for (let j = 0; j < 2600; j++) {
        const u = j / 1300 - 1;
        const t = u * length;
        const a = t * 4.55 + side * 1.05 + sign * 0.67;
        const waist = 0.68 + 0.27 * sin(t * 7 - side * 0.35);
        const curve = sin(a + 1.42 * s + side * 0.5);
        const base = 0.034 * sin(5.25 * t + side * 0.36) + 0.009 * sign;
        const bend = base + waist * (0.091 * curve + 0.034 * s) + noise * sin(phase + 3 * t);
        const x =
          0.365 * t +
          0.076 * s * sign +
          0.041 * sin(3.5 * t + 0.8 * s + side) * s +
          side * bend * 0.35;
        const y = side * (0.311 * t + 0.048 * s * sign) - bend * 0.8 - 0.037 * t;
        const end = pow(max(0, 1 - u * u), 0.62);
        const sheen = pow(0.5 + 0.5 * cos(4.2 * s + 8 * t + sign), 3);
        const weight =
          (0.05 +
            sheen * 0.58 +
            0.98 * pow(abs(s), 19) +
            0.25 * pow(0.5 + 0.5 * sin(a + 1.65 * s), 4)) *
          end;
        const light = weight * exposure;
        if (scatter) {
          if (r() > 0.17) continue;
          const blur = 0.001 + 0.063 * pow(r(), 4);
          pt(x + normal() * blur, y + normal() * blur, light * 18 * r());
        } else pt(x, y, light);
      }
    }
  }
  const raw = { width: W, height: H, channels: 3 };
  const pixels = Buffer.alloc(W * H * 3);
  const tones = [
    [
      [0, 0, 0],
      [3, 10, 57],
      [15, 61, 234],
      [52, 146, 255],
      [130, 241, 255],
      [235, 255, 255],
    ],
    [
      [0, 0, 0],
      [19, 4, 63],
      [97, 20, 224],
      [171, 84, 255],
      [254, 168, 252],
      [255, 248, 253],
    ],
  ];
  for (const side of [1, -1]) {
    field.fill(0);
    layer(side, 1);
    layer(side, -1);
    for (let k = 0; k < field.length; k++) {
      const x = (k % W) / W - 0.5,
        y = (((k / W) | 0) - H * 0.5) / W;
      const fade = min(1, max(0, (0.477 - abs(x)) * 14), max(0, (0.414 - abs(y)) * 18));
      const p = min(4.999, Math.log1p(field[k] * 1.09) * 2.35),
        i = p | 0;
      const q = pow(0.5 + 0.49 * sin(6.5 * x + 3.5 * y + side * 1.92), 1.4);
      for (let c = 0; c < 3; c++) {
        const l = tones[0][i][c] * (i + 1 - p) + tones[0][i + 1][c] * (p - i);
        const h = tones[1][i][c] * (i + 1 - p) + tones[1][i + 1][c] * (p - i);
        const e = (l * (1 - q) + h * q) * fade;
        pixels[3 * k + c] = min(255, pixels[3 * k + c] * (1 - 0.77 * min(1, p * 0.53)) + e);
      }
    }
  }
  const blur = (s) => sharp(pixels, { raw }).blur(s).raw().toBuffer();
  const tight = await blur(4),
    glow = await blur(19),
    halo = await blur(71);
  for (let k = 0; k < pixels.length; k++)
    pixels[k] = min(255, pixels[k] * 0.88 + tight[k] * 0.12 + glow[k] * 0.34 + halo[k] * 0.44);

  await saveSignal('cross-prism', pixels, raw);
}
// The wide, lower-contrast trails run between the headline and the main image.
async function renderTrail() {
  const W = 2560,
    H = 1280;
  const { sin, cos, pow, min, exp } = Math;
  let seed = 765534;
  function r() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function n() {
    return r() + r() + r() - 1.5;
  }
  const data = new Float32Array(W * H),
    raw = { width: W, height: H, channels: 3 };
  function add(x, y, l) {
    const i = y | 0;
    if (i < 0 || i >= H - 1 || x < 0 || x >= W) return;
    data[i * W + x] += l * (1 - y + i);
    data[(i + 1) * W + x] += l * (y - i);
  }
  for (let j = 0; j < 2300; j++) {
    const s = 2 * r() - 1,
      f = 6 * r(),
      a = 5 * r();
    const dust = r() < 0.26,
      broad = r() < 0.17;
    const gain = (0.027 + pow(r(), 18) * 1.18) * (broad ? 0.54 : 1) * (dust ? 5 : 1);
    const drift = broad ? 0.15 * n() : 0.008 * n();
    for (let xx = 0; xx < W; xx++) {
      if (dust && r() > 0.075) continue;
      const x = xx / W;
      const curve = 0.752 - 0.2 * x + 0.163 * sin(x * 5.85 - 0.15) - 0.25 * pow(x, 6);
      const y =
        curve +
        (0.062 + 0.071 * cos(x * 7 + 0.4)) * s +
        0.064 * sin(x * 8.2 + 2.5 * s) +
        0.049 * s * cos(6.5 * x - 1.1 * s) +
        0.08 * s * sin(12.4 * x + 1.43 * s) +
        drift * cos(f + x * 4);
      const light =
        (0.07 + pow(0.5 + 0.5 * cos(11 * x + 5 * s + 1.05), 3)) *
        (0.25 + pow(0.5 + 0.5 * sin(x * 10 + a), 4)) *
        gain;
      add(xx, H * (y + (dust ? n() * 0.062 : 0)), light);
    }
  }
  for (let j = 0; j < 50000; j++) {
    const x = r(),
      y = r(),
      dx = x - 0.73,
      dy = (y - 0.52) * 0.5;
    const e = 0.12 * pow(r(), 5) + pow(r(), 30) * 2.8;
    if (r() > 0.13 + 0.63 * exp(-(dx * dx + dy * dy) * 18)) continue;
    const xx = (x * W) | 0,
      yy = (y * H) | 0;
    add(xx, yy, e);
    if (e > 0.46)
      for (let i = 1; i < 9; i++) {
        const v = (e * 0.32) / (i * i);
        add(xx - i, yy, v);
        add(xx + i, yy, v);
        add(xx, yy - i, v);
        add(xx, yy + i, v);
      }
  }
  const pix = Buffer.alloc(W * H * 3);
  for (let i = 0; i < data.length; i++) {
    const x = (i % W) / W,
      y = ((i / W) | 0) / H;
    const intensity = 1 - exp(-data[i] * 1.75);
    const p = 0.5 + 0.5 * sin(12 * x + 3.4 * y + 0.5);
    const strength = 0.32 + 0.55 * x;
    pix[3 * i] = min(255, 255 * intensity * strength * (0.03 + 0.4 * p + 0.3 * intensity));
    pix[3 * i + 1] = min(
      255,
      255 * intensity * strength * (0.16 + 0.27 * (1 - p) + 0.37 * intensity),
    );
    pix[3 * i + 2] = min(255, 255 * intensity * (strength + 0.15));
  }
  const blur = (s) => sharp(pix, { raw }).blur(s).raw().toBuffer();
  const glow = await blur(14),
    haze = await blur(75);
  for (let i = 0; i < pix.length; i++)
    pix[i] = min(255, pix[i] * 0.83 + glow[i] * 0.67 + haze[i] * 1.66);

  await sharp(pix, { raw })
    .resize(2240)
    .webp({ quality: 85 })
    .toFile(out + '/trail.webp');
}
await renderCross();
await renderTrail();
