<div align="center">

<img src="./docs/images/hero-banner.webp" alt="Uranai — Celestial Tarot Divination Studio" width="100%" />

<br />

# ✦ Uranai · Celestial Tarot Studio

**A mobile-first, PWA-ready & Docker-native 3D Tarot divination web app crafted with tactile cards, photorealistic cloths, and streaming AI readings.**

<p>
  <a href="./README.md">简体中文</a> &nbsp;·&nbsp;
  <strong>English</strong> &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-09090f?style=flat-square&logo=nextdotjs&logoColor=f0d27a&labelColor=181628" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-09090f?style=flat-square&logo=react&logoColor=67e8f9&labelColor=181628" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-09090f?style=flat-square&logo=typescript&logoColor=a78bfa&labelColor=181628" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-09090f?style=flat-square&logo=tailwindcss&logoColor=38bdf8&labelColor=181628" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Decks-78×2_HD-d4af37?style=flat-square&labelColor=181628" alt="78x2 HD Decks" />
  <img src="https://img.shields.io/badge/i18n-ZH_·_EN_·_JA-e0a4ff?style=flat-square&labelColor=181628" alt="Trilingual ZH / EN / JA" />
  <img src="https://img.shields.io/badge/Docker-Standalone-2496ed?style=flat-square&logo=docker&logoColor=white&labelColor=181628" alt="Docker Ready" />
  <img src="https://img.shields.io/badge/PWA-Mobile_First-3db88c?style=flat-square&labelColor=181628" alt="PWA Ready" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/Code-AGPL--3.0-f59e0b?style=flat-square&labelColor=181628" alt="Code License: AGPL-3.0" /></a>
  <a href="./public/decks/mucha-hamster/LICENSE"><img src="https://img.shields.io/badge/Artwork-CC_BY--NC--SA_4.0-e11d48?style=flat-square&labelColor=181628" alt="Artwork License: CC BY-NC-SA 4.0 (Non-Commercial)" /></a>
</p>

<p>
  <a href="#-interactive-demos">Live Demos</a> &nbsp;·&nbsp;
  <a href="#-live-screenshots">Screenshots</a> &nbsp;·&nbsp;
  <a href="#-key-features">Features</a> &nbsp;·&nbsp;
  <a href="#-dual-full-78-card-hd-decks">Dual Decks</a> &nbsp;·&nbsp;
  <a href="#-5-reading-cloths--texture-studio">Cloth Studio</a> &nbsp;·&nbsp;
  <a href="#-quick-start--deployment">Quick Start</a> &nbsp;·&nbsp;
  <a href="#-tech-stack--architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#-contributing">Contributing</a>
</p>

</div>

---

## ✨ Overview

**Uranai** brings the physical weight, lighting, and quiet ritual of real Tarot reading to the modern web. Whether you are drawing a mindful Daily Oracle under the current lunar phase, sweeping a full 78-card ribbon across a velvet virtual tabletop on an iPad, or laying out your own physical Tarot cards and using the Physical Deck Companion for rapid lookup and AI synthesis, Uranai delivers fluid 60fps ergonomics across phones, tablets, and desktops.

---

## 🎬 Interactive Demos

<div align="center">
  <img src="./docs/images/demo-table-shuffle-en.webp" alt="Virtual Tabletop Shuffle Demo: Riffle, 78-Card Wash, Silk Ribbon & Spread Reveal" width="100%" />
  <br />
  <strong>Virtual Tabletop Shuffle Mode (<code>/table</code>)</strong>
  <br />
  <sub>Riffle shuffle · Full 78-card 2D physics wash on cloth · Vortex gather · Curved silk ribbon draw &amp; spread reveal</sub>
</div>

<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/demo-daily-draw-en.webp" alt="Daily Card Draw Demo: Specular Sheen, 3D Flip & Oracle Insight" width="100%" />
      <br />
      <strong>Daily Oracle Draw (<code>/</code>)</strong>
      <br />
      <sub>Floating 3D specular sheen · Tactile flip reveal · Dynamic gold foil tilt &amp; daily guidance</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/demo-card-inspector-en.webp" alt="360° Card Inspector Demo: Free-Orbit Spin, Gilded Slab Edge & Multi-Domain Reading" width="100%" />
      <br />
      <strong>360° Free-Orbit Card Inspector</strong>
      <br />
      <sub>Smooth 360° front/back orbit · 350gsm gilded slab edges · Interactive Love / Career / Wealth tabs</sub>
    </td>
  </tr>
