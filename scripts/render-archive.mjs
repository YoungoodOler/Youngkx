// Rebuild the archive's page fan and cover illustrations with node scripts/render-archive.mjs.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const out = 'public/signal/archive';
await mkdir(out, { recursive: true });
let seed = 483715;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}

const { sin, cos, pow, PI } = Math;

async function pages() {
  const width = 2160,
    height = 1080,
    raw = { width, height, channels: 3 };
  let paths = '';
  // Each side is a sheaf of cubic curves. A second, offset set of curves
  // traces the far edges of the leaves, meeting at the spine.
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 44; i++) {
      const u = i / 44;
      const a = 1.48 * (1 - u ** 2.4) + 0.24;
      const x = 342 + side * (252 * cos(a - 1.47) + 15 * sin(u * 4.9));
      const y = 328 - 202 * sin(1.48 * u ** 1.6) - 36 - 26 * cos(6 * u) + side * 8;
      const k = 70 + 40 * cos(u * 2);
      const turn = side * (104 * (1 - u) - 22 * u);
      const hub = 323 - 11 * u;
      const curve = (ox, oy) => [
        [342 + ox, hub + oy],
        [342 + side * (58 - 35 * u) + ox, hub - 51 - 78 * u + oy],
        [x - turn + ox, y - 87 * (1 - u) + 16 * u + oy],
        [x + ox, y + oy],
      ];
      const [p, c1, c2, q] = curve(0, 0);
      const [r, d1, d2, s] = curve(112, -k * 0.55);
      const leaf =
        'M' + p + 'C' + c1 + ' ' + c2 + ' ' + q + 'L' + s + 'C' + d2 + ' ' + d1 + ' ' + r + 'Z';
      const str = 0.57 + 0.34 * cos(0.28 * i + side) + 0.06 * random();
      paths +=
        '<path d="' +
        leaf +
        '" fill="url(#paper)" fill-opacity="' +
        (0.048 + 0.021 * u) +
        '" stroke="url(#edge)" stroke-width="' +
        (0.65 + 0.48 * str) +
        '" stroke-opacity="' +
        str +
        '"/>';
      for (let j = 0; j < 8; j++) {
        const t = random(),
          [a, b, c, d] = curve(112 * t, -k * 0.55 * t);
        paths +=
          '<path d="M' +
          a +
          'C' +
          b +
          ' ' +
          c +
          ' ' +
          d +
          '" fill="none" stroke="url(#edge)" stroke-width=".4" stroke-opacity="' +
          (0.025 + random() * 0.085) +
          '"/>';
      }
    }
  }
  for (let i = 0; i < 3500; i++) {
    const x = random() * 800,
      y = random() * 400,
      r = pow(random(), 8);
    paths +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (0.16 + r * 0.56) +
      '" fill="#d0e3ff" opacity="' +
      random() * 0.52 +
      '"/>';
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 800 400">
  <defs>
    <linearGradient id="edge" gradientUnits="userSpaceOnUse" x1="90" x2="700" y1="0" y2="130">
      <stop stop-color="#5e4eff"/><stop offset=".23" stop-color="#e5aaff"/>
      <stop offset=".38" stop-color="#9685ff"/><stop offset=".56" stop-color="#d5ddff"/>
      <stop offset=".78" stop-color="#45acff"/><stop offset=".9" stop-color="#ceffff"/><stop offset="1" stop-color="#5140ff"/>
    </linearGradient>
    <linearGradient id="paper" x2=".26" y2="1"><stop stop-color="#784cab"/><stop offset=".25" stop-color="#221c71"/><stop offset=".54" stop-color="#0a0937"/><stop offset="1" stop-color="#0a0923"/></linearGradient>
  </defs>
  <rect width="800" height="400" fill="black"/>${paths}</svg>`;
  const px = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  const glow = (s) => sharp(px, { raw }).blur(s).raw().toBuffer();
  const soft = await glow(5),
    wide = await glow(40),
    aura = await glow(110);
  for (let i = 0; i < px.length; i += 3) {
    const x = ((i / 3) % width) / width,
      y = Math.floor(i / 3 / width) / height;
    const mask = Math.min(1, x * 11, (1 - x) * 11, y * 20, (1 - y) * 10);
    const dust = pow(random(), 7) * 13;
    for (let ch = 0; ch < 3; ch++) {
      const j = i + ch;
      const value = px[j] * 1.11 + soft[j] * 0.72 + wide[j] * 0.48 + aura[j] * 1.18;
      px[j] = Math.max(0, Math.min(255, mask * (value * [0.96, 0.92, 1.21][ch] + dust - 2)));
    }
  }
  await sharp(px, { raw })
    .resize(1720)
    .webp({ quality: 91, smartSubsample: true })
    .toFile(out + '/pages.webp');
}

await pages();

// Keep the small illustrations deterministic when the masthead changes.
seed = 483715;
const series = (count, draw) =>
  Array.from({ length: count }, (_, i) => draw(i, i / count)).join('');
async function cover(name, [bg, shade, light, ink], draw) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="850" viewBox="0 0 960 510">
    <defs>
      <radialGradient id="bg"><stop stop-color="${shade}"/><stop offset="1" stop-color="${bg}"/></radialGradient>
      <linearGradient id="light" x2=".6" y2="1"><stop stop-color="${ink}"/><stop offset=".45" stop-color="${light}"/><stop offset=".76" stop-color="${ink}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
    </defs>
    <rect width="960" height="510" fill="url(#bg)"/>
    <g stroke="url(#light)" stroke-linejoin="round" stroke-width="2.8" fill="none" transform="translate(480 255)">${draw()}</g>
  </svg>`;
  const raw = { width: 800, height: 425, channels: 3 };
  const pixels = await sharp(Buffer.from(svg)).resize(raw.width).removeAlpha().raw().toBuffer();
  const glow = await sharp(pixels, { raw }).blur(7).raw().toBuffer();
  for (let i = 0; i < pixels.length; i += 3) {
    const grain = (random() - 0.5) * 10;
    for (let c = i; c < i + 3; c++)
      pixels[c] = Math.min(255, Math.max(0, pixels[c] + 0.006 * glow[c] ** 1.68 + grain));
  }
  await sharp(pixels, { raw })
    .webp({ quality: 83 })
    .toFile(out + '/' + name + '.webp');
}

