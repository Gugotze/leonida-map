import 'leaflet/dist/leaflet.css';
import '@fontsource/shrikhand/latin-400.css';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import './styles.css';
import L from 'leaflet';
import { registerSW } from 'virtual:pwa-register';
import { TABS, SUBS, SUB_BY_ID, inWindow, type Pin, type Sub } from './taxonomy';
import { prefs, found, mine, savePrefs, saveMine, toggleFound, type ActiveTab, type MyPin } from './store';
import { PinLayer, toLatLng, fromLatLng, NATIVE_Z, type Drawable } from './pinlayer';
import { W, H, X0, Y0, gridRef } from './coords';

registerSW({ immediate: true });

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ---------- Map ---------- */
const bounds = L.latLngBounds(toLatLng(X0, H), toLatLng(W, Y0));
const map = L.map('map', {
  crs: L.CRS.Simple,
  minZoom: -1,
  maxZoom: 7,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  wheelPxPerZoomLevel: 90,
  maxBounds: bounds.pad(0.15),
  maxBoundsViscosity: 0.9,
  zoomControl: false,
  attributionControl: false,
});
L.tileLayer('tiles-jogo/{z}/{y}/{x}.webp', {
  tileSize: 256,
  minZoom: -2,
  minNativeZoom: 0,
  maxNativeZoom: NATIVE_Z,
  maxZoom: 7,
  noWrap: true,
  bounds,
  keepBuffer: 4,
  errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
}).addTo(map);
L.control.attribution({ position: 'bottomleft', prefix: false })
  .addAttribution('Mapa do jogo: <a href="https://github.com/rolux/gtadb.org" target="_blank" rel="noopener">GTADB.ORG</a> · Dados: <a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener">Open GTA 6 Map</a> (CC BY 4.0)')
  .addTo(map);
function fitAll() {
  map.fitBounds(bounds.pad(-0.08));
  map.setMinZoom(Math.max(-1, map.getBoundsZoom(bounds, false) - 0.25));
}
fitAll();

const layer = new PinLayer(map);
new ResizeObserver(() => {
  const fresh = map.getSize().y < 50;
  map.invalidateSize({ pan: false });
  if (fresh && map.getSize().y >= 50) fitAll();
  layer.resize();
}).observe(map.getContainer());

/* ---------- Data ---------- */
let pins: Pin[] = [];
let regions: { n: string; x: number; y: number }[] = [];
const byId = new Map<string, Pin>();
const totals: Record<string, number> = {};

function visibleSubs(tab: ActiveTab) {
  if (tab === 'meus') return [];
  return SUBS.filter(s => (tab === 'tudo' || tab === 'horario' || s.tab === tab) && prefs.subs[s.id] && totals[s.id]);
}

const availableNow = (p: Pin) => prefs.hour === null || !p.w || inWindow(p.w, prefs.hour);

function refresh() {
  const on = new Set(visibleSubs(prefs.tab).map(s => s.id));
  const items: Drawable[] = [];
  for (const p of pins) {
    if (!on.has(p.s)) continue;
    if (prefs.tab === 'horario' && !p.w) continue;
    const f = found.has(p.id);
    if (f && prefs.hideFound && p.id !== layer.selectedId) continue;
    const now = availableNow(p);
    if (!now && prefs.tab === 'horario' && p.id !== layer.selectedId) continue;
    items.push({ kind: 'pin', pin: p, found: f, dim: !now });
  }
  for (const m of mine) items.push({ kind: 'mine', pin: m });
  layer.setItems(items);
  renderTabs();
  renderClock();
}

/* ---------- Tabs ---------- */
function tabCount(id: ActiveTab) {
  if (id === 'meus') return mine.length;
  if (id === 'horario') return pins.filter(p => p.w).length;
  return SUBS.filter(s => id === 'tudo' || s.tab === id).reduce((n, s) => n + (totals[s.id] || 0), 0);
}