</table>

---

## 📸 Live Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/screen-daily.webp" alt="Daily Oracle Sanctuary" width="100%" />
      <br />
      <strong>Daily Oracle Sanctuary (<code>/</code>)</strong>
      <br />
      <sub>Live astronomical lunar phase · Daily 3D card draw · 5-dimension meaning &amp; AI insight</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/screen-table.webp" alt="Virtual Tabletop Mode" width="100%" />
      <br />
      <strong>Virtual Tabletop Mode (<code>/table</code>)</strong>
      <br />
      <sub>Full 78-card wash/riffle/cut &amp; silk ribbon · Spread snap · Floating reading card</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/screen-assist.webp" alt="Physical Deck Assist Mode" width="100%" />
      <br />
      <strong>Physical Deck Assist Mode (<code>/assist</code>)</strong>
      <br />
      <sub>Multi-facet rapid card picker · Ultra-light 2D spread map (2-tap swap) · AI oracle</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/screen-inspector-3d.webp" alt="360° Free-Orbit 3D Card Inspector" width="100%" />
      <br />
      <strong>360° Free-Orbit 3D Card Inspector</strong>
      <br />
      <sub>350gsm gilded slab edges · Gyroscopic specular sheen · Upright &amp; reversed guide</sub>
    </td>
  </tr>
</table>

<details>
  <summary>📖 <strong>Expand to preview: 78-Card Arcana Gallery (<code>/gallery</code>)</strong></summary>
  <br />
  <div align="center">
    <img src="./docs/images/screen-gallery.webp" alt="78-Card Arcana Gallery" width="92%" />
  </div>
</details>

---

## 🌟 Key Features

### 1. Tactile 3D Card Physics & Sensory Craft
- **Gilded 350gsm Slab & Dynamic Sheen**: Layered gilded edges, subtle linen grain, and real-time metallic light sheen tracking pointer motion or device gyroscope — powered by a global singleton gyroscope bus and pure CSS variables for zero React re-renders.
- **360° Free-Orbit Inspection**: Open any card in an interactive full-screen 360° viewer to rotate freely across front & back, inspect gilded edges, and toggle upright/reversed orientations.
- **Procedural Audio & Haptics**: Web Audio API synthesized paper rustle, shuffle, draw, flip, and crystal chime cues paired with optional tactile vibration on mobile.

### 2. Four Purpose-Built Reading Modes
| Mode | Route | Highlights |
| :--- | :---: | :--- |
| **Daily Oracle** | `/` | Astronomical moon-phase & illumination indicator, single-card daily ritual, 5-dimension meaning, and streaming AI reflection. |
| **Guided Spread Reading** | `/reading` | 6 life categories × 6 classic spreads (1 to 10 cards), multi-stage shuffle & cut ritual, one-thumb mobile arc fan draw, and progressive card reveal. |
| **Virtual Tabletop** | `/table` | Full-viewport velvet canvas built for iPad & desktop: true full **78-card** wash shuffle, riffle shuffle, cut, gesture-driven silk ribbon spread, drag-to-place or spread-slot snapping, querent-facing rotation, clean mode, and bottom-right quick interpretation popup. |
| **Physical Deck Assist** | `/assist` | Built for readers drawing **real physical Tarot decks**: lightning search (names, aliases, suits, numbers, elements, keyboard-free quick chips), instant 5-dimension lookup modal, **ultra-lightweight 2D spread position preview map** (2-tap slot swapping, clarifier tray & Celtic Cross quick bar), and full AI synthesis. |

### 3. Customizable Divination Deck Pool Rules
- Switch draw pools anytime across Virtual Tabletop, Guided Readings, and Settings: **6 traditional presets** (`Full 78`, `Major Arcana 22`, `Minor Arcana 56`, `Pips 40`, `Major + Court 38`, `Court 16`), **3 thematic templates** (Love, Career & Wealth, Clarity), plus fine-grained suit toggles and individual card exclusions.

