# Contributing to Uranai

Welcome! **Uranai (星穹塔罗)** is a mobile-first, trilingual (ZH / EN / JA), dual-deployable 3D Tarot divination web app. This guide is written for **both human contributors and AI coding agents** so every PR — whether a new built-in Tarot deck, a tabletop cloth theme, a bugfix, or a feature — meets the exact technical and visual invariants of the repository.

> Looking to use your **own personal deck or tabletop cloth locally** without opening a PR? Skip straight to [Section 4: User-Side Local Custom Upload Format](#4-user-side-local-custom-upload-format-no-pr-needed) and use the in-app **Custom Deck & Cloth Studio**.

---

## Quick Rules for Coding Agents & PR Authors

Read this checklist before editing any files:

- [ ] **Preserve Dual-Target Builds**: Keep Docker standalone (`output: "standalone"` + `GET /api/health`) **and** GitHub Pages static export (`pnpm run build:pages` / `GITHUB_PAGES=1`) both working with zero errors.
- [ ] **Always Wrap `/public` Paths with `withBasePath()`**: Import `withBasePath` from `@/lib/base-path` for every `/decks/...`, `/icons/...`, or `/manifest.json` path so subpath deployments (e.g. `/uranai/...`) never 404.
- [ ] **Zero Server-Only Lock-In for Core Features**: Divination, 78-card lookup, local history, Custom Studio (IndexedDB), and browser-direct streaming AI (`src/lib/ai-reading.ts`) MUST work in static export mode (`IS_STATIC_EXPORT === true`).
- [ ] **Full Trilingual Coverage (ZH / EN / JA)**: Wrap every user-facing UI string with `tr(locale, zh, en, ja)` from `@/lib/i18n`, and register ZH/EN/JA metadata in `src/data/locales-meta.ts`. Never ship untranslated strings.
- [ ] **Mobile-First & iOS Safari GPU Safety**: Every built-in deck MUST include proportional WebP thumbnails (`thumbs/*.webp`) generated via `scripts/generate-thumbs.mjs`. Never put `backdrop-blur` on individual cards inside dense grids (`/gallery`, `/table`).
- [ ] **Keep Built-In vs. Custom Registries Clean**: Add built-in IDs to `BuiltInDeckId` / `BuiltInThemeId` without breaking client-side `custom-deck-*` / `custom-cloth-*` IDs.
- [ ] **Strict Public Repo Hygiene**: Never commit `.env`, `.env.local`, API keys, internal server IPs/hostnames, `GEMINI.md`, or local deploy scripts (`scripts/deploy-*.sh`).
- [ ] **Pass All 3 Build Checks Before Opening a PR**: `pnpm run typecheck`, `pnpm run build`, and `NEXT_PUBLIC_BASE_PATH=/uranai pnpm run build:pages`.

---

## 1. Project Architecture & Non-Negotiable Invariants

### 1.1 Dual-Target Build System (Docker Standalone + GitHub Pages)

Uranai builds cleanly for two first-class deployment targets from the same codebase:

| Target | Command | `next.config.ts` Mode | API Routes (`/api/*`) | Asset Path Handling |
| :--- | :--- | :--- | :--- | :--- |
| **Docker / Node Production (Default)** | `pnpm run build` | `output: "standalone"` | Active (`GET /api/health`, `POST /api/reading`) | Root `/` (`BASE_PATH = ""`) |
| **GitHub Pages Static Export** | `pnpm run build:pages` | `output: "export"`, `trailingSlash: true` | Temporarily moved out during build & restored cleanly by `scripts/build-pages.mjs` | Prefixed via `NEXT_PUBLIC_BASE_PATH` (e.g. `/uranai`) |

**Rules you must uphold:**

1. **Docker production invariants**:
   - Keep `output: "standalone"` as the default when `GITHUB_PAGES !== "1"`.
   - Keep `GET /api/health` (`src/app/api/health/route.ts`) returning HTTP `200 OK` JSON for container healthchecks.
   - Ensure `Dockerfile` and `docker-compose.yml` stay compatible whenever dependencies or static assets change.
2. **GitHub Pages static export invariants**:
   - `pnpm run build:pages` runs `scripts/build-pages.mjs` with `GITHUB_PAGES=1` and `NEXT_PUBLIC_STATIC_EXPORT=1`, writes `out/.nojekyll`, rewrites `out/manifest.json` with `BASE_PATH`, and always restores `src/app/api` afterward.
   - **Never** hardcode raw `"/decks/..."` or `"/icons/..."` URLs in rendered `<img>` / CSS / metadata paths. Always pass them through `withBasePath(path)` from `src/lib/base-path.ts` (external `http(s)://`, `blob:`, and `data:` URLs pass through unchanged).
   - **Never** make core UI pages (`/`, `/reading`, `/table`, `/assist`, `/gallery`, `/history`, `/settings`) depend on server-only runtime APIs.
   - AI streaming MUST continue supporting browser-direct SSE streaming (`src/lib/ai-reading.ts`) when `IS_STATIC_EXPORT` is true or when the user selects custom BYOK mode.

### 1.2 Mobile-First Touch Ergonomics & iOS Safari GPU Safety

- Design and test for narrow mobile screens (`375px–430px`) first, scaling cleanly to iPad and desktop. Respect safe-area insets (`pt-safe`, `pb-safe`, `env(safe-area-inset-*)`).
- **Thumbnails are mandatory for every built-in deck**: Full-resolution card images decode to large RGBA textures in WebKit. `/gallery` (78 cards) and `/table` (78-card wash & silk ribbon) load `thumbs/*.webp` so iOS Safari stays well under GPU memory limits.
- **No per-card `backdrop-blur` in dense grids**: Avoid `backdrop-filter` / `uranai-glass` on repeated card items or 78-card tabletop elements. Use `.uranai-pill-solid` for high-frequency controls and keep glass blur restricted to top-level navigation bars, sheets, and modals.
- **Zero React re-renders on high-frequency motion**: Interactive tilt sheen and gyro motion must remain driven by CSS custom properties or GPU `translate3d` transforms, never `setState` per animation frame.

### 1.3 Full Trilingual UI (ZH / EN / JA)

All user-facing copy MUST be localized in **Simplified Chinese (`zh`)**, **English (`en`)**, and **Japanese (`ja`)**:

- Inline component copy: use `tr(locale, zh, en, ja)` imported from `@/lib/i18n`.
- Structured domain metadata (decks, themes, spreads, categories, cloth studio options, deck pool presets): define Chinese defaults in `src/data/*.ts` and add matching `en` and `ja` translations in `src/data/locales-meta.ts`.
- Card encyclopedia updates: keep `src/data/tarot-cards.ts` (ZH), `src/data/tarot-cards-en.ts` (EN), and `src/data/tarot-cards-ja.ts` (JA) aligned by card `id` and `slug`.
- AI prompt updates: update `buildTarotReadingMessages()` in `src/lib/ai-reading.ts` so both `/api/reading` and browser-direct streaming remain trilingual.

### 1.4 Public Repository Hygiene

This is a **public repository**. Never commit:
- `.env`, `.env.local`, `.env.*.local`, API keys, or Supabase service-role credentials.
- Internal server hostnames, IP addresses, private reverse-proxy configs, or local paths.
- Local-only files (`GEMINI.md`, `scripts/deploy-*.sh`, temporary scratch outputs, `.next/`, `out/`).

---

## 2. Submitting a New Tarot Deck via PR (Exact Asset & Code Spec)

Adding a new built-in Tarot deck is data-driven and requires both properly formatted image assets and TypeScript registrations.

### 2.1 Directory Layout

Choose a lowercase `kebab-case` deck ID (for example: `art-deco-cat`), and place all deck assets under `public/decks/<deck-id>/`:

```text
public/decks/<deck-id>/
├── 00-the-fool.webp
├── 01-the-magician.webp
├── ...
├── 77-king-of-pentacles.webp
├── card-back.webp                # Recommended custom card back
├── manifest.json                 # Deck coverage & custom back manifest
└── thumbs/                       # MANDATORY proportional WebP thumbnails
    ├── 00-the-fool.webp
    ├── ...
    ├── 77-king-of-pentacles.webp
    └── card-back.webp
```

#### `manifest.json` Format

Place `public/decks/<deck-id>/manifest.json` alongside your card images:

```json
{
  "deckId": "art-deco-cat",
  "hasCustomBack": true,
  "samplePhase": false,
  "totalTarget": 78,
  "availableSlugs": [
    "00-the-fool",
    "01-the-magician",
    "...",
    "77-king-of-pentacles"
  ]
}
```

- `availableSlugs`: sorted array of canonical slugs present in the deck directory (all 78 slugs for a full deck; partial sets are also technically supported if documented).
- `hasCustomBack`: `true` if `card-back.webp` (and `thumbs/card-back.webp`) is included, otherwise `false` (falls back to Uranai's procedural gilded card back).

### 2.2 Resolution, Aspect Ratio & Size Specifications

Existing built-in decks establish the exact quality and geometry targets:

| Asset Type | Recommended Resolution | Aspect Ratio (`W / H`) | Format & Quality | File Size Budget |
| :--- | :--- | :--- | :--- | :--- |
| **Full Card — Classic Ratio** (matches `rws`) | **`700×1200`** | `7:12` (`0.583`) | **WebP**, `q=82–88` | Ideally **`80–350 KB`**, **`< 500 KB` max** |
| **Full Card — Art Nouveau Ratio** (matches `mucha-hamster`) | **`848×1264`** | `~2:3` (`0.671`) | **WebP**, `q=82–88` | Ideally **`80–350 KB`**, **`< 500 KB` max** |
| **Acceptable Custom Portrait Ratio** | Portrait (`~700–900px` wide) | **`0.55` to `0.70`** | **WebP**, `q=82–88` | Ideally **`80–350 KB`**, **`< 500 KB` max** |
| **Card Face Thumbnails (`thumbs/*.webp`)** *(Mandatory)* | **`350–360px` wide** (e.g. `350×600` or `360×536`) | **Exact same ratio as full card** (zero crop) | **WebP**, `q=80–82` | **`< 40 KB` target** (keep lean for mobile WebKit) |
| **Card Back Thumbnail (`thumbs/card-back.webp`)** *(Mandatory if custom back exists)* | **`~240px` wide** (e.g. `240×358`) | **Exact same ratio as full card** (zero crop) | **WebP**, `q=80–82` | **`< 30 KB` target** |

**Strict visual consistency rules:**
- Every single card face (`00`–`77`) and `card-back.webp` inside the **same deck** MUST share identical pixel dimensions and aspect ratio — zero mismatched crops, rotation errors, or landscape cards.
- Do **not** commit uncompressed PNG/JPEG/PSD source files into `public/decks/`. Commit only optimized `.webp` files and their generated `thumbs/*.webp`.

### 2.3 Complete 78 Canonical Card Slugs Reference

Every filename MUST match the exact canonical slug from [`src/data/tarot-cards.ts`](./src/data/tarot-cards.ts) with the `.webp` extension (`<slug>.webp`):

#### Major Arcana (`00`–`21`, 22 cards)

| # | Canonical Slug | English | 简体中文 | # | Canonical Slug | English | 简体中文 |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- | :--- |
| `00` | `00-the-fool` | The Fool | 愚者 | `11` | `11-justice` | Justice | 正义 |
| `01` | `01-the-magician` | The Magician | 魔术师 | `12` | `12-the-hanged-man` | The Hanged Man | 倒吊人 |
| `02` | `02-the-high-priestess` | The High Priestess | 女祭司 | `13` | `13-death` | Death | 死神 |
| `03` | `03-the-empress` | The Empress | 皇后 | `14` | `14-temperance` | Temperance | 节制 |
| `04` | `04-the-emperor` | The Emperor | 皇帝 | `15` | `15-the-devil` | The Devil | 恶魔 |
| `05` | `05-the-hierophant` | The Hierophant | 教皇 | `16` | `16-the-tower` | The Tower | 高塔 |
| `06` | `06-the-lovers` | The Lovers | 恋人 | `17` | `17-the-star` | The Star | 星星 |
| `07` | `07-the-chariot` | The Chariot | 战车 | `18` | `18-the-moon` | The Moon | 月亮 |
| `08` | `08-strength` | Strength | 力量 | `19` | `19-the-sun` | The Sun | 太阳 |
| `09` | `09-the-hermit` | The Hermit | 隐者 | `20` | `20-judgement` | Judgement | 审判 |
| `10` | `10-wheel-of-fortune` | Wheel of Fortune | 命运之轮 | `21` | `21-the-world` | The World | 世界 |

#### Minor Arcana — Wands (`22`–`35`, 14 cards)

| # | Canonical Slug | English | 简体中文 | # | Canonical Slug | English | 简体中文 |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- | :--- |
| `22` | `22-ace-of-wands` | Ace of Wands | 权杖王牌 | `29` | `29-eight-of-wands` | Eight of Wands | 权杖八 |
| `23` | `23-two-of-wands` | Two of Wands | 权杖二 | `30` | `30-nine-of-wands` | Nine of Wands | 权杖九 |
| `24` | `24-three-of-wands` | Three of Wands | 权杖三 | `31` | `31-ten-of-wands` | Ten of Wands | 权杖十 |
| `25` | `25-four-of-wands` | Four of Wands | 权杖四 | `32` | `32-page-of-wands` | Page of Wands | 权杖侍从 |
| `26` | `26-five-of-wands` | Five of Wands | 权杖五 | `33` | `33-knight-of-wands` | Knight of Wands | 权杖骑士 |
| `27` | `27-six-of-wands` | Six of Wands | 权杖六 | `34` | `34-queen-of-wands` | Queen of Wands | 权杖王后 |
| `28` | `28-seven-of-wands` | Seven of Wands | 权杖七 | `35` | `35-king-of-wands` | King of Wands | 权杖国王 |

#### Minor Arcana — Cups (`36`–`49`, 14 cards)

| # | Canonical Slug | English | 简体中文 | # | Canonical Slug | English | 简体中文 |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- | :--- |
| `36` | `36-ace-of-cups` | Ace of Cups | 圣杯王牌 | `43` | `43-eight-of-cups` | Eight of Cups | 圣杯八 |
| `37` | `37-two-of-cups` | Two of Cups | 圣杯二 | `44` | `44-nine-of-cups` | Nine of Cups | 圣杯九 |
| `38` | `38-three-of-cups` | Three of Cups | 圣杯三 | `45` | `45-ten-of-cups` | Ten of Cups | 圣杯十 |
| `39` | `39-four-of-cups` | Four of Cups | 圣杯四 | `46` | `46-page-of-cups` | Page of Cups | 圣杯侍从 |
| `40` | `40-five-of-cups` | Five of Cups | 圣杯五 | `47` | `47-knight-of-cups` | Knight of Cups | 圣杯骑士 |
| `41` | `41-six-of-cups` | Six of Cups | 圣杯六 | `48` | `48-queen-of-cups` | Queen of Cups | 圣杯王后 |
| `42` | `42-seven-of-cups` | Seven of Cups | 圣杯七 | `49` | `49-king-of-cups` | King of Cups | 圣杯国王 |

#### Minor Arcana — Swords (`50`–`63`, 14 cards)

| # | Canonical Slug | English | 简体中文 | # | Canonical Slug | English | 简体中文 |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- | :--- |
| `50` | `50-ace-of-swords` | Ace of Swords | 宝剑王牌 | `57` | `57-eight-of-swords` | Eight of Swords | 宝剑八 |
| `51` | `51-two-of-swords` | Two of Swords | 宝剑二 | `58` | `58-nine-of-swords` | Nine of Swords | 宝剑九 |
| `52` | `52-three-of-swords` | Three of Swords | 宝剑三 | `59` | `59-ten-of-swords` | Ten of Swords | 宝剑十 |
| `53` | `53-four-of-swords` | Four of Swords | 宝剑四 | `60` | `60-page-of-swords` | Page of Swords | 宝剑侍从 |
| `54` | `54-five-of-swords` | Five of Swords | 宝剑五 | `61` | `61-knight-of-swords` | Knight of Swords | 宝剑骑士 |
| `55` | `55-six-of-swords` | Six of Swords | 宝剑六 | `62` | `62-queen-of-swords` | Queen of Swords | 宝剑王后 |
| `56` | `56-seven-of-swords` | Seven of Swords | 宝剑七 | `63` | `63-king-of-swords` | King of Swords | 宝剑国王 |

#### Minor Arcana — Pentacles (`64`–`77`, 14 cards)

| # | Canonical Slug | English | 简体中文 | # | Canonical Slug | English | 简体中文 |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- | :--- |
| `64` | `64-ace-of-pentacles` | Ace of Pentacles | 星币王牌 | `71` | `71-eight-of-pentacles` | Eight of Pentacles | 星币八 |
| `65` | `65-two-of-pentacles` | Two of Pentacles | 星币二 | `72` | `72-nine-of-pentacles` | Nine of Pentacles | 星币九 |
| `66` | `66-three-of-pentacles` | Three of Pentacles | 星币三 | `73` | `73-ten-of-pentacles` | Ten of Pentacles | 星币十 |
| `67` | `67-four-of-pentacles` | Four of Pentacles | 星币四 | `74` | `74-page-of-pentacles` | Page of Pentacles | 星币侍从 |
| `68` | `68-five-of-pentacles` | Five of Pentacles | 星币五 | `75` | `75-knight-of-pentacles` | Knight of Pentacles | 星币骑士 |
| `69` | `69-six-of-pentacles` | Six of Pentacles | 星币六 | `76` | `76-queen-of-pentacles` | Queen of Pentacles | 星币王后 |
| `70` | `70-seven-of-pentacles` | Seven of Pentacles | 星币七 | `77` | `77-king-of-pentacles` | King of Pentacles | 星币国王 |

### 2.4 Required Code Registrations Checklist

Follow every step below when adding a new built-in deck:

1. **`src/types/tarot.ts`**
   - Add your deck ID to `BuiltInDeckId`:
     ```ts
     export type BuiltInDeckId = "rider-waite" | "mucha-hamster" | "art-deco-cat";
     ```
   - Keep `CustomDeckId = \`custom-deck-${string}\`` and `DeckId = BuiltInDeckId | CustomDeckId` unchanged.

2. **`src/data/decks.ts`**
   - Import `../../public/decks/<deck-id>/manifest.json` if needed for coverage/custom-back checks.
   - Add a `DeckDefinition` entry to `DECKS`:
     - Exact `aspectClass` matching your image dimensions (`"aspect-[7/12]"` for `700×1200`, `"aspect-[848/1264]"` for `848×1264`, or `"aspect-[W/H]"` for another valid ratio in `0.55–0.70`).
     - `frameStyle`: `"classic-gold"` or `"art-nouveau"`.
     - `basePath` and optional `backImage` wrapped with `withBasePath(...)` (or resolved via `withBasePath` in the helper functions).
   - Register your deck in **all four** path helpers — wrapping every `/decks/...` return path with `withBasePath(...)`:
     - `getCardImagePath(deckId, slug)`
     - `getCardThumbPath(deckId, cardSlug)`
     - `getDeckBackImagePath(deckId)`
     - `getDeckBackThumbPath(deckId)`

3. **`src/data/locales-meta.ts`**
   - Add `en` and `ja` translations (`name`, `subtitle`, `description`, `badge`) under `DECK_TRANSLATIONS` (`Record<NonZhLocale, Record<BuiltInDeckId, DeckMetaLocale>>`). TypeScript will flag any missing built-in deck key during `pnpm run typecheck`.

4. **`scripts/generate-thumbs.mjs`**
   - Add a config entry to `DECK_CONFIGS` matching your exact proportional thumbnail dimensions (`350–360px` wide for card faces, `~240px` wide for `card-back.webp`, `quality: 80–82`, `effort: 5`, zero crop).
   - Run the generator and commit the generated `thumbs/*.webp` files:
     ```bash
     node scripts/generate-thumbs.mjs
     # Pass --force if you replace existing source images with the same dimensions
     node scripts/generate-thumbs.mjs --force
     ```
   - Verify the script output confirms `0` errors, exact expected pixel dimensions, and lean average file size.

5. **Header / Tabletop Label Check (Optional)**
   - Check `src/components/layout/AppShell.tsx` (`shortDeckLabel`) and `src/components/table/VirtualTableCanvas.tsx` to ensure your new deck's compact pill label and card aspect ratio display cleanly on mobile headers and tabletop spreads.

6. **Artwork Rights, License & Attribution (Required)**
   - In your PR description, explicitly confirm that the artwork is **your original creation**, **Public Domain**, or released under a **compatible open license** (e.g., CC0 / CC-BY). Commercial copyrighted Tarot decks without verifiable permission cannot be merged.
   - Add attribution and license notes under the Asset Credits section in all three READMEs: [`README.md`](./README.md), [`README.en.md`](./README.en.md), and [`README.ja.md`](./README.ja.md).

---

## 3. Submitting a New Cloth Theme / Tabletop Preset via PR

Built-in cloth themes coordinate the entire app palette (glass panels, typography, foil borders, card edges, Canvas cloth texture, and ambient particles).

### Required Code Registrations Checklist

1. **`src/types/tarot.ts`**
   - Add your `kebab-case` theme ID to `BuiltInThemeId`:
     ```ts
     export type BuiltInThemeId =
       | "celestial-velvet"
       | "emerald-salon"
       | "astral-nebula"
       | "parchment-linen"
       | "lunar-ink"
       | "crimson-velvet";
     ```
   - Keep `CustomThemeId = \`custom-cloth-${string}\`` and `ThemeId = BuiltInThemeId | CustomThemeId` unchanged.

2. **`src/data/themes.ts`**
   - Add a complete `ThemePreset` object to `THEMES`:
     - **`cssVars`** — MUST define all 14 core variables used across `globals.css` and components:
       - `--bg-base`, `--bg-surface`, `--bg-elevated`, `--bg-glass`
       - `--text-primary`, `--text-secondary`, `--text-muted`
       - `--accent`, `--accent-strong`, `--accent-soft`
       - `--border-subtle`, `--border-accent`
       - `--cloth-gradient`, `--cloth-glow`
       - *(Optional)* `--accent-contrast` if your accent button needs a custom foreground color for contrast.
     - **`isLight`**: Set `true` for light/daytime themes (enables `html[data-light="true"]` color scheme and light-mode glass elevation shadows) or `false` for dark themes. Verify **WCAG AA contrast (`>= 4.5:1`)** for body text over `--bg-base`, `--bg-surface`, and `--bg-glass`.
     - **`swatches`**: 4-tuple `[base, midtone, accent, highlight]` used in theme switcher medallions and default Canvas gradients.
     - **Particles & Card Foil**: `particleColor`, `particleSecondary`, `particleStyle` (`"stardust" | "firefly" | "aurora" | "linen-motes" | "ink-mist"`), `cardEdgeColor`, and `foilGradient`.

3. **`src/data/locales-meta.ts`**
   - Add complete `en` and `ja` translations (`name`, `clothName`, `tagline`) under `THEME_TRANSLATIONS` (`Record<NonZhLocale, Record<BuiltInThemeId, ThemeMetaLocale>>`).

4. **`src/components/layout/AppShell.tsx`**
   - Add concise trilingual pill labels (`zh`, `en`, `ja`) to `SHORT_CLOTH_LABELS` (`Record<BuiltInThemeId, Record<Locale, string>>`) so the compact top-bar cloth button fits mobile screens without truncation.

5. **`src/components/tarot/ClothStage.tsx` (Optional)**
   - `drawBaseClothGradient()` automatically derives a radial cloth backdrop from `cssVars["--bg-base"]` and `swatches`, or you can add a dedicated `case "<theme-id>":` for bespoke multi-layer gradients.

---

## 4. User-Side Local Custom Upload Format (No PR Needed)

End users who want to read with personal, private, or custom-illustrated decks and tabletop cloths can upload them directly in the browser via the in-app **Custom Deck & Cloth Studio** (accessible from **Settings**, the header **Deck / Cloth** quick sheets, **Gallery**, and **Virtual Tabletop**).

- **100% Local & Private**: Uploaded images are auto-transcoded in the browser via offscreen Canvas and stored in browser **IndexedDB** (`uranai_custom_assets_v1`) — never uploaded to any external server and never constrained by `localStorage` size limits.

### 4.1 Custom Deck Package Spec (`.zip`, Folder, or Multi-Image Selection)

- **Upload methods**: Drag-and-drop or select a single `.zip` archive (supports STORE method 0 and DEFLATE method 8; safety limits: max `200` entries, max `120 MB` uncompressed; `__MACOSX/` folders are ignored automatically) **or** select a folder / multiple image files directly.
- **Supported input formats**: `.webp`, `.png`, `.jpg` / `.jpeg` (recommended `< 2 MB` per raw image). The browser automatically transcodes card faces to crisp WebP (max `900×1575`, `q=0.86`) and generates `360px`-wide WebP thumbnails (`q=0.80`).
- **Recommended resolution & ratio**: Portrait `700×1200` (`7:12`) or `848×1264` (`~2:3`), consistent aspect ratio within `0.55–0.70`. The Studio automatically detects the aspect ratio from the first matched card.
- **Recognized filenames** (root or inside any subfolder):
  - **Canonical slugs**: `00-the-fool.webp` … `77-king-of-pentacles.png` (see [Section 2.3](#23-complete-78-canonical-card-slugs-reference)).
  - **Numeric shorthand**: `00.png` (or `0.webp`) … `77.jpg` (maps index `0`–`77` directly to the 78 canonical cards).
  - **Optional card back**: `card-back.webp`, `card-back.png`, `card-back.jpg`, or `back.*` (automatically applied across 3D flips, 78-card wash, silk ribbon, gallery, and 360° inspector).
- **Partial deck fallback**: Uploading a partial deck (e.g., Major Arcana `00`–`21` only) is fully supported. Any unuploaded card automatically falls back to your chosen `fallbackDeckId` (`"rider-waite"` or `"mucha-hamster"`) so spreads never display broken images.
- **Optional `manifest.json`** (also downloadable directly inside the Custom Studio modal):

```json
{
  "name": "Midnight Botanical Tarot",
  "nameZh": "午夜植物塔罗",
  "nameEn": "Midnight Botanical Tarot",
  "nameJa": "ミッドナイト・ボタニカルタロット",
  "subtitle": "Personal watercolor collection",
  "description": "Custom hand-painted tarot deck stored locally in browser.",
  "frameStyle": "classic-gold",
  "fallbackDeckId": "rider-waite"
}
```

### 4.2 Custom Tabletop Cloth Spec

- **Supported input formats**: `.webp`, `.png`, `.jpg` / `.jpeg` (`< 8 MB` raw image; auto-normalized in-browser to WebP up to `1920×1200`, `q=0.86`).
- **Recommended resolution**: Landscape **`1920×1080`** (`16:9`) or **`1920×1200`** (`16:10`).
- **Styling options**: Choose a Dark or Light tone, Accent Color preset (`gold`, `emerald`, `amethyst`, `rose`, `silver`), and contrast scrim opacity (`15%–75%`, default `40%`) with a live card-readability preview before saving. Subtle, low-noise textures work best behind cards.

---

## 5. Submitting Features / Bugfixes & Pre-PR Verification Checklist

### Local Development Setup

Requires **Node.js 20+** and **pnpm**:

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

### Mandatory Pre-PR Build Verification

Every PR (human or AI-generated) MUST pass **all three** commands cleanly before submission:

```bash
# 1. TypeScript strict check
pnpm run typecheck

# 2. Docker / Node standalone production build
pnpm run build

# 3. GitHub Pages static export build (with subpath prefix)
NEXT_PUBLIC_BASE_PATH=/uranai pnpm run build:pages
```

After running `build:pages`, confirm:
- `out/.nojekyll` and `out/index.html` were generated cleanly.
- `src/app/api/health/route.ts` and `src/app/api/reading/route.ts` are still intact in your working tree (`git status` should not show them deleted).

### Pre-PR Functional & Visual QA Checklist

- [ ] **All 3 Locales Verified**: Tested your change in **简体中文 (ZH)**, **English (EN)**, and **日本語 (JA)** — no raw keys, clipped buttons, or overflowing pills.
- [ ] **Mobile & Desktop Viewports**: Verified mobile layout (`~390×844` with bottom nav + safe-area insets) and desktop/tablet layout (`1280×800`).
- [ ] **Dark & Light Themes**: Checked contrast and glass legibility on both a dark cloth (e.g. `celestial-velvet`) and the light cloth (`parchment-linen`).
- [ ] **Clean Runtime**: Zero console errors, zero React hydration warnings, and zero `404` asset requests (both at `/` and under `/uranai/` static export).
- [ ] **Clean `git status`**: No secrets, `.env*`, `out/`, `.next/`, `GEMINI.md`, or local deploy scripts staged for commit.
