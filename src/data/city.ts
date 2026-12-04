// SOLMARA — original fictional city data.
// Every district, NPC and place name below is invented for this project.
// Nothing here comes from GTA, Rockstar, Vice City or any other IP.

import type { Category, Difficulty, District, Npc } from '../types'

export const DISTRICTS: District[] = [
  { id: 'harbour', name: 'Neon Harbour', vibe: 'Container yards, night ferries, salt air', x: 18, y: 68 },
  { id: 'oldtown', name: 'Old Town', vibe: 'Cobbled lanes, rooftop gardens, old money', x: 46, y: 30 },
  { id: 'market', name: 'Market Quarter', vibe: 'Spice stalls, neon signs, always crowded', x: 68, y: 62 },
  { id: 'marina', name: 'Marina Bay', vibe: 'Yachts, boardwalk cafes, sunset crowds', x: 84, y: 34 },
  { id: 'observatory', name: 'Observatory Hill', vibe: 'Quiet domes, telescopes, city lights below', x: 52, y: 82 },
]

export const CATEGORIES: Category[] = [
  'Racing',
  'Delivery',
  'Exploration',
  'Rescue',
  'Treasure Hunt',
  'Photo Run',
]

export const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard']

/** Quest-givers: one or two per district. Original characters, original names. */
export const NPCS: Npc[] = [
  { id: 'mara', name: 'Mara Voss', role: 'Harbour dispatcher', personality: 'Blunt, loyal, hates lateness', districtId: 'harbour' },
  { id: 'iko', name: 'Iko Tanaka', role: 'Night-ferry captain', personality: 'Calm, superstitious, pays in stories', districtId: 'harbour' },
  { id: 'selin', name: 'Selin Aydin', role: 'Antique-map dealer', personality: 'Nosy, brilliant, always bargaining', districtId: 'oldtown' },
  { id: 'tobias', name: 'Tobias Ren', role: 'Rooftop gardener', personality: 'Soft-spoken, stubborn, grows the impossible', districtId: 'oldtown' },
  { id: 'zoya', name: 'Zoya Karim', role: 'Spice merchant', personality: 'Loud, generous, never forgets a debt', districtId: 'market' },
  { id: 'felix', name: 'Felix Duarte', role: 'Street-race organiser', personality: 'Flashy, reckless, allergic to rules', districtId: 'market' },
  { id: 'nora', name: 'Nora Lindqvist', role: 'Marina photographer', personality: 'Patient, sharp-eyed, chases golden hour', districtId: 'marina' },
  { id: 'caleb', name: 'Caleb Osei', role: 'Boardwalk lifeguard', personality: 'Steady, dry humour, first to run toward trouble', districtId: 'marina' },
  { id: 'indra', name: 'Dr. Indra Rao', role: 'Observatory astronomer', personality: 'Precise, dreamy, loses track of time', districtId: 'observatory' },
  { id: 'petra', name: 'Petra Novak', role: 'Hilltop courier', personality: 'Fast, quiet, knows every shortcut', districtId: 'observatory' },
]

export function npcsInDistrict(districtId: string): Npc[] {
  return NPCS.filter((n) => n.districtId === districtId)
}

export function districtById(id: string): District {
  return DISTRICTS.find((d) => d.id === id) ?? DISTRICTS[0]
}