### 4. Dual-Track Readings (Offline Encyclopedia + Streaming AI)
- **Complete Offline Meanings**: Every single one of the 78 cards ships with rich upright & reversed keywords, affirmations, and 5-dimension interpretations (**General · Love · Career · Wealth · Action Advice**).
- **Server Proxy + Browser-Direct Streaming AI**: Supports both the Docker/Node `/api/reading` SSE proxy and pure **browser-direct streaming** (ideal for GitHub Pages static hosting or BYOK), complete with one-click CORS-friendly presets for OpenRouter, DeepSeek, Google Gemini (OpenAI API), SiliconFlow, and Groq plus an in-app connection test.

### 5. Arcana Gallery & Cross-Device History Sync
- **78-Card Arcana Gallery (`/gallery`)**: Instant search, arcana/suit filtering, dual-deck toggle, and iOS Safari-safe pre-generated WebP thumbnails with multi-stage fallbacks.
- **History & Optional Cloud Sync (`/history`)**: Automatically logs readings with personal journal notes and JSON backup/restore; works out of the box with browser storage and upgrades seamlessly to multi-device sync when Supabase is configured.

### 6. Full Trilingual UI (ZH / EN / JA)
- **Browser Auto-Detection & One-Tap Switcher**: Automatically detects your browser locale on first visit (**简体中文 / English / 日本語**) and lets you switch instantly via a compact switcher in the header, Virtual Tabletop bar, or Settings.
- **Complete 78-Card EN/JA/ZH Encyclopedias & Localized AI**: Every card ships with full upright & reversed 5-dimension meanings in English, Japanese, and Chinese, paired with localized spread/deck/cloth metadata and streaming AI readings in your selected language.

### 7. Custom Deck & Cloth Upload Studio (Local IndexedDB)
- **Bring Your Own Decks & Reading Cloths**: Open the built-in **Custom Deck & Cloth Studio** from Settings, the header Deck/Cloth quick sheets, Gallery, or Virtual Tabletop to import your own `.zip` or folder Tarot decks (canonical slugs `00-the-fool.*` or `00`–`77`, optional `card-back.*` and `manifest.json`, with automatic partial-deck fallback) or upload custom landscape tabletop cloth backgrounds with live dark/light tone and scrim controls.
- **Auto-Optimized & 100% Private**: Images are automatically transcoded in-browser via offscreen Canvas to crisp WebP + lightweight thumbnails and persisted strictly in local **IndexedDB** — never uploaded to any remote server. Includes a built-in trilingual **Upload Guide** tab and one-click `manifest.json` template download.

---

## 🃏 Dual Full 78-Card HD Decks

<div align="center">
  <img src="./docs/images/deck-showcase.webp" alt="Dual Full 78-Card HD Decks Showcase" width="100%" />
</div>

<br />

| Deck | Coverage | Visual Style |
| :--- | :---: | :--- |
| **Mucha Hamster Tarot** | **78/78 Original HD + Custom Back** | Original Art Nouveau lithograph collection blending Alphonse Mucha botanical arches with charming hamster protagonists and a bespoke celestial double-hamster card back. |
| **Rider–Waite–Smith (1909)** | **78/78 Restored HD** | High-resolution restored 1909 Pamela Colman Smith public-domain deck (22 Major + 56 Minor Arcana) paired with an ornate gilded astrolabe back. |

> Deck metadata is fully data-driven ([`src/data/decks.ts`](./src/data/decks.ts)): upload personal `.zip` / folder decks directly in the in-app **Custom Studio** (stored locally in IndexedDB), or follow [`CONTRIBUTING.md`](./CONTRIBUTING.md) to submit a new built-in deck via PR.

---

## 🎨 5 Reading Cloths & Texture Studio

<div align="center">
  <img src="./docs/images/themes-showcase.webp" alt="5 Reading Cloths & Themes Panorama" width="100%" />
</div>

<br />

- **5 Synchronized Themes**: **Celestial Velvet** (default), **Emerald Salon**, **Astral Nebula**, **Parchment Linen** (light daytime theme), and **Lunar Ink**.
- **Photorealistic Cloth Studio**: Freely combine **5 woven fabrics** (Plush Velvet, Woven Linen, Silk Brocade, Brushed Suede, Gilded Twill), **5 altar motifs** (Astrolabe, Lunar Phases, Mucha Botanical, Celtic Knot, Minimal), **4 lighting moods** (Candlelight, Moonlight, Temple Spotlight, Ambient), plus fold depth, vignette, gold trim, and ambient Canvas particle controls.
- **Offscreen-Baked GPU Performance**: All static cloth weaves, folds, and motifs bake once onto a single offscreen Canvas, while interactive sheen moves strictly via GPU `translate3d` transforms for smooth performance even with 10-card spreads on mobile.
- **Custom Cloth Uploads**: Upload any custom landscape tabletop image (`1920×1080` or `1920×1200` recommended) in the **Custom Studio**, pair it with dark/light UI tone, accent presets, and contrast scrim opacity, and keep it saved locally in IndexedDB.