function fmtHour(h: number) { return `${String(h).padStart(2, '0')}h`; }
function renderClock() {
  const el = $('clock');
  el.hidden = prefs.hour === null;
  el.textContent = prefs.hour === null ? '' : `⏰ ${fmtHour(prefs.hour)} no jogo`;
}
function renderTabs() {
  $('tabs').innerHTML = TABS.map(t => `
    <button class="stamp ${prefs.tab === t.id ? 'is-active' : ''}" data-tab="${t.id}" type="button" aria-pressed="${prefs.tab === t.id}">
      <span class="stamp-glyph" aria-hidden="true">${t.glyph}</span>
      <span class="stamp-name">${t.name}</span>
      <span class="stamp-count">${tabCount(t.id as ActiveTab)}</span>
    </button>`).join('');
}
$('tabs').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tab]');
  if (!b) return;
  prefs.tab = b.dataset.tab as ActiveTab;
  savePrefs();
  refresh();
  b.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
  if (prefs.tab === 'meus' && !mine.length) toast('Toque e segure no mapa pra criar um pin seu.');
  if (prefs.tab === 'horario' && prefs.hour === null) openLayers();
  if (sheetMode === 'layers') openLayers();
});

/* ---------- Sheet ---------- */
type SheetMode = 'pin' | 'layers' | 'mine' | 'about' | null;
let sheetMode: SheetMode = null;
const sheet = $('sheet');
function openSheet(mode: SheetMode, html: string) {
  sheetMode = mode;
  $('sheet-body').onclick = null;
  $('sheet-body').onchange = null;
  $('sheet-body').innerHTML = html;
  $('sheet-body').scrollTop = 0;
  sheet.dataset.mode = mode ?? '';
  sheet.classList.add('is-open');
  sheet.setAttribute('aria-hidden', 'false');
}
function closeSheet() {
  sheetMode = null;
  sheet.classList.remove('is-open');
  sheet.setAttribute('aria-hidden', 'true');
  if (layer.selectedId) { layer.selectedId = null; refresh(); }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
$('sheet-close').addEventListener('click', closeSheet);

let dragY: number | null = null;
sheet.querySelector('.sheet-grip')!.addEventListener('pointerdown', e => { dragY = (e as PointerEvent).clientY; });
window.addEventListener('pointerup', e => { if (dragY !== null && e.clientY - dragY > 60) closeSheet(); dragY = null; });

/* ---------- Pin detail ---------- */
function stampHtml(glyph: string, color: string, big = false) {
  return `<span class="mini-stamp ${big ? 'is-big' : ''}" style="--c:${color}" aria-hidden="true">${glyph}</span>`;
}

function flyAbove(x: number, y: number, r?: number) {
  const { x: w, y: h } = map.getSize();
  const z = r ? Math.min(6.5, Math.max(2.5, NATIVE_Z + Math.log2((Math.min(w, h * 0.5) * 0.4) / r))) : Math.max(map.getZoom(), 5.5);
  const shift = window.innerWidth < 900 ? map.getSize().y * 0.22 : 0;
  map.flyTo(toLatLng(x, y + shift / 2 ** (z - NATIVE_Z)), z, { duration: 0.6 });
}

function selectPin(p: Pin, fly = true) {
  const sub = SUB_BY_ID[p.s];
  layer.selectedId = p.id;
  refresh();
  if (fly) flyAbove(p.x, p.y, p.r);
  const isFound = found.has(p.id);
  const area = [p.a, `Grade ${gridRef(p.x, p.y)}`].filter(Boolean).join(' · ');
  const src = p.src
    ? `<a href="${esc(p.src)}" target="_blank" rel="noopener">${esc(new URL(p.src).hostname.replace('www.', ''))}</a> · coordenadas: <a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener">Open GTA 6 Map</a>`
    : `<a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener">Open GTA 6 Map</a> (comunidade) e guias públicos`;
  const now = p.w && prefs.hour !== null ? (inWindow(p.w, prefs.hour) ? '<b class="ok">disponível agora</b>' : '<b class="no">fora do horário</b>') : '';
  const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(`GTA 6 ${p.yq ?? p.n}`)}`;
  openSheet('pin', `
    <div class="pin-head">
      ${stampHtml(sub.glyph, sub.color, true)}
      <div>
        <p class="eyebrow" style="--c:${sub.color}">${esc(sub.name)}</p>
        <h2 class="pin-title">${esc(p.n)}</h2>
        <p class="meta">${esc(area)}</p>
      </div>
    </div>
    ${p.h || p.req || p.rw ? `<dl class="facts">
      ${p.h ? `<div class="fact fact-time"><dt>⏰ Horário</dt><dd>${esc(p.h)} ${now}</dd></div>` : ''}
      ${p.req ? `<div class="fact"><dt>Requisitos</dt><dd>${esc(p.req)}</dd></div>` : ''}
      ${p.rw ? `<div class="fact fact-reward"><dt>Recompensa</dt><dd>${esc(p.rw)}</dd></div>` : ''}
    </dl>` : ''}
    ${p.r ? `<p class="note">Área de busca: raio de uns ${Math.round(p.r / 50) * 50} m${p.ap ? ' (posição estimada pela dica)' : ''}. O animal aparece em algum ponto dentro do círculo.</p>`
      : p.ap ? `<p class="note">Local aproximado. Procure dentro do círculo tracejado.</p>` : ''}
    ${p.d ? `<p class="desc">${esc(p.d)}</p>` : ''}
    ${p.steps ? `<h3 class="mini-head">Passo a passo</h3><ol class="steps">${p.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    <h3 class="mini-head">Vídeos</h3>
    <div class="videos">
      ${(p.v ?? []).map(([t, u]) => `<a class="video" href="${esc(u)}" target="_blank" rel="noopener"><span class="play" aria-hidden="true">▶</span><span>${esc(t)}<small>YouTube</small></span></a>`).join('')}
      <a class="video video-search" href="${esc(yt)}" target="_blank" rel="noopener"><span class="play" aria-hidden="true">⌕</span><span>${p.v ? 'Mais vídeos' : 'Buscar vídeos'} no YouTube<small>${esc(`"GTA 6 ${p.yq ?? p.n}"`)}</small></span></a>
    </div>
    <div class="actions">
      ${sub.trackable ? `<button class="btn ${isFound ? 'is-done' : 'btn-primary'}" data-act="found" type="button">${p.s === 'lendario' ? (isFound ? '✓ Caçado' : 'Marcar como caçado') : isFound ? '✓ Feito' : 'Marcar como feito'}</button>` : ''}
      <button class="btn" data-act="next" type="button">Próximo ${esc(sub.glyph)}</button>
      <button class="btn" data-act="share" type="button">Compartilhar</button>
    </div>
    <p class="source">Fonte: ${src}</p>
  `);
  history.replaceState(null, '', `#p=${encodeURIComponent(p.id)}`);
  $('sheet-body').onclick = e => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'found') {
      const now = toggleFound(p.id);
      toast(now ? `Feito: ${p.n}` : 'Marcação removida');
      if (now && navigator.vibrate) navigator.vibrate(15);
      selectPin(p, false);
    } else if (act === 'next') nextNearby(p);
    else if (act === 'share') sharePin(p);
  };
}

