// SOLMARA — deterministic local quest + NPC engine.
// Honest AI labelling: this engine runs 100% offline in the browser. It is a
// seeded procedural generator with NPC memory, NOT a live LLM. An optional
// visitor-supplied Gemini key can re-write quest flavour text (see App.tsx);
// gameplay never depends on it. All names/places are original fiction.

export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type QuestKind = 'Delivery' | 'Racing' | 'Rescue' | 'Exploration' | 'Treasure Hunt'

export interface District { id: string; name: string; vibe: string; x: number; y: number; color: string }
export interface Landmark { id: string; name: string; districtId: string; x: number; y: number; icon: string }
export interface NpcDef {
  id: string; name: string; role: string; personality: string; districtId: string
  homeX: number; homeY: number
  color: string; greeting: string; thanks: string; annoyed: string
}
export interface NpcMemory { met: number; helped: number; refused: number; failed: number; lastKind?: QuestKind }
export interface Objective { label: string; x: number; y: number; icon: string }
export interface Quest {
  id: string; kind: QuestKind; title: string; story: string; briefing: string
  npcId: string; difficulty: Difficulty; objectives: Objective[]
  timeLimitSec: number; xp: number; coins: number; heat: number; source: 'local-engine' | 'gemini-flavour'
}
export interface HistoryEntry { title: string; kind: QuestKind; npcName: string; result: 'completed' | 'failed' | 'refused'; coins: number; at: number }

export const WORLD = { w: 2400, h: 1600 }

export const DISTRICTS: District[] = [
  { id: 'harbour', name: 'Neon Harbour', vibe: 'Cranes, ferries and late-night food stalls.', x: 420, y: 1240, color: '#22d3ee' },
  { id: 'oldtown', name: 'Old Town', vibe: 'Narrow lanes, clock tower, centuries of gossip.', x: 620, y: 420, color: '#fbbf24' },
  { id: 'market', name: 'Market Quarter', vibe: 'Spice, silk and shouting bargains.', x: 1250, y: 620, color: '#fb7185' },
  { id: 'marina', name: 'Marina Bay', vibe: 'Yachts, sunset decks and rich tourists.', x: 1850, y: 1180, color: '#34d399' },
  { id: 'observatory', name: 'Observatory Hill', vibe: 'Telescope dome above the city lights.', x: 1900, y: 330, color: '#a78bfa' },
]

export const LANDMARKS: Landmark[] = [
  { id: 'ferry', name: 'Ferry Terminal', districtId: 'harbour', x: 300, y: 1330, icon: '⛴' },
  { id: 'lighthouse', name: 'Solmara Lighthouse', districtId: 'harbour', x: 760, y: 1380, icon: '🗼' },
  { id: 'clock', name: 'Clock Tower', districtId: 'oldtown', x: 620, y: 380, icon: '🕰' },
  { id: 'library', name: 'Old Library', districtId: 'oldtown', x: 430, y: 560, icon: '📚' },
  { id: 'bazaar', name: 'Grand Bazaar Gate', districtId: 'market', x: 1250, y: 560, icon: '🏮' },
  { id: 'spice', name: 'Spice Arcade', districtId: 'market', x: 1450, y: 760, icon: '🌶' },
  { id: 'yacht', name: 'Yacht Club', districtId: 'marina', x: 1950, y: 1260, icon: '⛵' },
  { id: 'aquarium', name: 'City Aquarium', districtId: 'marina', x: 1680, y: 1080, icon: '🐠' },
  { id: 'dome', name: 'Observatory Dome', districtId: 'observatory', x: 1920, y: 300, icon: '🔭' },
  { id: 'garden', name: 'Hilltop Gardens', districtId: 'observatory', x: 1700, y: 470, icon: '🌺' },
  { id: 'clinic', name: 'Harbour Clinic', districtId: 'harbour', x: 980, y: 1120, icon: '🏥' },
  { id: 'station', name: 'Central Station', districtId: 'market', x: 1080, y: 900, icon: '🚉' },
]

