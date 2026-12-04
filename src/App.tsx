import { useMemo, useState } from 'react'
import type { Category, Difficulty, Mission, PlayerState } from './types'
import { CATEGORIES, DIFFICULTIES, DISTRICTS, districtById } from './data/city'
import { generateFallbackMission } from './lib/fallbackGenerator'
import { loadMissions, loadPlayer, saveMissions, savePlayer, xpForLevel } from './lib/storage'

export default function App() {
  const [districtId, setDistrictId] = useState(DISTRICTS[0].id)
  const [category, setCategory] = useState<Category>('Delivery')
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium')
  const [offered, setOffered] = useState<Mission | null>(null)
  const [missions, setMissions] = useState<Mission[]>(() => loadMissions())
  const [player, setPlayer] = useState<PlayerState>(() => loadPlayer())

  const active = useMemo(() => missions.filter((m) => m.status === 'active'), [missions])
  const history = useMemo(() => missions.filter((m) => m.status === 'completed' || m.status === 'failed'), [missions])

  function generate() {
    // SCAFFOLD: uses the local template generator.
    // Build day (16 Jan): call /api/generate-mission first, fall back to this on error.
    setOffered(generateFallbackMission(category, difficulty, districtId))
  }

  function accept(mission: Mission) {
    const next = missions.map((m) => (m.id === mission.id ? { ...m, status: 'active' as const } : m))
    const withOffer = next.some((m) => m.id === mission.id) ? next : [...next, { ...mission, status: 'active' as const }]
    setMissions(withOffer)
    saveMissions(withOffer)
    setOffered(null)
  }

  function toggleObjective(missionId: string, objectiveId: string) {
    const next = missions.map((m) =>
      m.id === missionId
        ? { ...m, objectives: m.objectives.map((o) => (o.id === objectiveId ? { ...o, done: !o.done } : o)) }
        : m,
    )
    setMissions(next)
    saveMissions(next)
  }

  function complete(mission: Mission) {
    const doneCount = mission.objectives.filter((o) => o.done).length
    if (doneCount < mission.objectives.length) return
    const nextMissions = missions.map((m) => (m.id === mission.id ? { ...m, status: 'completed' as const } : m))
    setMissions(nextMissions)
    saveMissions(nextMissions)
    const xp = player.xp + mission.xp
    const level = Math.floor(xp / xpForLevel(player.level)) + 1
    const nextPlayer: PlayerState = {
      ...player,
      xp,
      coins: player.coins + mission.coins,
      level: Math.max(player.level, level),
      streak: player.streak + 1,
      completedMissionIds: [...player.completedMissionIds, mission.id],
    }
    setPlayer(nextPlayer)
    savePlayer(nextPlayer)
  }

  return (
    <div className="min-h-screen bg-night text-slate-200">
      <header className="border-b border-cyan-400/20 px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-widest text-cyan-300">SOLMARA</h1>
            <p className="text-sm text-slate-400">AI Side Quest Generator — the city talks, you take the jobs.</p>
          </div>
          <div className="flex gap-4 text-sm">
            <span>Level <b className="text-amber-300">{player.level}</b></span>
            <span>XP <b className="text-cyan-300">{player.xp}</b></span>
            <span>Coins <b className="text-amber-300">{player.coins}</b></span>
            <span>Streak <b className="text-rose-400">{player.streak}</b></span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-8">
        {/* District map */}
        <section>
          <h2 className="mb-2 text-lg font-bold">1 · Pick a district</h2>
          <div className="rounded-xl border border-cyan-400/20 bg-night-soft p-4">
            <svg viewBox="0 0 100 100" className="h-56 w-full" role="img" aria-label="Stylised map of Solmara">
              <rect x="0" y="0" width="100" height="100" rx="6" fill="#0b1026" />
              <path d="M0 78 Q 25 70 45 82 T 100 76 L 100 100 L 0 100 Z" fill="#0e2a4a" opacity="0.7" />
              {DISTRICTS.map((d) => (
                <g key={d.id} onClick={() => setDistrictId(d.id)} className="cursor-pointer">
                  <circle cx={d.x} cy={d.y} r={districtId === d.id ? 5 : 3.5} fill={districtId === d.id ? '#22d3ee' : '#475569'} />
                  <text x={d.x} y={d.y - 7} textAnchor="middle" fontSize="4" fill="#e2e8f0">{d.name}</text>
                </g>
              ))}
            </svg>
            <p className="mt-2 text-sm text-slate-400">{districtById(districtId).name} — {districtById(districtId).vibe}</p>
          </div>
        </section>

        {/* Category + difficulty */}
        <section>
          <h2 className="mb-2 text-lg font-bold">2 · Pick a job</h2>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`rounded-full border px-3 py-1 text-sm ${category === c ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200' : 'border-slate-600 text-slate-300'}`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`rounded-full border px-3 py-1 text-sm ${difficulty === d ? 'border-amber-300 bg-amber-400/20 text-amber-200' : 'border-slate-600 text-slate-300'}`}
              >
                {d}
              </button>
            ))}
          </div>
          <button
            onClick={generate}
            className="mt-4 rounded-lg bg-cyan-400 px-5 py-2 font-bold text-slate-950 hover:bg-cyan-300"
          >
            Generate mission
          </button>
          <p className="mt-2 text-xs text-slate-500">
            Scaffold: missions come from the local template generator. The Gemini endpoint lands on build day, 16 Jan.
          </p>
        </section>

        {/* Offered mission */}
        {offered && (
          <section className="rounded-xl border border-amber-300/40 bg-night-soft p-5">
            <p className="text-xs uppercase tracking-widest text-amber-300">New mission · {offered.source === 'ai' ? 'AI-generated' : 'local generator'}</p>
            <h3 className="mt-1 text-xl font-bold">{offered.title}</h3>
            <p className="mt-1 text-sm text-slate-300">{offered.storyline}</p>
            <p className="mt-3 text-sm italic text-cyan-200">
              “{offered.briefing}” — {offered.questGiver.name}, {offered.questGiver.role}
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
              {offered.objectives.map((o) => <li key={o.id}>{o.text}</li>)}
            </ul>
            <p className="mt-3 text-sm text-slate-400">
              {offered.timeLimitMin} min · {offered.xp} XP · {offered.coins} coins · {offered.difficulty} · {districtById(offered.districtId).name}
            </p>
            <div className="mt-4 flex gap-2">
              <button onClick={() => accept(offered)} className="rounded-lg bg-emerald-400 px-4 py-2 font-bold text-slate-950">Accept</button>
              <button onClick={() => setOffered(null)} className="rounded-lg border border-slate-500 px-4 py-2">Roll another</button>
            </div>
          </section>
        )}

        {/* Active missions */}
        <section>
          <h2 className="mb-2 text-lg font-bold">Active missions ({active.length})</h2>
          {active.length === 0 && <p className="text-sm text-slate-500">No active missions yet. Generate one above.</p>}
          {active.map((m) => {
            const done = m.objectives.filter((o) => o.done).length
            return (
              <div key={m.id} className="mb-3 rounded-xl border border-cyan-400/20 bg-night-soft p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-bold">{m.title}</h3>
                  <span className="text-sm text-slate-400">{done}/{m.objectives.length} objectives · {m.timeLimitMin} min</span>
                </div>
                <ul className="mt-2 space-y-1">
                  {m.objectives.map((o) => (
                    <li key={o.id}>
                      <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <input type="checkbox" checked={o.done} onChange={() => toggleObjective(m.id, o.id)} />
                        <span className={o.done ? 'line-through text-slate-500' : ''}>{o.text}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => complete(m)}
                  disabled={done < m.objectives.length}
                  className="mt-3 rounded-lg bg-cyan-400 px-4 py-1.5 text-sm font-bold text-slate-950 disabled:opacity-40"
                >
                  Complete mission (+{m.xp} XP, +{m.coins} coins)
                </button>
              </div>
            )
          })}
        </section>

        {/* History */}
        <section>
          <h2 className="mb-2 text-lg font-bold">Mission history ({history.length})</h2>
          {history.length === 0 && <p className="text-sm text-slate-500">Finished missions will appear here — and the AI will use them to personalise your next jobs.</p>}
          <ul className="space-y-1 text-sm text-slate-400">
            {history.map((m) => (
              <li key={m.id}>{m.status === 'completed' ? '✓' : '✗'} {m.title} — {m.category} · {m.difficulty}</li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-slate-700/50 px-4 py-4 text-center text-xs text-slate-500">
        SOLMARA is original fiction made for HACK CITY (Hack2Skill). Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. No GTA assets are used.
      </footer>
    </div>
  )
}
