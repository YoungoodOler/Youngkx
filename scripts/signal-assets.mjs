import sharp from 'sharp';
const out = 'public/signal';
export async function saveSignal(name, pixels, raw) {
  const asset = sharp(pixels, { raw });
  // Keep chroma detail in the violet filaments, including on 3x phone displays.
  for (const [width, suffix] of [
    [840, '-sm'],
    [1288, '-md'],
    [raw.width, ''],
  ]) {
    await asset
      .clone()
      .resize(width)
      .avif({ quality: 72, chromaSubsampling: '4:4:4', effort: 5 })
      .toFile(out + '/' + name + suffix + '.avif');
  }
  await asset
    .clone()
    .resize(840)
    .webp({ quality: 88 })
    .toFile(out + '/' + name + '-sm.webp');
  await asset.webp({ quality: 89 }).toFile(out + '/' + name + '.webp');
}