export const NPCS: NpcDef[] = [
  { id: 'mira', homeX: 300, homeY: 1265, name: 'Mira Solace', role: 'Ferry dispatcher', personality: 'brisk, kind, remembers every favour', districtId: 'harbour', color: '#22d3ee', greeting: 'Tide waits for nobody, fixer.', thanks: 'Knew the harbour could count on you.', annoyed: 'The ferry left. So did my patience.' },
  { id: 'omar', homeX: 1250, homeY: 495, name: 'Omar Haddad', role: 'Bazaar spice merchant', personality: 'loud, generous, dramatic', districtId: 'market', color: '#fb7185', greeting: 'Ah, my favourite pair of wheels!', thanks: 'You smell of success and cardamom!', annoyed: 'My saffron weeps. I weep louder.' },
  { id: 'ines', homeX: 1920, homeY: 235, name: 'Ines Duarte', role: 'Observatory astronomer', personality: 'calm, precise, quietly funny', districtId: 'observatory', color: '#a78bfa', greeting: 'The stars said you would come. They are rarely wrong.', thanks: 'Precise work. The comet approves.', annoyed: 'Even my telescope looked away.' },
  { id: 'kofi', homeX: 1950, homeY: 1195, name: 'Kofi Mensah', role: 'Marina mechanic', personality: 'easygoing, loyal, boat-obsessed', districtId: 'marina', color: '#34d399', greeting: 'Easy, friend. Engine sounds hungry today.', thanks: 'Smooth as a calm bay. Nice.', annoyed: 'That job sank, eh? We refloat next time.' },
  { id: 'lena', homeX: 430, homeY: 495, name: 'Lena Fischer', role: 'Old Town archivist', personality: 'sharp, curious, history nerd', districtId: 'oldtown', color: '#fbbf24', greeting: 'Careful — these streets are older than your scooter.', thanks: 'History will footnote you kindly.', annoyed: 'I shall archive that under "disappointments".' },
  { id: 'ravi', homeX: 1450, homeY: 695, name: 'Ravi Kapoor', role: 'Street-food chef', personality: 'warm, hurried, feeds everyone', districtId: 'market', color: '#f97316', greeting: 'Hungry? First the job, then free kebabs.', thanks: 'Hot, fast, perfect — like my grill!', annoyed: 'Cold food, cold heart. Try again?' },
  { id: 'sana', homeX: 980, homeY: 1055, name: 'Sana Iqbal', role: 'Clinic nurse', personality: 'gentle, unshakeable under pressure', districtId: 'harbour', color: '#38bdf8', greeting: 'Good, you are here. Someone needs us.', thanks: 'You may have saved a life today.', annoyed: 'We needed speed. Please, next time.' },
  { id: 'diego', homeX: 620, homeY: 315, name: 'Diego Marín', role: 'Tour guide', personality: 'theatrical, optimistic, map in head', districtId: 'oldtown', color: '#e879f9', greeting: 'Welcome to Solmara, city of a thousand postcards!', thanks: 'Bravo! The tourists will sing of this.', annoyed: 'Ah… even the pigeons are embarrassed.' },
]

// Seeded RNG (mulberry32) — deterministic per seed, so quests are reproducible.
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = <T,>(r: () => number, arr: T[]) => arr[Math.floor(r() * arr.length)]

const TITLES: Record<QuestKind, string[]> = {
  Delivery: ['The Sealed Parcel', 'Midnight Ingredients', 'A Letter That Cannot Wait', 'Fragile: Handle With Speed'],
  Racing: ['Harbour Sprint', 'Five Lights, No Brakes', 'The Dawn Grand Prix', 'Checkpoint Fever'],
  Rescue: ['Stranded by the Pier', 'A Call From the Hill', 'Lost Tourist, Found Trouble', 'Clinic Run'],
  Exploration: ['Postcards of Solmara', 'The City in Five Frames', 'Landmark Ledger', 'Golden Hour Tour'],
  'Treasure Hunt': ['The Brass Key Trail', 'Coins Under the Cobbles', 'Map Without a Legend', 'The Sunken Cache'],
}

const STORIES: Record<QuestKind, string[]> = {
  Delivery: ['A sealed parcel must cross the city before the ferry horn sounds.', 'Fresh ingredients, zero patience: get them there while they are still fresh.'],
  Racing: ['The unofficial city sprint is on. Hit every checkpoint before the clock dies.', 'Rival couriers are watching. Show them how Solmara moves.'],
  Rescue: ['Someone is stranded and the city is too big to walk. Be their ride.', 'A visitor is lost, scared and out of battery. Bring them to safety.'],
  Exploration: ['Visit the marked landmarks and log them for the city guide.', 'Capture the city at its best — reach each viewpoint in time.'],
  'Treasure Hunt': ['An old brass-key trail winds through the districts. Follow the markers.', 'Legend says a cache sleeps under the cobbles. Prove it.'],
}

export function npcMoodLine(npc: NpcDef, mem: NpcMemory | undefined): string {
  if (!mem || mem.met === 0) return npc.greeting
  if (mem.helped >= 3) return `${npc.name} trusts you completely — ${mem.helped} jobs done together.`
  if (mem.helped > 0 && mem.refused === 0) return `Good to see you again. Last time: ${mem.lastKind ?? 'a job'}, done well.`
  if (mem.refused > mem.helped) return `${npc.name} folds their arms. "You turned me down ${mem.refused} time${mem.refused > 1 ? 's' : ''}."`
  if (mem.failed > 0) return `${npc.name} sighs. "Let us finish this one, yes?"`
  return npc.greeting
}

