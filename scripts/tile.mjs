import sharp from 'sharp';
import { readdir, mkdir, rm, writeFile } from 'node:fs/promises';

const SRC = process.argv[2] ?? 'raw/gtadb/maps/tiles/6/day';
const OUT = 'public/tiles-jogo';
const MAX_Z = 5;
const LAZY_Z = 4;
const [X0, Y0, X1, Y1] = [152, 150, 648, 822];
const OCEAN = { r: 47, g: 144, b: 176 };

await rm(OUT, { recursive: true, force: true });
let kept = 0, skipped = 0;
const lazy = [];
for (let z = 0; z <= MAX_Z; z++) {
  const span = 256 / 2 ** z;
  for (const f of await readdir(`${SRC}/${z}`)) {
    const [, y, x] = f.replace('.jpg', '').split(',').map(Number);
    if ((x + 1) * span <= X0 || x * span >= X1 || (y + 1) * span <= Y0 || y * span >= Y1) continue;
    const img = sharp(`${SRC}/${z}/${f}`);
    const { channels } = await img.stats();
    if (z >= 3 && channels.every(c => c.stdev < 2.5) && Math.abs(channels[2].mean - OCEAN.b) < 8) { skipped++; continue; }
    await mkdir(`${OUT}/${z}/${y}`, { recursive: true });
    await img.webp({ quality: 74 }).toFile(`${OUT}/${z}/${y}/${x}.webp`);
    if (z >= LAZY_Z) lazy.push(`${z}/${y}/${x}`);
    kept++;
  }
}
await writeFile(`${OUT}/README.txt`, 'GTA VI in-game map tiles: GTADB.ORG and contributors, CC BY 4.0 (https://github.com/rolux/gtadb.org). Re-encoded to WebP and cropped.\n');
await writeFile(`${OUT}/lazy.json`, JSON.stringify(lazy));
console.log(`tiles ${kept}, só oceano (omitidos) ${skipped}`);
