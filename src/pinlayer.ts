import L from 'leaflet';
import { SUB_BY_ID, type Pin } from './taxonomy';
import type { MyPin } from './store';

export const NATIVE_Z = 5;
export const toLatLng = (x: number, y: number) => L.latLng(-y / 2 ** NATIVE_Z, x / 2 ** NATIVE_Z);
export const fromLatLng = (ll: L.LatLng) => ({ x: ll.lng * 2 ** NATIVE_Z, y: -ll.lat * 2 ** NATIVE_Z });

export type Drawable =
  | { kind: 'pin'; pin: Pin; found: boolean; dim?: boolean }
  | { kind: 'mine'; pin: MyPin };

const PRIORITY: Record<string, number> = { missao: 3, misterio: 2, easter: 1 };
const MINE_COLOR = '#F4E6CF';

interface Hit { d: Drawable; x: number; y: number; r: number }

export class PinLayer {
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d')!;
  private items: Drawable[] = [];
  private hits: Hit[] = [];
  private frame = 0;
  selectedId: string | null = null;

  constructor(private map: L.Map) {
    this.canvas.className = 'pin-canvas';
    map.getContainer().appendChild(this.canvas);
    map.on('move zoom resize viewreset', () => this.schedule());
    map.on('zoomanim', () => this.canvas.classList.add('is-zooming'));
    map.on('zoomend', () => { this.canvas.classList.remove('is-zooming'); this.schedule(); });
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  setItems(items: Drawable[]) {
    this.items = items.sort((a, b) => this.rank(a) - this.rank(b));
    this.schedule();
  }

  private rank(d: Drawable) {
    if (d.kind === 'mine') return 10;
    return (d.found ? -1 : 0) + (PRIORITY[d.pin.s] ?? 0);
  }

  resize() {
    const { x, y } = this.map.getSize();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = x * dpr;
    this.canvas.height = y * dpr;
    this.canvas.style.width = `${x}px`;
    this.canvas.style.height = `${y}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.schedule();
  }

  schedule() {
    if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); });
  }

  hitTest(p: L.Point): Drawable | null {
    let best: Hit | null = null, bestD = Infinity;
    for (const h of this.hits) {
      const d = Math.hypot(h.x - p.x, h.y - p.y);
      if (d <= Math.max(h.r + 8, 18) && d < bestD) { best = h; bestD = d; }
    }
    return best?.d ?? null;
  }

  private draw() {
    const { ctx, map } = this;
    const size = map.getSize();
    ctx.clearRect(0, 0, size.x, size.y);
    this.hits = [];
    const z = map.getZoom();
    const scale = 2 ** (z - NATIVE_Z);
    const pad = 30;
    let selected: Hit | null = null;
    const vis: [Drawable, L.Point][] = [];
    for (const d of this.items) {
      const pt = map.latLngToContainerPoint(toLatLng(d.pin.x, d.pin.y));
      const m = pad + (d.kind === 'pin' && d.pin.r ? d.pin.r * scale : 0);
      if (pt.x < -m || pt.y < -m || pt.x > size.x + m || pt.y > size.y + m) continue;
      vis.push([d, pt]);
    }
    for (const [d, pt] of vis) {
      if (d.kind !== 'pin' || !d.pin.r) continue;
      const isSel = d.pin.id === this.selectedId;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(12, d.pin.r * scale), 0, Math.PI * 2);
      ctx.fillStyle = SUB_BY_ID[d.pin.s].color;
      ctx.globalAlpha = d.found ? 0.08 : isSel ? 0.26 : 0.16;
      ctx.fill();
      ctx.globalAlpha = d.found ? 0.35 : 0.9;
      ctx.lineWidth = isSel ? 3 : 2;
      ctx.strokeStyle = SUB_BY_ID[d.pin.s].color;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const stamp = z >= 3.25 || vis.length <= 140;

    for (const [d, pt] of vis) {
      const isSel = d.pin.id === this.selectedId;
      const color = d.kind === 'mine' ? MINE_COLOR : SUB_BY_ID[d.pin.s].color;
      const glyph = d.kind === 'mine' ? d.pin.g : SUB_BY_ID[d.pin.s].glyph;
      const faded = d.kind === 'pin' && (d.found || !!d.dim);

      if (d.kind === 'pin' && d.pin.ap && !d.pin.r && stamp) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(26, 430 * scale), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.globalAlpha = faded ? 0.38 : 1;
      let r: number;
      if (stamp || d.kind === 'mine' || isSel) {
        r = isSel ? 17 : z < 4 ? 9.5 : z < 5 ? 11.5 : 13;
        this.drawStamp(pt.x, pt.y, r, color, glyph, d.kind === 'mine');
      } else {
        r = z >= 2.75 ? 4.5 : 3.6;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(11,36,48,.85)';
        ctx.stroke();
      }
      if (d.kind === 'pin' && d.pin.w && stamp && !d.found) {
        ctx.globalAlpha = faded ? 0.5 : 1;
        ctx.beginPath(); ctx.arc(pt.x - r * 0.8, pt.y - r * 0.8, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#0B2430'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#F4E6CF'; ctx.stroke();
        ctx.strokeStyle = '#F4E6CF'; ctx.lineWidth = 1.4; ctx.beginPath();
        ctx.moveTo(pt.x - r * 0.8, pt.y - r * 0.8 - 3.6); ctx.lineTo(pt.x - r * 0.8, pt.y - r * 0.8);
        ctx.lineTo(pt.x - r * 0.8 + 2.6, pt.y - r * 0.8 + 1.2); ctx.stroke();
      }
      if (d.kind === 'pin' && d.found && stamp) {
        ctx.globalAlpha = 1;
        ctx.font = '700 11px "Figtree Variable", system-ui';
        ctx.fillStyle = '#0B2430';
        ctx.beginPath(); ctx.arc(pt.x + r * 0.75, pt.y - r * 0.75, 6.5, 0, Math.PI * 2); ctx.fillStyle = '#7BD389'; ctx.fill();
        ctx.fillStyle = '#0B2430'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✓', pt.x + r * 0.75, pt.y - r * 0.75 + 0.5);
      }
      ctx.globalAlpha = 1;
      const hit = { d, x: pt.x, y: pt.y, r };
      this.hits.push(hit);
      if (isSel) selected = hit;
    }

    if (selected) {
      ctx.beginPath();
      ctx.arc(selected.x, selected.y, selected.r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#FF6A4D';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  private drawStamp(x: number, y: number, r: number, color: string, glyph: string, mine: boolean) {
    const { ctx } = this;
    const teeth = 14;
    ctx.beginPath();
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rr = i % 2 ? r + 2 : r + 3.4;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = mine ? '#FF6A4D' : color;
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.arc(x, y, r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F4E6CF';
    ctx.fill();
    ctx.font = `${Math.round(r * 1.05)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, x, y + 1);
  }
}