function nextNearby(p: Pin) {
  const cands = pins.filter(q => q.s === p.s && q.id !== p.id && !found.has(q.id));
  if (!cands.length) return toast('Você já fez todos dessa categoria.');
  cands.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  ensureVisible(cands[0]);
  selectPin(cands[0]);
}

async function sharePin(p: Pin) {
  const url = `${location.origin}${location.pathname}#p=${encodeURIComponent(p.id)}`;
  const text = `${p.n} — ${SUB_BY_ID[p.s].name} (Grade ${gridRef(p.x, p.y)})`;
  try {
    if (navigator.share) await navigator.share({ title: p.n, text, url });
    else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Link copiado'); }
  } catch { /* cancelado */ }
}

function ensureVisible(p: Pin) {
  const sub = SUB_BY_ID[p.s];
  let changed = false;
  if (prefs.tab !== 'tudo' && prefs.tab !== sub.tab && !(prefs.tab === 'horario' && p.w)) { prefs.tab = sub.tab; changed = true; }
  if (!prefs.subs[sub.id]) { prefs.subs[sub.id] = true; changed = true; }
  if (changed) savePrefs();
}

/* ---------- Layers / filters ---------- */
function subRow(s: Sub) {
  const total = totals[s.id] || 0;
  const done = pins.filter(p => p.s === s.id && found.has(p.id)).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `
    <label class="sub-row">
      <input type="checkbox" data-sub="${s.id}" ${prefs.subs[s.id] ? 'checked' : ''} />
      ${stampHtml(s.glyph, s.color)}
      <span class="sub-name">${esc(s.name)}<small>${esc(s.blurb)}</small></span>
      <span class="sub-count">${done}/${total}</span>
      <span class="bar" style="--p:${pct}%;--c:${s.color}"></span>
    </label>`;
}

