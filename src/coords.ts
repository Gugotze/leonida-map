import fit from '../data-src/poster-fit.json';

export const UNIT = 32;
export const W = 648 * UNIT, H = 822 * UNIT, X0 = 152 * UNIT, Y0 = 150 * UNIT;

export const posterToGame = (x: number, y: number) => ({
  x: Math.round(((x - fit.tx) / fit.sx) * UNIT * 10) / 10,
  y: Math.round(((y - fit.ty) / fit.sy) * UNIT * 10) / 10,
});

export function gridRef(x: number, y: number) {
  const px = (fit.sx * x) / UNIT + fit.tx, py = (fit.sy * y) / UNIT + fit.ty;
  const col = Math.min(9, Math.max(1, Math.floor((px - 194.3) / 598.7) + 1));
  const row = 'ABCDEFGHIJKLM'[Math.min(12, Math.max(0, Math.floor((py - 134.4) / 587.6)))];
  return `${row}${col}`;
}
