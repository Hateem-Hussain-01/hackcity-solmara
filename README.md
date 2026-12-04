# SOLMARA — AI Side Quest Generator

> HACK CITY (Hack2Skill) entry — solo build, 16–17 Jan 2027.
> Problem statement: **Side Quest Generator** (AI-powered dynamic mission generator).

Solmara is a fictional sun-soaked coastal city that never sleeps. You are a
fixer-for-hire: pick a district on the map, pick a job type and a difficulty,
and the AI generates a unique mission — title, storyline, objectives, time
limit, rewards — handed to you by a named NPC quest-giver. Accept it, run it,
tick off the objectives, earn XP and coins, level up. Your mission history
feeds the next generation, so the city learns what kind of fixer you are.

**Status: SCAFFOLD (4 Dec 2026).** The repo skeleton, data model, local
mission generator and UI shell are live. The Gemini integration, mission
personalisation and polish land on build weekend, 16–17 Jan 2027, per
`PLAN.md` in the prep folder. The scaffold already runs end-to-end with the
local template generator, so the demo can never die if the AI API is down.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build
```

## How it works

- **Frontend:** Vite + React + TypeScript + Tailwind CSS 4. Static, no login.
- **AI (build day):** Google Gemini (free tier) via the Vercel serverless
  function `api/generate-mission.ts`, returning structured JSON validated
  against the `Mission` schema in `src/types.ts`.
- **Fallback:** `src/lib/fallbackGenerator.ts` — a deterministic template
  generator producing missions in the exact same shape, used whenever the
  API call fails.
- **Progress:** XP, coins, level, streak and mission history persist in
  `localStorage` (`src/lib/storage.ts`).

## Original work only

Solmara, its five districts (Neon Harbour, Old Town, Market Quarter, Marina
Bay, Observatory Hill), every NPC name, mission title and storyline are
invented for this project. **No GTA / Rockstar / Vice City assets,
characters, locations, logos, audio or music are used.** The game is
GTA VI-*inspired* only, as the event itself states, and is not affiliated
with or endorsed by Rockstar Games or Take-Two Interactive.

## Submission checklist (event)

Event details (prizes, exact submission form, certificate) are being
verified against the official page:
https://hack2skill.com/hackathon/hackcity — see `VERIFY.md` in the prep
folder. Registration closes 10 Jan 2027, 14:29 UTC; submissions close
17 Jan 2027, 14:29 UTC.

## Author

Muhammad Hateem Hussain (Hateem-Hussain-01) — solo.