function clockHtml() {
  const hours = Array.from({ length: 24 }, (_, h) => h);
  return `
    <div class="group">
      <div class="group-head"><h3>⏰ Que horas são no jogo?</h3></div>
      <p class="hint">Escolha a hora que aparece no seu jogo pra ver só o que dá pra fazer agora.</p>
      <div class="hours">
        <button class="hour ${prefs.hour === null ? 'is-on' : ''}" data-hour="" type="button">Qualquer</button>
        ${hours.map(h => `<button class="hour ${prefs.hour === h ? 'is-on' : ''}" data-hour="${h}" type="button">${fmtHour(h)}</button>`).join('')}
      </div>
    </div>`;
}

function openLayers() {
  if (prefs.tab === 'meus') return openMineList();
  const subs = prefs.tab === 'tudo' || prefs.tab === 'horario' ? SUBS : SUBS.filter(s => s.tab === prefs.tab);
  openSheet('layers', `
    <h2 class="sheet-title">Filtros</h2>
    ${clockHtml()}
    <label class="switch-row">
      <span>Esconder o que já fiz</span>
      <input type="checkbox" role="switch" id="hide-found" ${prefs.hideFound ? 'checked' : ''} />
    </label>
    <div class="group">
      <div class="group-head"><h3>Categorias</h3></div>
      ${subs.map(subRow).join('')}
    </div>
  `);
  $('sheet-body').onchange = e => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'hide-found') prefs.hideFound = el.checked;
    else if (el.dataset.sub) prefs.subs[el.dataset.sub] = el.checked;
    savePrefs();
    refresh();
  };
  $('sheet-body').onclick = e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-hour]');
    if (!b) return;
    prefs.hour = b.dataset.hour === '' ? null : Number(b.dataset.hour);
    savePrefs();
    refresh();
    $('sheet-body').querySelectorAll('.hour').forEach(x => x.classList.toggle('is-on', x === b));
    const n = pins.filter(p => p.w && availableNow(p)).length;
    if (prefs.hour !== null) toast(`${n} com horário disponíveis às ${fmtHour(prefs.hour)}`);
  };
}
$('open-layers').addEventListener('click', () => (sheetMode === 'layers' ? closeSheet() : openLayers()));
$('clock').addEventListener('click', openLayers);

/* ---------- My pins ---------- */
const GLYPHS = ['📍', '⭐', '🚗', '💰', '🔫', '❓', '🏠', '📸'];

function openMineList() {
  openSheet('mine', `
    <h2 class="sheet-title">Meus pins</h2>
    ${mine.length ? `<ul class="list">${mine.map(m => `
      <li><button class="list-item" data-mine="${m.id}" type="button">
        <span class="mini-stamp" style="--c:#FF6A4D">${m.g}</span>
        <span><strong>${esc(m.n)}</strong><small>Grade ${gridRef(m.x, m.y)}${m.d ? ` · ${esc(m.d)}` : ''}</small></span>
      </button></li>`).join('')}</ul>`
      : `<p class="empty">Você ainda não criou nenhum pin. Toque e segure em qualquer ponto do mapa pra marcar um carro, um segredo ou o que quiser lembrar.</p>`}
  `);
  $('sheet-body').onchange = null;
  $('sheet-body').onclick = e => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-mine]')?.dataset.mine;
    const m = mine.find(m => m.id === id);
    if (m) { flyAbove(m.x, m.y); editMine(m); }
  };
}

