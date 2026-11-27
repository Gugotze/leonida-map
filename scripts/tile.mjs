import sharp from 'sharp';
import { rm } from 'node:fs/promises';

const SRC = 'raw/srgb.png';
const SIZE = 8192;
const BG = { r: 11, g: 36, b: 48, alpha: 1 };

const img = sharp(SRC, { limitInputPixels: false });
const { width, height } = await img.metadata();
await rm('public/tiles', { recursive: true, force: true });
const padded = await img
  .extend({ top: 0, left: 0, right: SIZE - width, bottom: SIZE - height, background: BG })
  .removeAlpha()
  .raw()
  .toBuffer();
await sharp(padded, { raw: { width: SIZE, height: SIZE, channels: 3 }, limitInputPixels: false })
  .webp({ quality: 78 })
  .tile({ size: 256, layout: 'google', background: BG, skipBlanks: 3 })
  .toFile('public/tiles');
console.log(`tiled ${width}x${height} into ${SIZE}px pyramid`);
