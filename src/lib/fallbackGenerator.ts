// SOLMARA — local template mission generator (fallback).
//
// Purpose: the app must stay fully playable even if the Gemini API is
// unreachable, rate-limited, or no key is configured yet. The fallback
// produces missions in the EXACT same Mission shape as the AI endpoint,
// so the UI never cares which source produced a mission.
//
// Build-day job (16 Jan): replace calls to this with /api/generate-mission
// first, and only use generateFallbackMission() when the API call fails.

import type { Category, Difficulty, Mission, Npc } from '../types'
import { districtById, npcsInDistrict } from '../data/city'

const TITLES: Record<Category, string[]> = {
  Racing: ['Midnight Harbour Sprint', 'Boardwalk Time Trial', 'Alley Cat Grand Prix'],
  Delivery: ['The Last Parcel of Old Town', 'Hot Soup, Cold Trail', 'Package With No Name'],
  Exploration: ['The Map With No North', 'Five Rooftops, One Secret', 'Echoes Under the Market'],
  Rescue: ['The Ferry That Never Docked', 'Cat on the Crane', 'Lost Tourist, Found City'],
  'Treasure Hunt': ['The Astronomer’s Lost Lens', 'Coins of the Sunken Kiosk', 'Zoya’s Hidden Ledger'],
  'Photo Run': ['Golden Hour, Five Frames', 'Neon in the Rain', 'The City From Above'],
}

const OBJECTIVE_POOL: Record<Category, string[]> = {
  Racing: [
    'Reach the start line before the countdown ends',
    'Beat the rival’s best lap time',
    'Take the shortcut through the service tunnel',
    'Finish without a single scratch on the paint',
  ],
  Delivery: [
    'Pick up the parcel from the quest-giver',
    'Cross the district without being spotted by the rival crew',
    'Deliver within the time window',
    'Get the recipient’s signature — a real one',
  ],
  Exploration: [
    'Find the first landmark from the clue',
    'Photograph the hidden mural',
    'Ask a local for the next clue',
    'Reach the final spot before midnight',
  ],
  Rescue: [
    'Locate the person in trouble',
    'Clear a safe path to them',
    'Bring them back to the meeting point',
    'Make sure nobody follows you home',
  ],
  'Treasure Hunt': [
    'Decode the first riddle',
    'Dig where the old map says X',
    'Trade the decoy for the real key',
    'Open the cache before the rival crew arrives',
  ],
  'Photo Run': [
    'Capture the first subject at golden hour',
    'Frame the neon reflection in the harbour',
    'Get a candid shot of the night market',
    'Deliver five printable frames to the quest-giver',
  ],
}

const BRIEFINGS: Record<string, string> = {
  mara: 'No excuses, fixer. My harbour, my clock. Be on time or don’t come at all.',
  iko: 'The sea keeps what it’s owed. Do this right and I’ll tell you a story worth more than coins.',
  selin: 'A map is only paper until someone walks it. Walk it for me — and haggle later.',
  tobias: 'The rooftops remember every footstep. Tread gently, and the city will show you things.',
  zoya: 'You help Zoya, Zoya remembers. You cross Zoya… let’s not find out, yes?',
  felix: 'Rules? The only rule is: be faster than the person behind you. Go!',
  nora: 'Light waits for no one. If you miss the hour, you miss the shot. Don’t miss.',
  caleb: 'Stay calm, stay fast. Panic is the only thing that drowns people here.',
  indra: 'The stars are precise, fixer. Be as precise as they are.',
  petra: 'Shortcuts are a kind of honesty. Take them.',
}

const TIME_LIMIT: Record<Difficulty, number> = { Easy: 20, Medium: 35, Hard: 50 }
const XP: Record<Difficulty, number> = { Easy: 100, Medium: 200, Hard: 350 }
const COINS: Record<Difficulty, number> = { Easy: 50, Medium: 120, Hard: 250 }

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function generateFallbackMission(
  category: Category,
  difficulty: Difficulty,
  districtId: string,
): Mission {
  const district = districtById(districtId)
  const giver: Npc = pick(npcsInDistrict(districtId))
  const title = pick(TITLES[category])
  const pool = [...OBJECTIVE_POOL[category]]
  const objectiveCount = difficulty === 'Easy' ? 3 : difficulty === 'Medium' ? 4 : 5
  const objectives = pool
    .sort(() => Math.random() - 0.5)
    .slice(0, objectiveCount)
    .map((text, i) => ({ id: `${uid()}-${i}`, text, done: false }))

  return {
    id: uid(),
    title,
    storyline: `A ${difficulty.toLowerCase()} ${category.toLowerCase()} job in ${district.name}. ${giver.name} needs a fixer they can trust — and the city is watching.`,
    category,
    difficulty,
    districtId: district.id,
    questGiver: giver,
    briefing: BRIEFINGS[giver.id] ?? 'Do it clean, do it fast, and we’ll both be happy.',
    objectives,
    timeLimitMin: TIME_LIMIT[difficulty],
    xp: XP[difficulty],
    coins: COINS[difficulty],
    status: 'offered',
    source: 'fallback',
    createdAt: Date.now(),
  }
}