function editMine(m: MyPin, isNew = false) {
  layer.selectedId = m.id;
  refresh();
  openSheet('mine', `
    <h2 class="sheet-title">${isNew ? 'Novo pin' : 'Editar pin'}</h2>
    <p class="meta">Grade ${gridRef(m.x, m.y)}</p>
    <form id="mine-form" class="form">
      <label>Nome<input name="n" value="${esc(m.n)}" maxlength="60" required /></label>
      <label>Anotação<textarea name="d" rows="3" maxlength="400" placeholder="Ex.: Infernus roxo aparece às 17h">${esc(m.d)}</textarea></label>
      <fieldset class="glyphs"><legend>Ícone</legend>
        ${GLYPHS.map(g => `<label><input type="radio" name="g" value="${g}" ${g === m.g ? 'checked' : ''} /><span>${g}</span></label>`).join('')}
      </fieldset>
      <div class="actions">
        <button class="btn btn-primary" type="submit">Salvar pin</button>
        ${isNew ? '' : '<button class="btn btn-danger" type="button" data-act="del">Excluir pin</button>'}
      </div>
    </form>
  `);
  const form = $('mine-form') as HTMLFormElement;
  $('sheet-body').onchange = null;
  form.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(form);
    m.n = String(fd.get('n')).trim() || 'Meu pin';
    m.d = String(fd.get('d')).trim();
    m.g = String(fd.get('g') || '📍');
    if (!mine.includes(m)) mine.push(m);
    saveMine();
    toast(isNew ? 'Pin salvo' : 'Pin atualizado');
    closeSheet();
    refresh();
  };
  $('sheet-body').onclick = e => {
    if ((e.target as HTMLElement).dataset.act !== 'del') return;
    mine.splice(mine.indexOf(m), 1);
    saveMine();
    toast('Pin excluído');
    closeSheet();
    refresh();
  };
  if (isNew) (form.elements.namedItem('n') as HTMLInputElement).select();
}

function createMineAt(ll: L.LatLng) {
  const { x, y } = fromLatLng(ll);
  if (x < X0 || y < Y0 || x > W || y > H) return;
  if (navigator.vibrate) navigator.vibrate(20);
  editMine({ id: `meu-${Date.now().toString(36)}`, n: 'Meu pin', d: '', g: '📍', x, y }, true);
}

/* ---------- Map interactions ---------- */
map.on('click', e => {
  const d = layer.hitTest(e.containerPoint);
  if (!d) return sheetMode ? closeSheet() : undefined;
  if (d.kind === 'mine') editMine(d.pin);
  else selectPin(d.pin, false);
});
map.on('contextmenu', e => createMineAt(e.latlng));

let pressTimer = 0, pressStart: { x: number; y: number } | null = null;
const container = map.getContainer();
container.addEventListener('touchstart', e => {
  if (e.touches.length !== 1) { clearTimeout(pressTimer); return; }
  const t = e.touches[0];
  pressStart = { x: t.clientX, y: t.clientY };
  pressTimer = window.setTimeout(() => {
    const r = container.getBoundingClientRect();
    createMineAt(map.containerPointToLatLng([pressStart!.x - r.left, pressStart!.y - r.top]));
    pressStart = null;
  }, 550);
}, { passive: true });
container.addEventListener('touchmove', e => {
  const t = e.touches[0];
  if (pressStart && Math.hypot(t.clientX - pressStart.x, t.clientY - pressStart.y) > 10) clearTimeout(pressTimer);
}, { passive: true });
container.addEventListener('touchend', () => clearTimeout(pressTimer));

/* ---------- Search ---------- */
const searchEl = $('search'), input = $<HTMLInputElement>('search-input');
function openSearch() {
  searchEl.classList.add('is-open');
  searchEl.setAttribute('aria-hidden', 'false');
  input.focus();
  runSearch();
}
function closeSearch() {
  searchEl.classList.remove('is-open');
  searchEl.setAttribute('aria-hidden', 'true');
  input.blur();
}
$('open-search').addEventListener('click', openSearch);
$('search-close').addEventListener('click', closeSearch);

let index: { p: Pin; text: string }[] = [];
function buildIndex() {
  index = pins.map(p => ({ p, text: norm([p.n, p.a, SUB_BY_ID[p.s].name, p.d, p.rw, p.yq, p.h].filter(Boolean).join(' ')) }));
}

