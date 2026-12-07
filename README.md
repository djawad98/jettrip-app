# Jettrip

A Next.js conversational hotel search interface with text and speech input, Leaflet map results, and hotel detail drawers. This public source snapshot pairs the frontend with server-side chat and transcription routes.

[Live demo](https://jettrip2.pages.dev/) · [Case study](https://djawadg.ir/work/jettrip/)

## Run locally

```sh
npm ci
cp .env.example .env.local
npm run dev
npm run build
```

Set your OpenAI-compatible endpoint and key and the Jev API endpoint and key in `.env.local`. Local speech and chat depend on an endpoint that supports the model names used in the API route files. Set the inventory service credentials in `HOTEL_CLIENT_TOKEN` and `HOTEL_API_KEY` to retrieve hotel results. Keys stay server-side. The public snapshot omits private environment files and project proposals.
