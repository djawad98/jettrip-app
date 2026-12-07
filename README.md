# Jettrip

Searching for a hotel by voice or text can leave travelers switching between conversation, map, and listing pages. Jettrip keeps all three in one React interface so travelers can inspect results while refining the same search.

## How it works

Next.js routes send voice input to transcription and turn chat messages into a structured search for the inventory API. Zustand holds the current conversation, map results, and selected hotel. Leaflet renders map markers, and drawers show the matching hotels and their details. A new query clears the previous selection so it can't display stale details alongside updated results.

Service calls stay server-side, which protects credentials and lets the UI and model provider change independently. The configured inventory and model services remain runtime dependencies.

[Live demo](https://jettrip2.pages.dev/) · [Case study](https://djawadg.ir/work/jettrip/)

## Run locally

Use Node.js 24.

```sh
npm ci
cp .env.example .env.local
npm test
npm run dev
```

Configure the model and hotel inventory credentials described in `.env.example`. The test uses a mock chat response to verify loading state, selected-hotel reset, and result updates without external credentials. GitHub Actions runs the test and `npm run build` for pushes and pull requests.
