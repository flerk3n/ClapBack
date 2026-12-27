# Setup

The [README](../README.md) covers the quick start. This page covers real phones, real transcription and hosting.

## A physical phone on the same Wi-Fi

1. Find your computer's address. On macOS: `ipconfig getifaddr en0`
2. In `frontend/apps/mobile/.env`, set `EXPO_PUBLIC_API_URL=http://<that-address>:3001`
3. In `backend/.env`, set `PUBLIC_BASE_URL` to the same address, so other phones can open the review QR code
4. Restart both, then scan Expo's code with Expo Go

`EXPO_PUBLIC_DEMO_CREATOR_PIN` in the app must match `DEMO_CREATOR_PIN` in the backend.

## An Android phone over USB

```bash
adb reverse tcp:3001 tcp:3001
adb reverse tcp:8081 tcp:8081
```

Set `EXPO_PUBLIC_API_URL=http://127.0.0.1:3001`, run `npm start -- --localhost --clear`, and open `exp://127.0.0.1:8081` in Expo Go. Run both `adb reverse` commands again whenever you reconnect the cable. A second phone can't use this connection, so review by QR code needs the Wi-Fi setup above.

To sign out completely and clear Expo Go: `adb shell pm clear host.exp.exponent`

## Real transcription

In `backend/.env`:

```env
TRANSCRIPTION_MODE=elevenlabs
ELEVENLABS_API_KEY=<your key>
```

The original MP4 is sent to ElevenLabs. In `mock` mode every upload gets the text in `MOCK_TRANSCRIPT` instead.

## Topic checks

Briefs that ask for a topic, such as Aster Run's "all-day comfort", need a key from Google AI Studio:

```env
GEMINI_API_KEY=<your key>
```

Without it those submissions end in a processing error. There is no fallback on purpose, so a missing key can never pass a video. GlowPop only asks for exact phrases and works without a key.

## Extra videos in a review round

A round on a fresh backend holds only your own video. To rate it against others, put two to four MP4s in `backend/demo-videos/`. They join rounds for the Uniqlo Men's Outfit Haul brief only. Git ignores them. See [the notes in that folder](../backend/demo-videos/README.md).

## Hosting the website

`npm run build` in `frontend/apps/web` writes a static site to `dist/`. Any static host works.

If the site won't sit at the root of a domain, pass the path. For GitHub Pages on this repository:

```bash
SITE_BASE=/ClapBack/ npm run build
```

The live site is on Cloudflare Pages, in a project called `getclapback`. To update it:

```bash
npm run build
npx wrangler pages deploy dist --project-name getclapback --branch main
```

If you host it somewhere else, change the address in the `og:image`, `og:url` and `canonical` tags in `index.html`.

## Product art

The images are already in the repository. To change one, edit `frontend/art/render_products.py` and run it with Blender 5:

```bash
blender -b -P render_products.py -- still serum out.png
```