function runSearch() {
  const q = norm(input.value.trim());
  const out = $('search-results');
  if (!q) {
    out.innerHTML = `
      <p class="results-label">Categorias</p>
      <div class="chips">${SUBS.map(s => `<button class="chip" data-only="${s.id}" type="button" style="--c:${s.color}">${s.glyph} ${esc(s.name)}</button>`).join('')}</div>
      <p class="results-label">Regiões</p>
      <div class="chips">${regions.map((r, i) => `<button class="chip" data-region="${i}" type="button">${esc(r.n)}</button>`).join('')}</div>`;
    return;
  }
  const words = q.split(/\s+/);
  const regionHits = regions.map((r, i) => ({ r, i })).filter(({ r }) => words.every(w => norm(r.n).includes(w)));
  const hits = index.filter(e => words.every(w => e.text.includes(w)))
    .sort((a, b) => Number(norm(b.p.n).includes(q)) - Number(norm(a.p.n).includes(q)))
    .slice(0, 60);
  out.innerHTML = `
    ${regionHits.length ? `<p class="results-label">Regiões</p><div class="chips">${regionHits.map(({ r, i }) => `<button class="chip" data-region="${i}" type="button">${esc(r.n)}</button>`).join('')}</div>` : ''}
    <p class="results-label">${hits.length ? `${hits.length === 60 ? '60+' : hits.length} resultados` : 'Nada encontrado. Tente outra palavra (ex.: satan, fantasma, bunker, ufo).'}</p>
    <ul class="list">${hits.map(({ p }) => {
      const s = SUB_BY_ID[p.s];
      return `<li><button class="list-item" data-pin="${esc(p.id)}" type="button">
        ${stampHtml(s.glyph, s.color)}
        <span><strong>${esc(p.n)}</strong><small>${esc(s.name)}${p.h ? ` · ⏰ ${esc(p.h)}` : ''} · ${gridRef(p.x, p.y)}</small></span>
        ${found.has(p.id) ? '<em class="done">✓</em>' : ''}
      </button></li>`;
    }).join('')}</ul>`;
}
input.addEventListener('input', runSearch);
$('search-results').addEventListener('click', e => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-pin],[data-region],[data-only]');
  if (!el) return;
  closeSearch();
  if (el.dataset.pin) {
    const p = byId.get(el.dataset.pin)!;
    ensureVisible(p);
    selectPin(p);
  } else if (el.dataset.region) {
    const r = regions[Number(el.dataset.region)];
    closeSheet();
    map.flyTo(toLatLng(r.x, r.y), 5, { duration: 0.8 });
  } else if (el.dataset.only) {
    const s = SUB_BY_ID[el.dataset.only];
    prefs.tab = s.tab;
    prefs.subs[s.id] = true;
    savePrefs();
    closeSheet();
    refresh();
    map.flyToBounds(bounds.pad(-0.08), { duration: 0.6 });
    toast(`Mostrando: ${s.name}`);
  }
});

/* ---------- About ---------- */
$('open-about').addEventListener('click', () => openSheet('about', `
  <h2 class="sheet-title">Leonida</h2>
  <p class="desc">Um mapa de bolso dos segredos de GTA VI: ${pins.length} pontos entre missões secretas, easter eggs, mistérios e eventos, com horário, passo a passo e vídeo.</p>
  <h3 class="mini-head">As categorias</h3>
  <ul class="howto">
    ${SUBS.map(s => `<li><strong>${s.glyph} ${esc(s.name)}</strong>: ${esc(s.blurb)}</li>`).join('')}
    <li><strong>⏰ Com horário</strong>: só o que depende da hora do jogo. Em Filtros, escolha a hora que está no seu jogo.</li>
  </ul>
  <h3 class="mini-head">Como usar</h3>
  <ul class="howto">
    <li>Toque num pin pra ver horário, requisitos, recompensa, passo a passo e vídeos.</li>
    <li>O reloginho no pin indica que tem horário específico.</li>
    <li>Toque e segure no mapa pra criar um pin seu.</li>
    <li>A grade (ex.: G7) é a mesma do mapa oficial impresso da Rockstar.</li>
    <li><strong>Instalar no iPhone:</strong> no Safari, Compartilhar → <em>Adicionar à Tela de Início</em>.</li>
    <li><strong>Instalar no Android:</strong> no Chrome, toque em <em>Instalar app</em> (botão no mapa) ou ⋮ → <em>Instalar app</em> / <em>Adicionar à tela inicial</em>.</li>
    <li>Depois da primeira abertura, o mapa funciona offline (os vídeos precisam de internet).</li>
  </ul>
  <p class="meta">Seu progresso e seus pins ficam só neste aparelho. O jogo é novo: horários e códigos vêm de guias da comunidade e podem mudar.</p>
  <h3 class="mini-head">Créditos</h3>
  <p class="source">Mapa base: mapa do jogo (captura do mapa de pausa) por <a href="https://github.com/rolux/gtadb.org" target="_blank" rel="noopener">GTADB.ORG</a> e colaboradores, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, convertido pra WebP e recortado; arte original © Rockstar Games. Coordenadas: <a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener">Open GTA 6 Map</a> (fbritoferreira e colaboradores), CC BY 4.0, no mesmo sistema de coordenadas do jogo. Textos, horários e passos foram reescritos em português a partir de guias públicos citados em cada pin.</p>
  <p class="source">Projeto de fã, sem vínculo com a Rockstar Games ou a Take-Two Interactive.</p>
  <div class="actions"><button class="btn btn-danger" data-act="reset" type="button">Apagar meu progresso</button></div>
`));
$('sheet-body').addEventListener('click', e => {
  if (sheetMode !== 'about' || (e.target as HTMLElement).dataset.act !== 'reset') return;
  if (!confirm('Apagar tudo que você marcou como feito? Seus pins continuam.')) return;
  found.clear();
  localStorage.removeItem('lm.found');
  toast('Progresso apagado');
  refresh();
});

