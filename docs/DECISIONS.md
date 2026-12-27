# Decisions

Newest first. One or two lines each.

- **The site lives at getclapback.pages.dev** (2026-12-27). `clapback.pages.dev` belongs to an unrelated room echo tester with the same name.
- **Niche filter applies to every brief** (2026-12-27). UGC briefs used to ignore it, so "Gaming" showed skincare. Eligibility and filtering are separate things.
- **Coral is `#C24E38`, `#AD4330` at text size** (2026-12-27). The old `#D9634C` gave white button text 3.6:1. The rule is 4.5:1.
- **Landing page runs the real app** (2026-12-27). The phone on the page is the Expo web export, not a recreation, so the two cannot drift apart.
- **Web build has no server** (2026-12-27). `api.web.ts` answers every call in the browser. SecureStore and native uploads do not work on web, so web was never usable against the API anyway.
- **Website is Vite and plain TypeScript** (2026-12-27). It is one static page with a few interactive parts. A framework would add weight and no benefit.
- **Expo web output is `single`** (2026-12-27). The app lives in an iframe at `/app/`, so per-route HTML files are not needed.
- **`assets/node_modules` is renamed to `assets/vendor` in the export** (2026-12-27). Dev servers and static hosts drop folders named `node_modules`, which removed every font and icon.
- **Phrase matching ignores spacing and number words** (2026-12-27). Speech-to-text writes "Glow Pop" and "clap twenty", so plain substring matching failed videos that were correct.
- **Scores stay hidden while a round is open** (2026-12-27). The creator sees how many ratings are in, not the average, so nobody closes a round at a lucky moment.
- **Accepted bounties leave the deck** (2026-12-27). They live in Active. The deck only holds decisions still to make.
- **Uniqlo is not on the website** (2026-12-27). It is a real company and not a customer. Public samples use made-up brands.
- **Product art is modelled in Blender** (2026-12-27). No stock photos or licences to track, and each bounty's colour carries from the card to the page.
- **Relevance checks use Gemini 2.5 Flash with no fallback** (2026-08-30). A missing key or bad reply fails the check instead of quietly passing it.
- **Original MP4 goes straight to ElevenLabs** (2026-08-30). No FFmpeg step to install or run.
- **In-memory state** (2026-08-30). Enough to prove the loop. Postgres comes with accounts, see PLAN.