export function generateQuest(opts: {
  seed: number; npc: NpcDef; difficulty: Difficulty; history: HistoryEntry[]; memory: NpcMemory | undefined
}): Quest {
  const r = rng(opts.seed)
  const kinds: QuestKind[] = ['Delivery', 'Racing', 'Rescue', 'Exploration', 'Treasure Hunt']
  // Personalisation: favour kinds the player completes, avoid repeating last kind.
  const doneKinds = opts.history.filter((h) => h.result === 'completed').map((h) => h.kind)
  let kind = pick(r, kinds)
  if (doneKinds.length >= 2 && r() < 0.45) kind = pick(r, doneKinds)
  if (opts.memory?.lastKind === kind) kind = pick(r, kinds.filter((k) => k !== kind))

  const diffMul = opts.difficulty === 'Easy' ? 0.7 : opts.difficulty === 'Hard' ? 1.6 : 1
  const shuffled = [...LANDMARKS].sort(() => r() - 0.5)
  const home = LANDMARKS.filter((l) => l.districtId === opts.npc.districtId)
  const start = home.length ? pick(r, home) : shuffled[0]
  const others = shuffled.filter((l) => l.id !== start.id)

  let objectives: Objective[] = []
  if (kind === 'Delivery') {
    objectives = [
      { label: `Pick up the parcel at ${start.name}`, x: start.x, y: start.y, icon: '📦' },
      { label: `Deliver it to ${others[0].name}`, x: others[0].x, y: others[0].y, icon: '🏁' },
    ]
  } else if (kind === 'Rescue') {
    const clinic = LANDMARKS.find((l) => l.id === 'clinic')!
    objectives = [
      { label: `Reach the stranded person near ${others[0].name}`, x: others[0].x, y: others[0].y, icon: '🆘' },
      { label: 'Bring them safely to Harbour Clinic', x: clinic.x, y: clinic.y, icon: '🏥' },
    ]
  } else if (kind === 'Racing') {
    const n = opts.difficulty === 'Easy' ? 3 : opts.difficulty === 'Hard' ? 5 : 4
    objectives = others.slice(0, n).map((l, i) => ({ label: `Checkpoint ${i + 1}: ${l.name}`, x: l.x, y: l.y, icon: '🚩' }))
  } else if (kind === 'Exploration') {
    const n = opts.difficulty === 'Easy' ? 3 : 4
    objectives = others.slice(0, n).map((l) => ({ label: `Visit ${l.name}`, x: l.x, y: l.y, icon: l.icon }))
  } else {
    const n = opts.difficulty === 'Hard' ? 4 : 3
    objectives = others.slice(0, n).map((l, i) => ({
      label: i === n - 1 ? `Dig up the cache at ${l.name}` : `Follow the clue at ${l.name}`,
      x: l.x, y: l.y, icon: i === n - 1 ? '💎' : '🔑',
    }))
  }

  // Generous route-aware timer: distance at a cautious cruise speed, plus
  // turning/learning time per stop and a difficulty floor. Medium two-stop
  // quests get at least 60s so first-time players can learn the controls.
  let dist = 0; let px = start.x; let py = start.y
  for (const o of objectives) { dist += Math.hypot(o.x - px, o.y - py); px = o.x; py = o.y }
  const slack = opts.difficulty === 'Easy' ? 2.1 : opts.difficulty === 'Hard' ? 1.25 : 1.65
  const perStop = opts.difficulty === 'Easy' ? 28 : opts.difficulty === 'Hard' ? 16 : 22
  const floor = opts.difficulty === 'Easy' ? 80 : opts.difficulty === 'Hard' ? 45 : 60
  const routeSec = Math.round((dist / 240) * slack + objectives.length * 6)
  const timeLimitSec = Math.max(floor, objectives.length * perStop, routeSec)

  const trusted = (opts.memory?.helped ?? 0) >= 2
  const title = pick(r, TITLES[kind])
  return {
    id: `q-${opts.seed}`,
    kind,
    title: trusted ? `${title} (Trusted Fixer)` : title,
    story: pick(r, STORIES[kind]),
    briefing: trusted
      ? `Only you for this one. ${objectives.length} stops, ${timeLimitSec} seconds. Do not make me regret the trust.`
      : `${objectives.length} stops, ${timeLimitSec} seconds. The city is watching, fixer.`,
    npcId: opts.npc.id,
    difficulty: opts.difficulty,
    objectives,
    timeLimitSec,
    xp: Math.round((40 + objectives.length * 25) * diffMul),
    coins: Math.round((60 + objectives.length * 45) * diffMul * (trusted ? 1.25 : 1)),
    heat: kind === 'Racing' ? 1 : 0,
    source: 'local-engine',
  }
}

export function levelForXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 120)) + 1
}
export const WIN = { level: 5, coins: 2500 }
