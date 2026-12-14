# Uranai — Project Agent Guidelines

## Overview
Uranai is a mobile-first, trilingual (ZH / EN / JA), PWA-ready 3D Tarot divination web app built with Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion, browser IndexedDB (for user-uploaded custom decks & cloths), and optional Supabase sync (with zero-setup local fallback).

## Read First
- **Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before adding built-in decks, cloth themes, i18n copy, or new features.** It is the canonical specification for asset dimensions, the 78 canonical card slugs, thumbnail generation, code registration checklists, and pre-PR verification commands.

## Key Engineering Rules
- **Dual-Target Production Builds (Docker + GitHub Pages)**:
  - Keep `output: "standalone"` as the default in `next.config.ts` and ensure `Dockerfile` + `docker-compose.yml` stay working whenever dependencies or assets change.
  - Keep GitHub Pages static export (`pnpm run build:pages` / `GITHUB_PAGES=1` / `NEXT_PUBLIC_STATIC_EXPORT=1` via `scripts/build-pages.mjs`) passing cleanly with zero broken links or assets.
  - Wrap **every** `/public` asset path (`/decks/...`, `/icons/...`, `/manifest.json`) with `withBasePath(...)` from `src/lib/base-path.ts` so subpath deployments (e.g. `/uranai/...`) work without 404s.
  - Never introduce mandatory server-only dependencies for core reading, gallery, tabletop, custom assets, or AI flows; streaming AI must continue supporting browser-direct mode (`src/lib/ai-reading.ts`) alongside `/api/reading`.
- **Health Endpoint**: Maintain `GET /api/health` returning `200 OK` JSON for Docker container healthchecks.
- **Trilingual UI (ZH / EN / JA)**: Wrap all user-facing strings with `tr(locale, zh, en, ja)` (`src/lib/i18n`) and maintain complete ZH / EN / JA metadata entries in `src/data/locales-meta.ts` (and trilingual AI prompts in `src/lib/ai-reading.ts`).
- **Mobile-First UI & iOS Safari Safety**: Optimize all touch interactions (shuffling, arc card fan, 3D card flip, tilt specular sheen, bottom navigation bar with safe-area insets) for mobile viewports first, scaling gracefully to desktop. Keep proportional WebP thumbnails (`scripts/generate-thumbs.mjs`) mandatory for all built-in decks and avoid per-card `backdrop-blur` in dense grids (`/gallery`, `/table`).
- **Data-Driven Built-In Decks/Themes & Client-Side IndexedDB Custom Studio**: Keep built-in registries (`BuiltInDeckId`, `BuiltInThemeId` in `src/types/tarot.ts`, `src/data/decks.ts`, `src/data/themes.ts`) cleanly decoupled from user-uploaded custom assets (`custom-deck-*`, `custom-cloth-*`), which are transcoded client-side and persisted locally in browser IndexedDB (`src/lib/custom-assets.ts`).
- **Pre-PR Verification**: Before finishing non-trivial changes, run `pnpm run typecheck`, `pnpm run build`, and `NEXT_PUBLIC_BASE_PATH=/uranai pnpm run build:pages` (and confirm `src/app/api` remains cleanly intact afterward).
- **Local Deployment Preferences & Public Repo Hygiene**: Check for a gitignored local `GEMINI.md` or local deploy script in the workspace root and follow any local sync rules after updates. Never commit `.env`, API keys, `GEMINI.md`, local deploy scripts, or internal server addresses to this public repository.
