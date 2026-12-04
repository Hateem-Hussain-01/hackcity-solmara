// SOLMARA — player progress persistence (localStorage).
// No accounts, no backend: a judge opens the link and plays immediately.

import type { Mission, PlayerState } from '../types'

const PLAYER_KEY = 'solmara:player:v1'
const MISSIONS_KEY = 'solmara:missions:v1'

export const DEFAULT_PLAYER: PlayerState = {
  xp: 0,
  coins: 0,
  level: 1,
  streak: 0,
  completedMissionIds: [],
}

export function loadPlayer(): PlayerState {
  try {
    const raw = localStorage.getItem(PLAYER_KEY)
    if (!raw) return { ...DEFAULT_PLAYER }
    return { ...DEFAULT_PLAYER, ...(JSON.parse(raw) as Partial<PlayerState>) }
  } catch {
    return { ...DEFAULT_PLAYER }
  }
}

export function savePlayer(player: PlayerState): void {
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(player))
  } catch {
    // Storage full or unavailable — the game still runs, progress just isn't kept.
  }
}

export function loadMissions(): Mission[] {
  try {
    const raw = localStorage.getItem(MISSIONS_KEY)
    if (!raw) return []
    return JSON.parse(raw) as Mission[]
  } catch {
    return []
  }
}

export function saveMissions(missions: Mission[]): void {
  try {
    localStorage.setItem(MISSIONS_KEY, JSON.stringify(missions))
  } catch {
    // See savePlayer.
  }
}

/** XP needed to go from `level` to `level + 1`. */
export function xpForLevel(level: number): number {
  return 100 * level
}
