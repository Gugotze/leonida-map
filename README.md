# Leonida — mapa dos segredos de GTA VI

PWA com o mapa de Leonida e os segredos de GTA VI: missões secretas, easter eggs, mistérios e eventos com horário. Cada ponto tem descrição em português, horário no jogo, requisitos, recompensa, passo a passo e vídeos.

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

- Abas: Tudo, Missões secretas, Easter eggs, Mistérios, Com horário, Eventos e Meus pins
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
| `data-src/poster-fit.json` | Transformação das coordenadas pro pôster oficial |
| `public/data/pins.json` | Gerado por `npm run data` (não editar à mão) |
| `public/tiles/` | Pôster oficial cortado em tiles WebP (zoom 0–5) |

Pra adicionar ou corrigir um segredo, edite `data-src/secrets.json` e rode `npm run data`. Os campos estão descritos no [AGENTS.md](AGENTS.md).

Os tiles saem do pôster oficial da Rockstar (`npm run tiles`). O arquivo original fica em `raw/`, fora do git: baixe o *Leonida Map – Printable* em rockstargames.com/VI/downloads.

### Deploy

Cada push na `main` faz o build e publica no GitHub Pages (`.github/workflows/deploy.yml`).

## Créditos

- Mapa base: pôster oficial de Leonida © Rockstar Games.
- Coordenadas: [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (fbritoferreira e colaboradores), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), convertidas pro pôster. Licença em `data-src/LICENSE-open-gta6-map.txt`.
- Textos, horários e passos reescritos em português a partir dos guias públicos citados em cada ponto.

Projeto de fã, sem vínculo com a Rockstar Games ou a Take-Two Interactive.