---

## 🧭 Built-in Classic Spreads

| Spread | Cards | Level | Focus |
| :--- | :---: | :---: | :--- |
| **Single Oracle** | 1 | Beginner | Daily calibration, immediate clarity, single focused inquiry |
| **Time Flow** | 3 | Beginner | Past · Present · Future arc to trace momentum and causality |
| **Insight & Action** | 3 | Beginner | Situation · Action · Outcome for grounded practical decisions |
| **Five-Card Cross** | 5 | Intermediate | Core, root cause, hidden challenge, active support, and trajectory |
| **Mirror of Love** | 6 | Intermediate | Inner feelings vs. outer stance for both sides, core bond & future path |
| **Celtic Cross** | 10 | Deep | Classic 10-card panoramic spread (including 90° crossing card) |

---

## 🚀 Quick Start & Deployment

### Option 1: Local Development

Requires **Node.js 20+** and **pnpm**.

```bash
git clone https://github.com/YuSaZh/uranai.git
cd uranai

pnpm install
cp .env.example .env.local
pnpm dev
```

Visit `http://localhost:3000`.

### Option 2: Docker Compose (Recommended)

Ships with a multi-stage Alpine `Dockerfile` using Next.js `output: "standalone"` and built-in container health checks on `GET /api/health`:

```bash
git clone https://github.com/YuSaZh/uranai.git
cd uranai

cp .env.example .env
# Optional: configure AI_API_KEY or Supabase variables in .env
docker compose up -d --build
```

Exposed on port **`3232`** by default (customizable via `URANAI_PORT` in `.env`). Verify container health via `curl http://127.0.0.1:3232/api/health`.

### Option 3: GitHub Pages Static Deployment (Zero Backend)

