# 爱家小助手 home-pantry (Home Pantry Helper) · Project rules (English copy)

> English translation of the maintainer's Chinese `CLAUDE.md`. That Chinese file is the maintainer's local source of truth and is git-ignored (not in this repo); if the two differ, the Chinese one wins. Claude Code auto-loads only a file named `CLAUDE.md`, so to use these rules with Claude, copy or rename this file to `CLAUDE.md` locally (or import it from your own `CLAUDE.md`).

This English copy is committed to the repo. Broader cross-app rules live one level up in `homeworks/CLAUDE.md` / `CLAUDE.en.md` (local files of the maintainer; the `homeworks/` folder is not a git repository).

## Version number and release notes
- Version format `YYYY-MM-DD.N`: **N is the Nth release of that day and restarts at 1 each new day**; a second release on the same day is +1.
- Never edit the version by hand: run `node scripts/bump-version.mjs`. It computes the next version and replaces the old one in `js/core/version.js`, `index.html` and `sw.js` together.
- **Commit subject starts with the version**: every release commit (one that bumps the version) is titled `v2026-12-03.30 one line on what changed`; when one version is split into several commits, write `v2026-12-03.30 #1 …`, `v2026-12-03.30 #2 …` (#n = the nth commit of that version). The version in the subject must match what `bump-version` produced. Commits that do not bump the version (docs, CLAUDE.md only) use a `docs: …` / `chore: …` prefix instead, with no version.
- Every version bump needs a release-note entry with the **same version number** at the top of the current month file `js/releases/YYYY-MM.js` (for a new month, create the file and add a line at the start of `MONTHS` in `js/releases/index.js`) (a title + 1–4 bullets, in Chinese and English, written for family members, no technical terms; k = new feature / better = improvement / fix = bug fix).
- `npm run check:dist` checks both that `dist/` is up to date and the version rules (same-day numbers are consecutive, a new day starts at 1, the top release note = the current version). It must pass before every push.

## Before every push
1. `node scripts/bump-version.mjs` → write the release note → `npm run build` → `npm run check:dist` → `node --test tests/*.test.mjs`, and run `node --check` on every JS file you changed.
2. If you changed or added a page: look at it at about 390px (mobile) and about 1280px (laptop) — consistent spacing, sizes and alignment; nothing overflowing or overlapping; tap targets ≥ 44px; for forms, measure the whole form (controls the same height, none wider than its column).
   **Every release (push / deploy) must be verified by loading the local build into the user's already-signed-in tab via a local CORS server, and only pushed once it passes.** After `npm run build`, in `home-pantry/` run `python ~/.claude/cors-server.py 8766` (check the port is free first) → in the user's signed-in browser open `https://dev-hyang.github.io/home-pantry/` → add `<base href="http://localhost:8766/">` to the local `index.html` and `document.open/write` it into the current page (the login session lives on the github.io origin, so no login is needed on localhost) → set `location.hash` to the page under review. For 390px, write the page into an iframe the same way. **This talks to the live production database: look and measure only — do not save, delete or create anything.** When done, stop the server and close the tab. Do not skip verification for convenience, and never log in on the user's behalf on localhost.
3. From the `homeworks` root run `node check-shared.mjs` (every copy of a shared file must match; this script sits in the local root folder, not in the repo).
4. Commit and push source, `dist/` and `index.html` together; confirm the remote has no new commits first, and never commit another session's half-finished work.

## Other conventions
- Stay modular: keep each file under 300 lines, splitting into separate components / hooks / utilities when it grows; keep functions to 30–50 lines.
- Database: put migration SQL in `supabase/migrations/` (use this folder's own numbering); the consolidated script is `supabase/schema.sql`. This app uses **its own database**, configured in `config.js`. The migrations folder is git-ignored (local machine only). **The user runs the SQL in Supabase themselves** — never run it on the live database yourself. A new table must also be wired into backup / restore (`TABLES` in `js/core/backup.js`).
- Background refreshes (sync, timers) must not wipe form input the user has not saved yet.
- The page loads the bundled `dist/`; if you forget `npm run build`, production keeps running the old code.
