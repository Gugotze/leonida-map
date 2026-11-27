import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

const DS = 8;
const land = JSON.parse(await readFile('raw/land.json', 'utf8'));
const { data: P, info } = await sharp('raw/srgb.png', { limitInputPixels: false })
  .resize({ width: Math.round(5775 / DS) }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const mask = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const r = P[i * 3], g = P[i * 3 + 1], b = P[i * 3 + 2];
  mask[i] = (b - r > 70 && b > 140) ? 0 : 1;
}
const U = 4, N = 1024 * U;
const d = land.map(poly => poly.map(ring => 'M' + ring.map(([x, y]) => `${x * U},${y * U}`).join('L') + 'Z').join('')).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><rect width="100%" height="100%" fill="#000"/><path d="${d}" fill="#fff" fill-rule="evenodd"/></svg>`;
const { data: Lr } = await sharp(Buffer.from(svg), { limitInputPixels: false }).greyscale().raw().toBuffer({ resolveWithObject: true });

const margin = Math.round(260 / DS);
function score([sx, sy, tx, ty]) {
  let tp = 0, fp = 0, fn = 0;
  for (let py = margin; py < H - margin; py += 2) for (let px = margin; px < W - margin; px += 2) {
    const u = (px * DS - tx) / sx, v = (py * DS - ty) / sy;
    const ui = Math.round(u * U), vi = Math.round(v * U);
    const l = ui >= 0 && vi >= 0 && ui < N && vi < N && Lr[vi * N + ui] > 127 ? 1 : 0;
    const m = mask[py * W + px];
    if (l && m) tp++; else if (l) fp++; else if (m) fn++;
  }
  return tp / (tp + fp + fn);
}
let p = [11.66, 11.66, -1808, -1803], best = score(p);
for (const step of [[0.2, 0.2, 40, 40], [0.05, 0.05, 10, 10], [0.01, 0.01, 2, 2], [0.002, 0.002, 0.5, 0.5]]) {
  let improved = true;
  while (improved) {
    improved = false;
    for (let k = 0; k < 4; k++) for (const sgn of [1, -1]) {
      const q = [...p]; q[k] += sgn * step[k];
      const s = score(q);
      if (s > best) { best = s; p = q; improved = true; }
    }
  }
}
console.log('fit', p, 'IoU', best.toFixed(4));
await writeFile('raw/fit.json', JSON.stringify({ sx: p[0], sy: p[1], tx: p[2], ty: p[3], iou: best }));
