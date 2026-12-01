# Leonida Map (PWA de GTA VI)

Vite + TypeScript + Leaflet (CRS.Simple) + vite-plugin-pwa. Sem backend; progresso e pins do usuário ficam em localStorage.

## Comandos
- `npm run dev` — dev server (abre na rede local com `--host`)
- `npm run build` — `tsc --noEmit` + build de produção em `dist/` (gera o service worker)
- `npm run preview` — serve `dist/` (porta 4173)
- `npm run data` — regenera `public/data/pins.json` a partir de `data-src/`
- `npm run tiles` — converte o mapa do jogo do gtadb (`raw/gtadb/maps/tiles/6/day`, sparse checkout de github.com/rolux/gtadb.org, fora do git) em `public/tiles-jogo/{z}/{y}/{x}.webp`; tiles só de oceano (#2F90B0) são omitidos. O service worker só pré-carrega o app (o Workbox baixa o pré-cache um arquivo por vez, ~7/s no GitHub Pages: com os tiles a instalação levava minutos e o usuário ficava na versão antiga). Os tiles vão pro cache `tiles-jogo` (CacheFirst) conforme vistos e são todos baixados em segundo plano, 6 em paralelo, por `warmTiles()` usando `tiles-jogo/lazy.json`. Se trocar os tiles de novo, mude a pasta e a versão em `warmTiles` pra não servir cache velho
- `npm run fit` — recalcula `raw/fit.json` (encaixe do pôster nas coordenadas do jogo; só serve pra grade A–M/1–9, precisa do pôster em `raw/`)

## Dados
- Escopo do app: missões secretas, easter eggs, mistérios, eventos e os 11 animais lendários do Bret (decisão do usuário). Nada de lojas, carros ou colecionáveis.
- Fonte principal: `data-src/secrets.json` (curado à mão, em PT-BR). Campos: `id`, `s` (missao|easter|misterio|evento|lendario), `n`, `d`, `h` (texto do horário), `w` ([início, fim) em horas, pode virar a meia-noite), `req`, `rw`, `steps[]`, `v` ([[título, url do YouTube]], só vídeos verificados), `yq` (termo da busca de fallback no YouTube), `src`, `ap: 1` (local aproximado), `r` (raio da área de busca, nas mesmas unidades de `x`/`y`; 1 unidade = 32 m; desenha um círculo preenchido e o zoom do pin se ajusta à área).
- Coordenadas: `ref` = id de `data-src/locations.json|places.json` (Open GTA 6 Map, CC BY 4.0, manter crédito) ou `x`/`y` nas unidades desse projeto. O build só multiplica por 32: `pins.json` fica em pixels do zoom 5 do mapa do jogo (1 px = 1 m, mesmo sistema do Open GTA 6 Map e do gtadb). Leaflet: `latLng(-y/32, x/32)`, zoom nativo 5, ilha inteira em zoom ~0. Limites e grade em `src/coords.ts`.
- Até a v1 o mapa era o pôster da Rockstar (encaixe global com erro de ~70 m típico, até ~450 m). `src/store.ts` migra uma vez os pins pessoais antigos (`lm.mine`, pixels do pôster) pra coordenadas do jogo, marca `lm.coords = 'jogo'` e guarda o original em `lm.mine.poster`. `lm.found` é por `id`: nunca renomear ids de `secrets.json`.
- Taxonomia em `src/taxonomy.ts`. A aba "Com horário" é virtual (pins com `w`).
- Pra adicionar um segredo: editar `secrets.json` e rodar `npm run data && npm run build`.

## Verificação
- `npm run build` sem erros; testar no WebKit (Safari) em viewport de iPhone.
