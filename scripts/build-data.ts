import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { SUB_BY_ID, type Pin } from '../src/taxonomy.ts';

const read = async (f: string) => JSON.parse(await readFile(`data-src/${f}`, 'utf8'));
const [locations, places, labels, secrets, fit] = await Promise.all(
  ['locations.json', 'places.json', 'labels.json', 'secrets.json', 'poster-fit.json'].map(read),
);

const px = (u: number) => Math.round((fit.sx * u + fit.tx) * 10) / 10;
const py = (v: number) => Math.round((fit.sy * v + fit.ty) * 10) / 10;
const byId = new Map<string, any>([...locations, ...places].map((l: any) => [l.id, l]));

const pins: Pin[] = secrets.map(({ ref, ...s }: any) => {
  if (!SUB_BY_ID[s.s]) throw new Error(`${s.id}: categoria desconhecida ${s.s}`);
  const src = ref ? byId.get(ref) : s;
  if (!src || typeof src.x !== 'number') throw new Error(`${s.id}: sem coordenadas (ref ${ref})`);
  const area = ref ? src.area : undefined;
  return { ...s, x: px(src.x), y: py(src.y), ...(area && !s.a ? { a: area } : {}) };
});

const regions = labels.map((l: any) => ({ n: l.name, x: px(l.x), y: py(l.y) }));
await mkdir('public/data', { recursive: true });
await writeFile('public/data/pins.json', JSON.stringify({ v: Date.now(), pins, regions }));

const count: Record<string, number> = {};
for (const p of pins) count[p.s] = (count[p.s] || 0) + 1;
console.log('pins', pins.length, count, 'com horário', pins.filter(p => p.w).length, 'com vídeo', pins.filter(p => p.v).length);
