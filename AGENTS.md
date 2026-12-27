# Clapback

A creator marketplace app. Creators swipe through paid video briefs, upload a video, the video is
checked against the brief, and real people rate it. Spelled "Clapback" in anything a user reads.

## Stack

- `frontend/apps/mobile`: Expo 57, React Native, expo-router, TypeScript
- `frontend/apps/web`: landing page, Vite and plain TypeScript. Embeds the mobile app's web export
- `frontend/packages`: `contracts` (Zod schemas), `demo-data`, `ui` (design tokens)
- `backend`: Express 5, TypeScript, in-memory state, ElevenLabs transcription, Gemini relevance checks
- `frontend/art`: Blender script that renders all product art

## Run

| What | Where | Command |
| --- | --- | --- |
| API | `backend` | `npm run setup` once, then `npm run dev` |
| App on a phone | `frontend/apps/mobile` | `npm start` |
| Website | `frontend/apps/web` | `npm run build:app` once, then `npm run dev` |
| Website for hosting | `frontend/apps/web` | `npm run build`, output in `dist/` |

Each of the three has its own `npm install`. There is no root workspace.

## Check before finishing

- `backend`: `npm run typecheck && npm test`
- `frontend/apps/mobile`: `npm run typecheck && npm run lint`
- `frontend/apps/web`: `npm run typecheck && npm test`

## Conventions

- The API owns ClapScore, eligibility, ranking and payouts. Clients display them.
- A `.web.ts` file replaces its `.ts` twin on web only. `api.web.ts` is an in-browser API, so keep
  its exports the same as `api.ts`.
- `backend/public/review.html` is the only reviewer page. The website copies it at build time.
- `backend/src/shared/phraseMatching.ts` must stay free of imports. The browser runs it too.
- Colours, type and spacing come from `@clapback/ui`. Rules are in `frontend/DESIGN_SYSTEM.md`.
- Interface copy: sentence case, plain verbs, no system words such as "backend" or "pipeline".
- Never commit `.env` files. Commit only when asked.

## Read next

- `docs/HANDOFF.md`: where the last session stopped. Overwrite it when you finish
- `docs/PLAN.md`: roadmap and current milestone
- `docs/DECISIONS.md`: choices already made. Read before proposing a different one
- `docs/SETUP.md`: phones, API keys, hosting
- `docs/INTEGRATION_CONTRACT.md`: API shapes
- `PRODUCT.md`: users, purpose, facts the marketing copy may rely on
