export type TabId = 'missao' | 'easter' | 'misterio' | 'evento' | 'lendario';

export interface Sub {
  id: TabId;
  tab: TabId;
  name: string;
  glyph: string;
  color: string;
  trackable: boolean;
  blurb: string;
}

export interface Tab {
  id: TabId | 'tudo' | 'horario' | 'meus';
  name: string;
  glyph: string;
}

export const TABS: Tab[] = [
  { id: 'tudo', name: 'Tudo', glyph: '🌴' },
  { id: 'missao', name: 'Missões secretas', glyph: '🗝️' },
  { id: 'easter', name: 'Easter eggs', glyph: '🥚' },
  { id: 'misterio', name: 'Mistérios', glyph: '👻' },
  { id: 'horario', name: 'Com horário', glyph: '⏰' },
  { id: 'evento', name: 'Eventos', glyph: '❗' },
  { id: 'lendario', name: 'Animais lendários', glyph: '🦌' },
  { id: 'meus', name: 'Meus pins', glyph: '📍' },
];

export const SUBS: Sub[] = [
  { id: 'missao', tab: 'missao', name: 'Missões secretas', glyph: '🗝️', color: '#FF6A4D', trackable: true,
    blurb: 'Quests escondidas e missões secundárias que só começam se você for ao lugar certo.' },
  { id: 'easter', tab: 'easter', name: 'Easter eggs', glyph: '🥚', color: '#F7C948', trackable: true,
    blurb: 'Referências a filmes, séries e outros jogos da Rockstar.' },
  { id: 'misterio', tab: 'misterio', name: 'Mistérios', glyph: '👻', color: '#B98CFF', trackable: true,
    blurb: 'Fantasmas, OVNIs, criaturas, bunkers e enigmas com código.' },
  { id: 'evento', tab: 'evento', name: 'Eventos', glyph: '❗', color: '#4FD1C5', trackable: true,
    blurb: 'Encontros que acontecem num lugar ou horário específico.' },
  { id: 'lendario', tab: 'lendario', name: 'Animais lendários', glyph: '🦌', color: '#FF8FB8', trackable: true,
    blurb: 'Os 11 animais únicos que o Bret paga: área de busca no mapa, dica, rifle e quanto rende.' },
];

export const SUB_BY_ID = Object.fromEntries(SUBS.map(s => [s.id, s])) as Record<string, Sub>;

export interface Pin {
  id: string;
  s: TabId;
  n: string;
  d?: string;
  x: number;
  y: number;
  a?: string;
  ap?: 1;
  r?: number;
  src?: string;
  h?: string;
  w?: [number, number];
  req?: string;
  rw?: string;
  steps?: string[];
  v?: [string, string][];
  yq?: string;
}

export const inWindow = (w: [number, number], hour: number) =>
  w[0] <= w[1] ? hour >= w[0] && hour < w[1] : hour >= w[0] || hour < w[1];
