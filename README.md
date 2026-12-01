# Leonida — mapa dos segredos de GTA VI

PWA com o mapa de Leonida e os segredos de GTA VI: missões secretas, easter eggs, mistérios, eventos com horário e animais lendários. Cada ponto tem descrição em português, horário no jogo, requisitos, recompensa, passo a passo e vídeos.

**Acesse:** https://gugotze.github.io/leonida-map/

## Instalar

**iPhone**
1. Abra o link no **Safari** (o Chrome do iPhone não instala).
2. Toque em Compartilhar → **Adicionar à Tela de Início**.

**Android**
1. Abra o link no **Chrome**.
2. Toque no botão **Instalar app** que aparece no mapa, ou no menu ⋮ → **Instalar app** / **Adicionar à tela inicial**.

Nos dois, abra uma vez com internet. Depois disso o mapa funciona offline (os vídeos precisam de internet).

Progresso ("feito") e pins pessoais ficam salvos só no aparelho. Não tem conta nem servidor.

## Recursos

- Abas: Tudo, Missões secretas, Easter eggs, Mistérios, Com horário, Eventos, Animais lendários e Meus pins
- Animais lendários com a área de busca desenhada no mapa, a dica do Bret, o rifle certo e quanto paga
- Filtro "Que horas são no jogo?" mostra só o que dá pra fazer naquela hora
- Painel de cada ponto: horário, requisitos, recompensa, passo a passo, vídeos do YouTube e fonte
- Marcar como feito, ir pro próximo da mesma categoria, compartilhar link do pin
- Busca por nome, região ou palavra-chave
- Pins próprios: toque e segure no mapa
- Grade A–M / 1–9 igual à do mapa oficial impresso

## Desenvolvimento

Requer Node 24+.

```sh
npm install
npm run dev       # servidor de desenvolvimento
npm run build     # type-check + build de produção em dist/
npm run preview   # serve o build em http://localhost:4173
```

Stack: Vite, TypeScript, Leaflet (`CRS.Simple`) e vite-plugin-pwa. Os pins são desenhados num canvas próprio (`src/pinlayer.ts`).

### Dados

| Arquivo | O que é |
| --- | --- |
| `data-src/secrets.json` | Base curada (PT-BR): missões, easter eggs, mistérios e eventos |
| `data-src/locations.json`, `places.json` | Coordenadas do Open GTA 6 Map, usadas via `ref` |
| `data-src/poster-fit.json` | Encaixe do pôster oficial nas coordenadas do jogo (usado só pra grade A–M / 1–9) |
| `public/data/pins.json` | Gerado por `npm run data` (não editar à mão) |
| `public/tiles-jogo/` | Mapa do jogo (GTADB.ORG) em tiles WebP (zoom 0–5, 1 px = 1 m no zoom 5) |

Pra adicionar ou corrigir um segredo, edite `data-src/secrets.json` e rode `npm run data`. Os campos estão descritos no [AGENTS.md](AGENTS.md).

Os tiles saem do mapa do jogo publicado pelo [gtadb.org](https://github.com/rolux/gtadb.org) (captura do mapa de pausa, no mesmo sistema de coordenadas do Open GTA 6 Map, então os pins caem no lugar sem nenhum ajuste). Pra regerar:

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/rolux/gtadb.org.git raw/gtadb
git -C raw/gtadb sparse-checkout set maps/tiles/6/day
npm run tiles
```

Tiles só de oceano são omitidos (o fundo do mapa tem a mesma cor). O commit usado fica em `data-src/GTADB_COMMIT`.

### Deploy

Cada push na `main` faz o build e publica no GitHub Pages (`.github/workflows/deploy.yml`).

## Créditos

- Mapa base: mapa do jogo por [GTADB.ORG](https://github.com/rolux/gtadb.org) e colaboradores, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), convertido pra WebP e recortado. Arte original © Rockstar Games. A grade A–M / 1–9 segue o pôster oficial da Rockstar.
- Coordenadas: [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (fbritoferreira e colaboradores), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Licença em `data-src/LICENSE-open-gta6-map.txt`.
- Textos, horários e passos reescritos em português a partir dos guias públicos citados em cada ponto.

Projeto de fã, sem vínculo com a Rockstar Games ou a Take-Two Interactive.
