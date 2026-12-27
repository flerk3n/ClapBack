# Clapback

**Swipe right on your next brand deal.**

Clapback is a mobile app for creators who make ads. Pick a paid brief, film it your way, and let real people decide which video wins.

**[Try it in your browser at getclapback.pages.dev](https://getclapback.pages.dev)**. The phone on the page is the real app, running on sample data.

![Swiping through briefs in the Clapback app, on its landing page](docs/images/landing.gif)

Brands usually pick creators by follower count and hope the video works. Clapback turns that around. A video first has to cover what the brand asked for, and then an audience ranks it.

## How it works

![Five app screens: the swipe deck, an accepted brief, a video that missed one requirement, a review round with a QR code, and the final result](docs/images/screens.webp)

1. **Swipe.** Every brief is a card with the price on it. Accept it or skip it.
2. **Upload.** The video is turned into text and checked for each thing the brand asked for. If something is missing, the app says what, and the creator tries again.
3. **Get rated.** Videos that pass go into a round of up to five. Anyone who scans the QR code can rate them from 1 to 5. No account, nothing to install.
4. **See who won.** The creator closes the round and the scoreboard is final. Scores stay hidden until then.

There are two kinds of brief. **UGC** pays everyone the same. **Influencer** multiplies the price by the creator's ClapScore:

| Followers | ClapScore | A $200 Influencer brief pays |
| --- | --- | --- |
| Under 10,000 | 1.0x | Not open yet |
| 10,000 to 49,999 | 1.5x | $300 |
| 50,000 and up | 2.0x | $400 |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and Git. Start by getting the code:

```bash
git clone https://github.com/flerk3n/ClapBack.git
cd ClapBack
```

Then choose one:

| | What you get | Also needs |
| --- | --- | --- |
| **A. In your browser** | The landing page and the full app, on sample data | Nothing |
| **B. On a phone or emulator** | The native app with a real backend and real uploads | Expo Go, an Android emulator or an iOS simulator |

### A. In your browser

```bash
cd frontend/apps/mobile
npm install
cd ../web
npm install
npm run build
npm run preview
```

Open the address it prints, usually `http://localhost:4173`. You should see the page in the GIF above. The phone on it is the real app, so try the whole loop:

1. Swipe the GlowPop card right, then tap **Upload now**.
2. Choose the take that forgets the code. It gets sent back, and the app says why.
3. Try again with the other take. It passes.
4. Tap **Start human review**, then **Open reviewer page**, and rate the videos.
5. Close the round and see who won.

### B. On a phone or emulator

No API keys needed. By default the backend uses a stand-in transcript that passes the GlowPop brief.

**1. Start the backend.** From the `ClapBack` folder:

```bash
cd backend
npm install
npm run setup
npm run dev
```

You should see `Clapback API running on http://localhost:3001`. Leave it running.

**2. Tell the app where the backend is.** In a second terminal, from the `ClapBack` folder:

```bash
cd frontend/apps/mobile
npm install
cp .env.example .env
```

Open `.env` and set `EXPO_PUBLIC_API_URL` for your device:

| Running on | Value |
| --- | --- |
| Android emulator | `http://10.0.2.2:3001` (already set) |
| iOS simulator | `http://localhost:3001` |
| Your own phone | `http://<your computer's Wi-Fi address>:3001`, with the phone on the same Wi-Fi |

**3. Start the app.**

```bash
npm start
```

Press `a` for Android or `i` for iOS, or scan the code with Expo Go on your phone.

**4. Upload something.** Accept the **GlowPop** brief and upload any MP4 from the device. If you need one, use `frontend/apps/web/public/media/serum-1.mp4`: dragging it onto the emulator or simulator window copies it over.

For real transcription, AI topic checks, USB debugging and hosting, see [docs/SETUP.md](docs/SETUP.md).

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `Network request failed` or `Could not reach the Clapback Backend` | Check the backend is running and `EXPO_PUBLIC_API_URL` matches your device in the table above. Restart `npm start` after changing `.env` |
| Works on the emulator, not on your phone | Use your computer's Wi-Fi address, not `localhost`, and allow port 3001 through its firewall |
| `Invalid Creator PIN` | `EXPO_PUBLIC_DEMO_CREATOR_PIN` in the app must match `DEMO_CREATOR_PIN` in `backend/.env` |
| `JWT_SECRET must be explicitly configured` | Run `npm run setup` in `backend` |
| A video ends in "Processing problem" | That brief needs a topic check, which needs a Gemini key. GlowPop works without one |
| The review QR code won't open on another phone | Set `PUBLIC_BASE_URL` in `backend/.env` to your computer's Wi-Fi address and restart the backend |
| The page loads but the phone on it stays still | Run `npm run build` in `frontend/apps/web` again. It exports the app into the page |

## What's inside

```mermaid
flowchart LR
  A[Creator app<br/>Expo, React Native] -->|MP4 upload| B[API<br/>Express]
  B --> C[Transcription<br/>ElevenLabs]
  C --> D{Covers<br/>the brief?}
  D -->|no, here's what's missing| A
  D -->|yes| E[Review page<br/>QR code, no login]
  E -->|ratings| F[Scoreboard]
  F --> A
```

A brief can ask for three kinds of thing, and each is checked differently:

| The brand asks for | How it is checked |
| --- | --- |
| An exact phrase | Matched on whole words, the way people say them. "Clap twenty" counts as `CLAP20`, "Glow Pop" as `GlowPop` |
| A topic | Gemini 2.5 Flash reads the transcript and has to give its evidence. A bad or missing answer never counts as a pass |
| A maximum length | Compared with the clock. Under 60 seconds means 59.9 passes and 60 does not |

| Folder | What it is |
| --- | --- |
| `frontend/apps/mobile` | The creator app |
| `frontend/apps/web` | The landing page, with the app inside it |
| `frontend/packages` | Shared Zod contracts, design tokens and sample data |
| `frontend/art` | The Blender script behind every product image and sample clip |
| `backend` | API, checks, review rounds and the reviewer page |

Everything is TypeScript, apart from the Blender script. The app and the landing page share one codebase: Metro swaps the API client for an in-browser version when it builds for the web, so what you see on the page can't drift from what runs on a phone.

## Where it stands

The whole loop works, from first swipe to final scoreboard. The live site runs on sample data, and it is not a finished product yet:

- Payouts are simulated
- Sign-in opens a sample creator. Instagram sign-in is next
- Data lives in memory and resets when the backend restarts
- Checks read what is said, not what is shown

[docs/PLAN.md](docs/PLAN.md) has the roadmap and [docs/DECISIONS.md](docs/DECISIONS.md) explains the choices so far. The backend is built for local use: CORS is open and the PINs are simple, so don't put it on the public internet as it is.

GlowPop, Aster Run, Nori House, Softbyte and Still Sunday are made-up brands.

## Working on it

| | Check |
| --- | --- |
| `backend` | `npm run typecheck && npm test` |
| `frontend/apps/mobile` | `npm run typecheck && npm run lint` |
| `frontend/apps/web` | `npm run typecheck && npm test` |

Start with [AGENTS.md](AGENTS.md) for conventions, [the design system](frontend/DESIGN_SYSTEM.md) for how it should look, and [the integration contract](docs/INTEGRATION_CONTRACT.md) for the API.
