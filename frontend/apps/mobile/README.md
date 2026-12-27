# Clapback app

The creator app: Expo 57, React Native, expo-router.

```bash
npm install
cp .env.example .env
npm start
```

It needs the [backend](../../../backend) running. To look around without one, build the [website](../web), which runs this same app in a browser.

- `src/app`: screens
- `src/components`: interface parts
- `src/lib/api.ts`: talks to the backend. `api.web.ts` replaces it in web builds and answers from memory
- `src/lib/site-bridge.web.ts`: tells the landing page which card is on top
- `src/state`: session, bounties and submissions

Colours, type and formatting come from `../../packages/ui`, data shapes from `../../packages/contracts`.
