// Original covers for the three featured stories. All paths are two-dimensional.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const out = 'public/signal';
await mkdir(out, { recursive: true });
let seed = 31415;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const { sin, cos, PI } = Math;
async function cover(name, colors, make) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="510" viewBox="0 0 960 510">
 <defs>
 <linearGradient id="bg" x2="1" y2=".6"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>
 <linearGradient id="ink" x2=".7" y2="1"><stop stop-color="${colors[2]}"/><stop offset=".6" stop-color="${colors[3]}"/><stop offset="1" stop-color="${colors[4]}"/></linearGradient>
 </defs>
 <rect width="100%" height="100%" fill="url(#bg)"/>
 ${make()}</svg>`;
  const pixels = await sharp(Buffer.from(svg), { density: 144 })
    .resize(960)
    .removeAlpha()
    .raw()
    .toBuffer();
  for (let i = 0; i < pixels.length; i += 3) {
    const noise = (random() - 0.5) * 8;
    for (let c = i; c < i + 3; c++) pixels[c] = Math.min(255, Math.max(0, pixels[c] + noise));
  }
  await sharp(pixels, { raw: { width: 960, height: 510, channels: 3 } })
    .webp({ quality: 74 })
    .toFile(out + '/' + name + '.webp');
}

await cover('layers', ['#17162f', '#292551', '#ebdfff', '#9984fe', '#4432d8'], () => {
  let marks = '';
  for (let j = 0; j < 45; j++) {
    const t = j / 44;
    const x = 450 + 84 * t,
      y = 106 + 308 * t;
    const a = t * 1.36 + 0.26;
    const points = Array.from({ length: 4 }, (_, i) => [
      x + 319 * cos(a + (i * PI) / 2),
      y + 147 * sin(a + (i * PI) / 2),
    ]);
    const path =
      points
        .map((p, i) => {
          const prev = points[(i + 3) % 4],
            next = points[(i + 1) % 4];
          const toward = (q) => p.map((v, c) => 0.92 * v + 0.08 * q[c]);
          return (i ? 'L' : 'M') + toward(prev) + ' Q' + p + ' ' + toward(next);
        })
        .join(' ') + ' Z';
    marks += `<path d="${path}" stroke-width="2.4" stroke="#d7d1ff" stroke-opacity="${1 - t * 0.6}" fill="url(#ink)" fill-opacity="${0.05 + (j === 44 ? 0.5 : 0)}"/>`;
  }
  return marks;
});
await cover('random', ['#071b24', '#15373c', '#a2feff', '#50ddc4', '#118f95'], () => {
  let marks = '';
  for (let j = -26; j < 25; j++) {
    for (let i = -15; i < 81; i++) {
      const x = i * 14 + j * 2.4;
      const y = 273 + j * 11.3 + sin(i * 0.093 + j * 0.098) * 95 + 35 * cos(i * 0.052 - j * 0.114);
      const f = (1 + cos(i * 0.094 + j * 0.092 + 1)) * 0.5;
      const noise = (1 - f) ** 3;
      const size = (0.88 + 5.4 * f) * (1 - random() ** 4 * 0.84);
      marks += `<circle cx="${x + noise * (random() - 0.5) * 89}" cy="${y + noise * (random() - 0.5) * 112}" fill="${random() < 0.82 ? (f > 0.73 ? '#7ef6ed' : '#3ccfc6') : '#e2ffff'}" opacity="${(0.24 + 0.76 * f) * (0.56 + 0.44 * random())}" r="${size}"/>`;
    }
  }
  return marks;
});
await cover('track', ['#341821', '#67332f', '#ffd6b4', '#ff8963', '#ee4d59'], () => {
  let marks = '';
  for (let j = 0; j < 27; j++) {
    const r = 72 + 13 * j;
    marks += `<path d="M -80 ${272 + r} H 312 A ${r} ${r} 0 0 0 ${312 + r} 272 A ${440 - r} ${440 - r} 0 0 1 752 ${272 - 440 + r} H 1200" fill="none" stroke="url(#ink)" stroke-width="${j % 6 === 0 ? '7' : '3.5'}" />`;
  }
  return '<g transform="rotate(-19 480 255)">' + marks + '</g>';
});