await cover(
  'circuits',
  ['#0a1024', '#183374', '#d5f9ff', '#448cff'],
  () =>
    '<g transform="rotate(-14)">' +
    series(
      4,
      (i) =>
        '<g transform="rotate(' +
        90 * i +
        ')">' +
        series(18, (j) => {
          const x = (j - 8.5) * 14,
            y = 150 + random() * 48;
          return (
            '<path d="M' +
            x +
            ' 125V' +
            y +
            'l' +
            x +
            ' ' +
            Math.abs(x) +
            'v320"/><circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="3" fill="#82caff"/>'
          );
        }) +
        '</g>',
    ) +
    series(
      6,
      (i) =>
        '<rect x="' +
        (-125 + i * 12) +
        '" y="' +
        (-125 + i * 12) +
        '" width="' +
        (250 - i * 24) +
        '" height="' +
        (250 - i * 24) +
        '" rx="10"/>',
    ) +
    '</g>',
);

await cover('greedy', ['#261624', '#692b20', '#fff2b8', '#ec8733'], () =>
  series(
    115,
    (i, t) =>
      '<ellipse transform="rotate(' +
      i * 7.2 +
      ')" cx="' +
      195 * t +
      '" rx="' +
      (38 + 127 * t) +
      '" ry="' +
      (12 + 92 * t) +
      '" stroke-opacity="' +
      (1 - 0.64 * t) +
      '"/>',
  ),
);

