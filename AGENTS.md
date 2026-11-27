# Leonida Map (PWA de GTA VI)

Vite + TypeScript + Leaflet (CRS.Simple) + vite-plugin-pwa. Sem backend; progresso e pins do usuário ficam em localStorage.

## Comandos
- `npm run dev` — dev server (abre na rede local com `--host`)
- `npm run build` — `tsc --noEmit` + build de produção em `dist/` (gera o service worker)
- `npm run preview` — serve `dist/` (porta 4173)
- `npm run data` — regenera `public/data/pins.json` a partir de `data-src/`
- `npm run tiles` — corta `raw/srgb.png` em `public/tiles/{z}/{y}/{x}.webp` (precisa do pôster em `raw/`, fora do git)
- `npm run fit` — recalcula `raw/fit.json` (encaixe das coordenadas do Open GTA 6 Map no pôster)

## Dados
- Escopo do app: só missões secretas, easter eggs, mistérios e eventos (decisão do usuário). Nada de lojas, carros ou colecionáveis.
- Fonte principal: `data-src/secrets.json` (curado à mão, em PT-BR). Campos: `id`, `s` (missao|easter|misterio|evento), `n`, `d`, `h` (texto do horário), `w` ([início, fim) em horas, pode virar a meia-noite), `req`, `rw`, `steps[]`, `v` ([[título, url do YouTube]], só vídeos verificados), `yq` (termo da busca de fallback no YouTube), `src`, `ap: 1` (local aproximado).
- Coordenadas: `ref` = id de `data-src/locations.json|places.json` (Open GTA 6 Map, CC BY 4.0, manter crédito) ou `x`/`y` nas unidades desse projeto. O build converte pra pixels do pôster oficial (5775×7900) via `data-src/poster-fit.json`. Leaflet: `latLng(-y/32, x/32)`, zoom nativo 5.
- Taxonomia em `src/taxonomy.ts`. A aba "Com horário" é virtual (pins com `w`).
- Pra adicionar um segredo: editar `secrets.json` e rodar `npm run data && npm run build`.

## Verificação
- `npm run build` sem erros; testar no WebKit (Safari) em viewport de iPhone.