Uranai ships with an automated GitHub Actions workflow ([`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)) for zero-server static hosting:

1. Fork this repository and set **Settings → Pages → Source** to **GitHub Actions**.
2. Every push to `main` (or manual workflow dispatch) runs `pnpm run build:pages`, bundles the subpath-safe static export into `out/`, and deploys it automatically (set repository variable `PAGES_CUSTOM_DOMAIN` if serving from a root custom domain).
3. **Browser-Direct Streaming AI**: All offline readings, 78-card trilingual encyclopedias, Virtual Tabletop, local history, and the IndexedDB Custom Studio run natively in the browser; streaming AI automatically uses **Browser-Direct Mode** via CORS-friendly OpenAI-compatible providers (OpenRouter, DeepSeek, Google Gemini, SiliconFlow, Groq) configured with your own key in `/settings`.

### Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `URANAI_PORT` | No | `3232` | Host port mapped by Docker Compose |
| `AI_API_BASE_URL` | No | `https://api.openai.com/v1` | OpenAI-compatible API endpoint (OpenAI, DeepSeek, OpenRouter, Gemini, etc.) |
| `AI_API_KEY` | No | — | Default server-side AI API key (users can also enter their own in Settings) |
| `AI_MODEL` | No | `gpt-4o-mini` | Default model identifier |
| `NEXT_PUBLIC_SUPABASE_URL` | No | — | Supabase project URL (omit for zero-setup local storage mode) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | — | Supabase anon public key |

### Optional Supabase Cloud Sync

1. Execute [`supabase/migrations/001_init.sql`](./supabase/migrations/001_init.sql) in your Supabase project's **SQL Editor**.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env`, then rebuild and restart.
3. Without Supabase configured, Uranai automatically runs in zero-friction local browser storage mode with JSON import/export.

---

## 📦 Tech Stack & Architecture

- **Framework**: Next.js 15 (App Router, Standalone) · React 19 · TypeScript 5
- **Styling & Motion**: Tailwind CSS v4 · Framer Motion · Lucide Icons · Offscreen Canvas 2D
- **Sensory & Mobile**: Procedural Web Audio API · Singleton DeviceOrientation Gyroscope Bus · PWA Manifest
- **Persistence**: LocalStorage + JSON Backup/Restore · Browser IndexedDB Custom Assets Studio · Optional Supabase Auth & PostgreSQL Sync
- **Deployment**: Multi-stage Alpine Docker Image · Docker Compose · `/api/health` Healthcheck · Automated GitHub Pages Static Export CI

```text
uranai/
├── .github/workflows/           # Automated GitHub Pages CI/CD workflow (deploy-pages.yml)
├── docs/images/                 # README banners, localized animated demos & live screenshots
├── public/
│   ├── decks/
│   │   ├── mucha-hamster/       # 78 HD Mucha Hamster artworks, custom back & WebP thumbs
│   │   └── rws/                 # 78 HD restored 1909 Rider-Waite-Smith cards & WebP thumbs
│   └── manifest.json            # PWA manifest & app icons
├── scripts/
│   ├── build-pages.mjs          # Static export builder (handles API routes & basePath cleanly)
│   └── generate-thumbs.mjs      # Proportional WebP thumbnail generator for built-in decks
├── src/
│   ├── app/                     # App Router pages (/ /reading /table /assist /gallery /history /settings & /api/*)
│   ├── components/
│   │   ├── assist/              # Physical deck picker, quick lookup modal, 2D spread map & reading panel
│   │   ├── custom/              # Custom Deck & Cloth Upload Studio modal + built-in Upload Guide
│   │   ├── reading/             # Shuffle/draw ritual & streaming AI interpretation panel
│   │   ├── settings/            # Cloth Texture Studio controls
│   │   ├── table/               # Virtual Tabletop canvas, reading drawer & floating card popup
│   │   └── tarot/               # 3D cards, 360° inspector, ClothStage & Deck Pool modal
│   ├── data/
│   │   ├── tarot-cards.ts       # Complete 78-card Chinese Tarot encyclopedia
│   │   ├── tarot-cards-en.ts    # Complete 78-card English Tarot encyclopedia
│   │   ├── tarot-cards-ja.ts    # Complete 78-card Japanese Tarot encyclopedia
│   │   └── ...                  # 6 spreads, 2 decks, 5 themes & locale metadata
│   └── lib/
│       ├── i18n/                # Trilingual i18n engine, browser locale detection & localization helpers
│       └── ...                  # Browser-direct AI, IndexedDB custom assets, ZIP reader, gyro & sound
├── supabase/migrations/         # Optional Supabase schema migration
├── CONTRIBUTING.md              # Contribution spec for human PR authors & AI coding agents
├── Dockerfile                   # Standalone Next.js production image
└── docker-compose.yml           # One-command container orchestration
```

---

## 🤝 Contributing

Contributions from both **human developers and AI coding agents** are warmly welcomed! Whether you want to submit a **new built-in 78-card Tarot deck**, a **reading cloth theme**, a **feature**, or a **bugfix**, please read:

- 📖 **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** — Covers the complete 78 canonical card slug table, exact resolution & mandatory WebP thumbnail specs, cloth theme registrations, local `.zip` custom upload format, and mandatory pre-PR build checks (`typecheck`, `build`, and `build:pages`).

---

## 📜 License & Artwork Attribution

- **Source Code ([GNU AGPL v3.0](./LICENSE))**: All application source code is licensed under the **GNU Affero General Public License v3.0**. Any modification, redistribution, or network-hosted deployment (including SaaS or public web hosting) must disclose the complete corresponding source code under AGPL-3.0.
- **Original Artwork ([CC BY-NC-SA 4.0](./public/decks/mucha-hamster/LICENSE))**: All 78 card illustrations and the custom double-hamster card back of **Mucha Hamster Tarot** are original visual assets licensed under **Attribution-NonCommercial-ShareAlike 4.0 International** — **commercial use is strictly prohibited**.
- **Public Domain Artwork**: **Rider–Waite–Smith (1909)** card illustrations are in the **Public Domain**.

<div align="center">
  <br />
  <sub>✦ May starlight and intuition illuminate every turning point · Crafted with ✨ for Tarot enthusiasts ✦</sub>
  <br />
  <sub>Thanks to the <a href="https://linux.do/">LINUX DO</a> community</sub>
</div>