await cover(
  'sort',
  ['#0e1933', '#10335b', '#9affee', '#267dce'],
  () =>
    '<g transform="rotate(9)">' +
    series(49, (i) => {
      const x = (i - 24) * 18,
        h = 45 + i * 8 + 55 * sin(i * 0.32);
      return (
        '<rect x="' +
        x +
        '" y="' +
        (194 - h) +
        '" width="11" height="' +
        h +
        '" rx="5" fill="url(#light)" stroke="none"/>'
      );
    }) +
    '</g>',
);

await cover('library', ['#211834', '#653665', '#f1d8ff', '#b888ff'], () =>
  series(
    31,
    (i, t) =>
      '<rect transform="translate(' +
      (t - 0.5) * 530 +
      ' ' +
      70 * cos(t * 6) +
      ') rotate(' +
      (t * 105 - 60) +
      ')" x="-120" y="-120" width="240" height="240" rx="32" fill="#392454" fill-opacity=".27"/>',
  ),
);

await cover('python', ['#101c32', '#2b3d64', '#fff4be', '#fbc74b'], () =>
  series(
    2,
    (j) =>
      '<g transform="rotate(' +
      (j * 180 - 23) +
      ')" stroke="' +
      (j ? '#90d5ff' : 'url(#light)') +
      '">' +
      series(
        23,
        (i, t) =>
          '<ellipse cx="' +
          (108 + t * 68) +
          '" cy="0" rx="' +
          (228 - t * 124) +
          '" ry="' +
          (128 + t * 18) +
          '" transform="rotate(' +
          (t * 68 - 40) +
          ',122,0)"/>',
      ) +
      '</g>',
  ),
);

await cover('codex', ['#062420', '#165b4a', '#cffff7', '#36cba5'], () =>
  series(
    70,
    (i, t) =>
      '<ellipse rx="' +
      (125 + 16 * cos(t * PI * 8)) +
      '" ry="240" transform="rotate(' +
      180 * t +
      ')" stroke-opacity=".77"/>',
  ),
);

await cover(
  'printf',
  ['#191433', '#38215c', '#fbd4ff', '#ba67da'],
  () =>
    series(
      38,
      (i, t) => '<path d="M' + (-498 + t * 502) + ' -196l174 196-174 196" stroke-width="5"/>',
    ) +
    series(
      11,
      (i) => '<path d="M160 ' + (94 + 9 * i) + 'h205" stroke="#f79ffd" stroke-width="4"/>',
    ),
);

await cover('tree', ['#17243c', '#2c4565', '#d5fcff', '#75cbff'], () => {
  function branch(x, y, length, angle, level) {
    const nx = x + length * sin(angle),
      ny = y - length * cos(angle);
    let line =
      '<path stroke="#90cfff" stroke-width="' +
      level * 0.56 +
      '" d="M' +
      x +
      ' ' +
      y +
      'L' +
      nx +
      ' ' +
      ny +
      '"/><circle cx="' +
      nx +
      '" cy="' +
      ny +
      '" r="' +
      (level + 1) +
      '" fill="#c8faff"/>';
    if (level > 1)
      for (const side of [-1, 1])
        line += branch(nx, ny, length * 0.755, angle + side * 0.61, level - 1);
    return line;
  }
  return branch(0, 287, 130, 0, 9);
});

await cover(
  'http',
  ['#181536', '#2c327b', '#d3f5ff', '#7b9aff'],
  () =>
    '<g transform="rotate(22)">' +
    series(25, (i, t) => '<ellipse rx="' + 230 * cos(t * 1.55) + '" ry="230"/>') +
    series(
      23,
      (i, t) =>
        '<ellipse cy="' +
        230 * cos(t * PI) +
        '" rx="' +
        230 * sin(t * PI) +
        '" ry="' +
        58 * sin(t * PI) +
        '" stroke="#bfd7ff" stroke-opacity=".65"/>',
    ) +
    '</g><ellipse transform="rotate(-23)" rx="421" ry="87" stroke="#c4edff" stroke-width="4"/>',
);
