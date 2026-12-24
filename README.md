# Other — AI Companion Web App

Autonomous, emotionally intelligent AI companions matched to each user through
multi-system astrology. React + Vite, installable as a PWA. See `CLAUDE.md` for
architecture and `OTHER_App_Project_Instructions.md` for the product spec.

## Run locally

```bash
npm install
npm run dev          # dev server
# or
npm run build        # production build -> dist/
npm run preview      # serve the build
```

Without any config the app runs fully, using built-in **placeholder** companion
responses. Onboarding, astrology, chat, voice, persistence, trial/unlock, and
summon all work offline.

## Connect real Claude responses

Deploy `server/` (see `server/README.md`) and set `VITE_API_BASE` in `.env`. The
backend keeps the API key private, picks the model, and enforces the spending
limits in `docs/AI_BUDGET.md`. Without it, or when a limit is reached, the app
uses built-in replies and labels them.

## Install as an app (PWA)

The build ships a web manifest, icons, and a service worker (offline app shell).
Open the deployed site in a mobile/desktop browser and use "Add to Home Screen"
/ "Install".

### Companion check-ins (push notifications)

With the backend (`server/`) deployed and a VAPID keypair configured, signed-in
users can enable "Companion check-ins" in Settings. A daily cron in the worker
sends a Web Push notification from one of their awake companions. Set
`VITE_VAPID_PUBLIC` in `.env` (matching the worker's `VAPID_PUBLIC`); see
`server/README.md` for the keys and schedule.

## Project layout

- `src/` — the web app (see `CLAUDE.md` for the module map)
- `server/` — backend: accounts, sync, AI with spending limits, notifications
- `worker/` — retired AI proxy
- `public/` — PWA manifest, icons, service worker
- `legacy_flutter/` — the previous Flutter implementation (reference only)