/* ---------- Install (Android / Chrome) ---------- */
interface InstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let installEvt: InstallPromptEvent | null = null;
const installBtn = $('install');
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvt = e as InstallPromptEvent;
  installBtn.hidden = false;
});
installBtn.addEventListener('click', async () => {
  if (!installEvt) return;
  await installEvt.prompt();
  const { outcome } = await installEvt.userChoice;
  if (outcome === 'accepted') installBtn.hidden = true;
  installEvt = null;
});
window.addEventListener('appinstalled', () => {
  installBtn.hidden = true;
  toast('App instalado na tela inicial');
});

/* ---------- Toast ---------- */
let toastTimer = 0;
function toast(msg: string) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('is-on'), 2200);
}

/* ---------- Boot ---------- */
function openFromHash() {
  const id = decodeURIComponent(location.hash.match(/^#p=(.+)$/)?.[1] ?? '');
  const p = id && byId.get(id);
  if (p) { ensureVisible(p); selectPin(p); }
}
window.addEventListener('hashchange', openFromHash);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (searchEl.classList.contains('is-open')) closeSearch(); else closeSheet(); }
  if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') { e.preventDefault(); openSearch(); }
});

async function warmTiles() {
  const KEY = 'lm.tiles', VER = 'jogo-2';
  const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (localStorage.getItem(KEY) === VER || conn?.saveData || !('caches' in window)) return;
  const sw = navigator.serviceWorker;
  if (!sw) return;
  if (!sw.controller) await new Promise(r => sw.addEventListener('controllerchange', r, { once: true }));
  const cache = await caches.open('tiles-jogo');
  const have = new Set((await cache.keys()).map(r => new URL(r.url).pathname));
  const list = (await fetch('tiles-jogo/lazy.json').then(r => r.json()) as string[])
    .map(t => new URL(`tiles-jogo/${t}.webp`, location.href).pathname);
  const todo = list.filter(u => !have.has(u));
  let i = 0;
  const get = async (u: string) => {
    if (await fetch(u).then(r => r.ok, () => false)) return;
    await new Promise(r => setTimeout(r, 2000));
    await fetch(u).catch(() => {});
  };
  const worker = async () => { while (i < todo.length) await get(todo[i++]); };
  await Promise.all(Array.from({ length: 6 }, worker));
  for (let t = 0; t < 10; t++) {
    if ((await cache.keys()).length >= list.length) return localStorage.setItem(KEY, VER);
    await new Promise(r => setTimeout(r, 500));
  }
}

fetch('data/pins.json').then(r => r.json()).then(data => {
  pins = data.pins;
  regions = data.regions.sort((a: { n: string }, b: { n: string }) => a.n.localeCompare(b.n));
  for (const p of pins) { byId.set(p.id, p); totals[p.s] = (totals[p.s] || 0) + 1; }
  buildIndex();
  refresh();
  openFromHash();
  document.body.classList.add('is-ready');
  setTimeout(warmTiles, 1500);
});
renderTabs();
