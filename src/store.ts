import { SUBS, type TabId } from './taxonomy';
import { posterToGame } from './coords';

export interface MyPin {
  id: string;
  n: string;
  d: string;
  g: string;
  x: number;
  y: number;
}

export type ActiveTab = TabId | 'tudo' | 'horario' | 'meus';

const KEY = { found: 'lm.found', mine: 'lm.mine', prefs: 'lm.prefs2', coords: 'lm.coords' };

const load = <T>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const save = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

interface Prefs {
  tab: ActiveTab;
  subs: Record<string, boolean>;
  hideFound: boolean;
  hour: number | null;
}

const defaults: Prefs = {
  tab: 'tudo',
  subs: Object.fromEntries(SUBS.map(s => [s.id, true])),
  hideFound: false,
  hour: null,
};

const stored = load<Partial<Prefs>>(KEY.prefs, {});
export const prefs: Prefs = { ...defaults, ...stored, subs: { ...defaults.subs, ...stored.subs } };
export const found = new Set<string>(load<string[]>(KEY.found, []));
export const mine: MyPin[] = load<MyPin[]>(KEY.mine, []);

if (localStorage.getItem(KEY.coords) !== 'jogo') {
  for (const m of mine) Object.assign(m, posterToGame(m.x, m.y));
  if (mine.length) localStorage.setItem(KEY.mine + '.poster', JSON.stringify(load(KEY.mine, [])));
  localStorage.setItem(KEY.mine, JSON.stringify(mine));
  localStorage.setItem(KEY.coords, 'jogo');
}

export const savePrefs = () => save(KEY.prefs, prefs);
export const saveMine = () => save(KEY.mine, mine);

export function toggleFound(id: string): boolean {
  found.has(id) ? found.delete(id) : found.add(id);
  save(KEY.found, [...found]);
  return found.has(id);
}
