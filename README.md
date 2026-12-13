# SOLMARA — Living-City Side Quests

**HACK CITY (Hack2Skill) entry · Solo build by Muhammad Hateem Hussain**
Challenges targeted: (1) GTA-inspired playable open-world web game + (3) AI NPCs living in a virtual city.

- **Live demo:** https://hateem-hussain-01.github.io/hackcity-solmara/
- **Repo:** https://github.com/Hateem-Hussain-01/hackcity-solmara
- **Event:** https://hack2skill.com/event/hackcity

Solmara is a fictional coastal city that never sleeps. You are a fixer-for-hire
on a scooter: ride five districts, talk to eight living NPCs who **remember**
whether you helped, refused or failed them, and run dynamic side quests —
deliveries, checkpoint races, rescues, landmark exploration and treasure hunts.

![SOLMARA quest offer](docs/screenshots/03-quest-offer.png)

## How to play

- **WASD / arrow keys** — ride · **Space** — brake · **E** — talk to a nearby NPC · **P** — pause/help
- Touch buttons appear on mobile.
- Accept, re-roll or refuse each quest. Follow the gold beacon (and minimap)
  before the timer ends to earn XP and coins.
- Crashes raise **heat**; at heat 3+ the city patrol can bust you. Heat cools down over time.
- **Win:** reach Level 5 or 2,500 coins. **Lose:** health hits 0 or you are busted.
- Difficulty (Easy/Medium/Hard) changes timers, rewards and top speed.
- Progress, quest history and NPC memories persist in `localStorage`. No login.

## How the "AI" works — honestly

- Quests and NPC behaviour run on a **deterministic local engine**
  (`src/game/engine.ts`): a seeded procedural generator personalised by your
  quest history, plus per-NPC memory (met / helped / refused / failed) that
  changes dialogue, trust bonuses and future offers. It is **fully offline and
  needs no API key** — the demo can never die because a key or network failed.
- This is **not** a live LLM and is labelled "Local engine" in-game.
- Optional: paste **your own Gemini API key** in Help/Pause to re-write quest
  briefings with Gemini 2.5 Flash ("Gemini flavour" label). The key is stored
  only in your browser's `localStorage`, is never committed to this repo, and
  gameplay never depends on it.

## Tech

Vite + React + TypeScript + Tailwind CSS 4 · HTML Canvas 2D game loop ·
Web Audio beeps · GitHub Pages deploy via GitHub Actions (`.github/workflows/pages.yml`).

```bash
npm install
npm test        # engine unit tests (determinism, rewards, NPC memory)
npm run dev     # local dev
npm run build   # production build
```

## Original work only

Solmara, its five districts (Neon Harbour, Old Town, Market Quarter, Marina
Bay, Observatory Hill), twelve landmarks, eight NPCs, quest titles and stories
are invented for this project. **No GTA / Rockstar assets, characters, places,
logos, audio or music are used.** The game is open-world-*inspired* only and is
not affiliated with or endorsed by Rockstar Games or Take-Two Interactive.

## Submission pack

- PPT screening deck: `submission/solmara-deck.pptx` / `submission/solmara-deck.pdf`
- Screenshots: `docs/screenshots/`

## Author

Muhammad Hateem Hussain (GitHub: Hateem-Hussain-01) — solo.
