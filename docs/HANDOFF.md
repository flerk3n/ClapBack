# Handoff

Session of 2026-12-27.

## Done

- Landing page in `frontend/apps/web`, with the real app running inside a phone
- In-browser API for web builds, so the app needs no server to be tried
- Tolerant phrase matching and live review tally in the backend, with the first tests
- New reviewer page, new product art, copy and bug fixes across the app
- A second pass as a first-time visitor: niche filter, contrast, app icon, refresh, desktop view, clean-clone typecheck, example settings that work without keys
- README rewritten, setup detail moved to `docs/SETUP.md`, checks run on GitHub on every push
- Project docs: AGENTS, PLAN, DECISIONS, this file, PRODUCT

## Half-finished

Nothing is mid-change. The site is live at https://getclapback.pages.dev. Deploying is manual, see SETUP. Small older edits to the mobile `eslint.config.js`, `package.json` and `package-lock.json` were left uncommitted.

## Next

1. Run the app on a real phone. Swiping, the welcome screen and the card height all changed.
2. Start on Postgres and accounts, see PLAN.

## Known issues

- The checks read the transcript only. "Show a T-shirt" passes if it is said, not seen.
- Topic checks in the browser version are scripted. Phrase checks are real.
- Review rounds in the browser version stay on one device. A QR code scanned on another phone starts its own round.
- Backend state is lost on restart, and CORS is open. Do not put it on the public internet as is.
