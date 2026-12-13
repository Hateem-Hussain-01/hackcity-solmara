import { useEffect, useRef, useState } from 'react'
import {
  DISTRICTS, LANDMARKS, NPCS, WORLD, WIN, generateQuest, levelForXp, npcMoodLine, rng,
  type Difficulty, type HistoryEntry, type NpcDef, type NpcMemory, type Quest,
} from './game/engine'

// SOLMARA — original fictional coastal city. No GTA/Rockstar assets or names.
// Quest/NPC brain: deterministic local engine (offline). Optional Gemini
// flavour text only with a visitor-supplied key, stored in their browser.

interface Save { xp: number; coins: number; history: HistoryEntry[]; memory: Record<string, NpcMemory> }
const loadSave = (): Save => {
  try { return JSON.parse(localStorage.getItem('solmara-v1') || '') as Save }
  catch { return { xp: 0, coins: 120, history: [], memory: {} } }
}

interface Car { x: number; y: number; angle: number; speed: number; color: string; axis: 'h' | 'v'; dir: 1 | -1 }
interface Walker { def: NpcDef; x: number; y: number; tx: number; ty: number; wait: number }
interface Building { x: number; y: number; w: number; h: number; c: string }

const ROADS_X = [200, 500, 800, 1100, 1400, 1700, 2000, 2300]
const ROADS_Y = [200, 500, 800, 1100, 1400]
const BUILDINGS: Building[] = (() => {
  const r = rng(42); const out: Building[] = []
  const cols = ['#1e293b', '#24304d', '#2b2340', '#17303a', '#33241f']
  for (let i = 0; i < ROADS_X.length - 1; i++) for (let j = 0; j < ROADS_Y.length - 1; j++) {
    for (let k = 0; k < 3; k++) {
      const w = 60 + r() * 70; const h = 50 + r() * 70
      out.push({
        x: ROADS_X[i] + 45 + r() * (210 - w), y: ROADS_Y[j] + 45 + r() * (210 - h),
        w, h, c: cols[Math.floor(r() * cols.length)],
      })
    }
  }
  return out
})()

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const dist = (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1)

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [save, setSave] = useState<Save>(loadSave)
  const [screen, setScreen] = useState<'menu' | 'play' | 'help' | 'over' | 'win'>(() => new URLSearchParams(location.search).has('play') ? 'play' : 'menu')
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium')
  const [offer, setOffer] = useState<{ npc: NpcDef; quest: Quest } | null>(null)
  const [toast, setToast] = useState('')
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('solmara-gemini-key') || '')
  const [aiBusy, setAiBusy] = useState(false)
  const [hud, setHud] = useState({ speed: 0, health: 100, heat: 0, rep: 50, timeLeft: 0, objective: '', nearNpc: '', district: 'Neon Harbour' })
  const [muted, setMuted] = useState(false)

  const g = useRef({
    px: 420, py: 1240, angle: -Math.PI / 2, speed: 0, health: 100, heat: 0, rep: 50,
    keys: new Set<string>(), quest: null as Quest | null, objIdx: 0, timeLeft: 0,
    seed: Math.floor(Math.random() * 1e9), hitCooldown: 0, heatTimer: 0, frame: 0,
    cars: [] as Car[], walkers: [] as Walker[], patrol: { x: 1100, y: 800, angle: 0 },
    screen: 'menu' as string, difficulty: 'Medium' as Difficulty,
  })
  g.current.screen = screen
  g.current.difficulty = difficulty

  const persist = (s: Save) => { setSave(s); localStorage.setItem('solmara-v1', JSON.stringify(s)) }
  const level = levelForXp(save.xp)
  const showToast = (msg: string, ms = 4600) => { setToast(msg); setTimeout(() => setToast(''), ms) }

  const beep = (freq: number, dur = 0.09) => {
    if (muted) return
    try {
      const ctx = new AudioContext(); const o = ctx.createOscillator(); const gn = ctx.createGain()
      o.frequency.value = freq; gn.gain.value = 0.04; o.connect(gn); gn.connect(ctx.destination)
      o.start(); o.stop(ctx.currentTime + dur)
    } catch { /* audio optional */ }
  }

  const openOffer = (npc: NpcDef) => {
    const mem = save.memory[npc.id]
    const quest = generateQuest({ seed: g.current.seed++, npc, difficulty, history: save.history, memory: mem })
    const memory = { ...save.memory, [npc.id]: { met: (mem?.met ?? 0) + 1, helped: mem?.helped ?? 0, refused: mem?.refused ?? 0, failed: mem?.failed ?? 0, lastKind: mem?.lastKind } }
    persist({ ...save, memory })
    setOffer({ npc, quest })
  }

  const finishQuest = (result: 'completed' | 'failed' | 'refused', quest: Quest) => {
    const npc = NPCS.find((n) => n.id === quest.npcId)!
    const mem = save.memory[npc.id] ?? { met: 1, helped: 0, refused: 0, failed: 0 }
    const memory = {
      ...save.memory,
      [npc.id]: {
        ...mem, lastKind: quest.kind,
        helped: mem.helped + (result === 'completed' ? 1 : 0),
        refused: mem.refused + (result === 'refused' ? 1 : 0),
        failed: mem.failed + (result === 'failed' ? 1 : 0),
      },
    }
    const coins = result === 'completed' ? quest.coins : 0
    const next: Save = {
      xp: save.xp + (result === 'completed' ? quest.xp : 0),
      coins: save.coins + coins,
      history: [{ title: quest.title, kind: quest.kind, npcName: npc.name, result, coins, at: Date.now() }, ...save.history].slice(0, 30),
      memory,
    }
    persist(next)
    g.current.quest = null; g.current.timeLeft = 0
    if (result === 'completed') {
      g.current.rep = clamp(g.current.rep + 6, 0, 100); beep(880, 0.15)
      showToast(`✓ ${quest.title} complete — +${quest.xp} XP, +${quest.coins} coins. ${npc.thanks}`, 5400)
      if (levelForXp(next.xp) >= WIN.level || next.coins >= WIN.coins) setScreen('win')
    } else if (result === 'failed') {
      g.current.rep = clamp(g.current.rep - 8, 0, 100); beep(220, 0.2)
      showToast(`✗ Time up on ${quest.title}. ${npc.annoyed}`, 5400)
    } else {
      g.current.rep = clamp(g.current.rep - 3, 0, 100)
      showToast(`${npc.name} shrugs. "Another fixer, then."`)
    }
  }

  const acceptOffer = () => {
    if (!offer) return
    g.current.quest = offer.quest; g.current.objIdx = 0
    g.current.timeLeft = offer.quest.timeLimitSec
    g.current.heat = clamp(g.current.heat + offer.quest.heat, 0, 5)
    setOffer(null); beep(660)
    showToast(`▶ ${offer.quest.title} — ${offer.quest.objectives[0].label}`, 4200)
  }

  const geminiFlavour = async () => {
    if (!offer || !geminiKey.trim()) return
    setAiBusy(true)
    try {
      localStorage.setItem('solmara-gemini-key', geminiKey.trim())
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey.trim())}`,
        {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Rewrite this game quest briefing in 2 vivid sentences, spoken by ${offer.npc.name}, a ${offer.npc.role} (${offer.npc.personality}) in the fictional coastal city Solmara. Quest: ${offer.quest.title}. ${offer.quest.story} Objectives: ${offer.quest.objectives.map((o) => o.label).join('; ')}. No real brands, no GTA references.` }] }],
          }),
        },
      )
      const data = await res.json()
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined
      if (!text) throw new Error('empty')
      setOffer({ ...offer, quest: { ...offer.quest, briefing: text.trim(), source: 'gemini-flavour' } })
      showToast('✨ Briefing rewritten by Gemini (your key). Gameplay still runs on the local engine.', 5400)
    } catch {
      showToast('Gemini call failed — local engine briefing kept. The game never depends on it.', 5400)
    } finally { setAiBusy(false) }
  }

  const restart = () => {
    Object.assign(g.current, { px: 420, py: 1240, speed: 0, health: 100, heat: 0, quest: null, timeLeft: 0 })
    setOffer(null); setScreen('play')
  }

  const openOfferRef = useRef(openOffer); openOfferRef.current = openOffer
  const finishRef = useRef(finishQuest); finishRef.current = finishQuest
  const beepRef = useRef(beep); beepRef.current = beep
  const toastRef = useRef(showToast); toastRef.current = showToast

  useEffect(() => {
    const st = g.current
    if (!st.cars.length) {
      const r = rng(7); const colors = ['#f87171', '#60a5fa', '#fbbf24', '#a78bfa', '#34d399', '#f472b6']
      for (let i = 0; i < 16; i++) {
        const axis = r() < 0.5 ? 'h' : 'v'; const dir = (r() < 0.5 ? 1 : -1) as 1 | -1
        st.cars.push({
          axis, dir, color: colors[i % colors.length],
          x: axis === 'v' ? ROADS_X[Math.floor(r() * ROADS_X.length)] + dir * 22 : r() * WORLD.w,
          y: axis === 'h' ? ROADS_Y[Math.floor(r() * ROADS_Y.length)] + dir * 22 : r() * 1400,
          angle: axis === 'h' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2),
          speed: 90 + r() * 90,
        })
      }
      // Fixed, well-separated homes (Mira at the ferry, Sana at the clinic,
      // etc.) so spawn labels/prompts never stack on top of each other.
      st.walkers = NPCS.map((def) => ({
        def, x: def.homeX, y: def.homeY, tx: def.homeX, ty: def.homeY, wait: r() * 3,
      }))
    }

    const down = (e: KeyboardEvent) => {
      st.keys.add(e.key.toLowerCase())
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault()
      if (e.key.toLowerCase() === 'e' && st.screen === 'play') {
        const near = [...st.walkers].sort((a, b) => dist(st.px, st.py, a.x, a.y) - dist(st.px, st.py, b.x, b.y))[0]
        const nearInRange = near && dist(st.px, st.py, near.x, near.y) < 70 ? near : undefined
        if (nearInRange && !st.quest) openOfferRef.current(nearInRange.def)
      }
      if (e.key.toLowerCase() === 'p' || e.key === 'Escape') {
        if (st.screen === 'play') setScreen('help'); else if (st.screen === 'help') setScreen('play')
      }
    }
    const up = (e: KeyboardEvent) => st.keys.delete(e.key.toLowerCase())
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)

    let raf = 0; let last = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const canvas = canvasRef.current; if (!canvas) return
      const ctx = canvas.getContext('2d'); if (!ctx) return
      const vw = canvas.clientWidth; const vh = canvas.clientHeight
      canvas.width = vw * devicePixelRatio; canvas.height = vh * devicePixelRatio
      const playing = st.screen === 'play'

      if (playing) {
        const k = st.keys
        const accel = (k.has('w') || k.has('arrowup') ? 340 : 0) + (k.has('s') || k.has('arrowdown') ? -220 : 0)
        const steer = (k.has('a') || k.has('arrowleft') ? -1 : 0) + (k.has('d') || k.has('arrowright') ? 1 : 0)
        const maxSpeed = st.difficulty === 'Hard' ? 430 : 390
        st.speed = clamp(st.speed + accel * dt, -130, maxSpeed)
        if (!accel) st.speed *= Math.pow(0.35, dt)
        if (k.has(' ')) st.speed *= Math.pow(0.02, dt)
        st.angle += steer * 2.6 * dt * clamp(Math.abs(st.speed) / 160, 0, 1) * (st.speed < 0 ? -1 : 1)
        let nx = clamp(st.px + Math.cos(st.angle) * st.speed * dt, 30, WORLD.w - 30)
        let ny = clamp(st.py + Math.sin(st.angle) * st.speed * dt, 30, 1440)
        for (const b of BUILDINGS) {
          if (nx > b.x - 14 && nx < b.x + b.w + 14 && ny > b.y - 14 && ny < b.y + b.h + 14) {
            if (Math.abs(st.speed) > 260) st.health -= 6
            st.speed *= 0.25; nx = st.px; ny = st.py; break
          }
        }
        st.px = nx; st.py = ny
        st.hitCooldown = Math.max(0, st.hitCooldown - dt)

        for (const c of st.cars) {
          if (c.axis === 'h') { c.x += c.dir * c.speed * dt; if (c.x < -60) c.x = WORLD.w + 60; if (c.x > WORLD.w + 60) c.x = -60 }
          else { c.y += c.dir * c.speed * dt; if (c.y < -60) c.y = 1460; if (c.y > 1460) c.y = -60 }
          if (st.hitCooldown === 0 && dist(st.px, st.py, c.x, c.y) < 34 && Math.abs(st.speed) > 60) {
            st.health -= 9; st.speed *= 0.3; st.hitCooldown = 1.2
            st.heat = clamp(st.heat + 1, 0, 5); beepRef.current(180, 0.15)
            toastRef.current('💥 Crash! Heat +1. The city patrol noticed.', 3000)
          }
        }
        for (const w of st.walkers) {
          w.wait -= dt
          if (w.wait <= 0 && dist(w.x, w.y, w.tx, w.ty) < 12) {
            w.tx = clamp(w.def.homeX + (Math.random() - 0.5) * 300, 60, WORLD.w - 60)
            w.ty = clamp(w.def.homeY + (Math.random() - 0.5) * 220, 60, 1400)
            w.wait = 2 + Math.random() * 4
          }
          const dd = dist(w.x, w.y, w.tx, w.ty)
          if (dd > 8) { w.x += ((w.tx - w.x) / dd) * 42 * dt; w.y += ((w.ty - w.y) / dd) * 42 * dt }
        }
        st.heatTimer += dt
        if (st.heatTimer > 14) { st.heatTimer = 0; st.heat = Math.max(0, st.heat - 1) }
        const p = st.patrol
        if (st.heat >= 2) {
          const dd = dist(p.x, p.y, st.px, st.py) || 1
          p.angle = Math.atan2(st.py - p.y, st.px - p.x)
          const ps = st.heat >= 4 ? 330 : 265
          p.x += ((st.px - p.x) / dd) * ps * dt; p.y += ((st.py - p.y) / dd) * ps * dt
          if (dd < 40 && st.heat >= 3) { setScreen('over'); toastRef.current('🚔 Busted by the Solmara patrol.') }
        } else { p.x += Math.cos(now / 4000) * 30 * dt; p.y += Math.sin(now / 5000) * 30 * dt }

        if (st.quest) {
          st.timeLeft -= dt
          const obj = st.quest.objectives[st.objIdx]
          if (obj && dist(st.px, st.py, obj.x, obj.y) < 55) {
            st.objIdx++; beepRef.current(990)
            if (st.objIdx >= st.quest.objectives.length) finishRef.current('completed', st.quest)
            else toastRef.current(`✓ ${obj.label} — next: ${st.quest.objectives[st.objIdx].label}`, 3600)
          } else if (st.timeLeft <= 0) finishRef.current('failed', st.quest)
        }
        if (st.health <= 0) { st.health = 0; setScreen('over'); toastRef.current('🏥 Your scooter is wrecked. The clinic patches you up — try again.') }
      }

      const camX = clamp(st.px - vw / 2, 0, Math.max(0, WORLD.w - vw))
      const camY = clamp(st.py - vh / 2, 0, Math.max(0, WORLD.h - vh))
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
      ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, vw, vh)
      ctx.save(); ctx.translate(-camX, -camY)
      ctx.fillStyle = '#111836'; ctx.fillRect(0, 0, WORLD.w, WORLD.h)
      for (const d of DISTRICTS) {
        const grad = ctx.createRadialGradient(d.x, d.y, 40, d.x, d.y, 430)
        grad.addColorStop(0, d.color + '33'); grad.addColorStop(1, 'transparent')
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(d.x, d.y, 430, 0, 7); ctx.fill()
        ctx.fillStyle = d.color; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center'
        ctx.fillText(d.name.toUpperCase(), d.x, d.y - 190)
      }
      ctx.fillStyle = '#0e3a5c'; ctx.fillRect(0, 1460, WORLD.w, 140)
      ctx.fillStyle = '#e7d8a8'; ctx.fillRect(0, 1442, WORLD.w, 18)
      ctx.fillStyle = '#7dd3fc'; ctx.font = '20px system-ui'; ctx.fillText('🌊 Solmara Bay', 1200, 1540)
      ctx.fillStyle = '#232a45'
      for (const x of ROADS_X) ctx.fillRect(x - 34, 0, 68, 1460)
      for (const y of ROADS_Y) ctx.fillRect(0, y - 34, WORLD.w, 68)
      ctx.strokeStyle = '#fbbf2455'; ctx.setLineDash([18, 16]); ctx.lineWidth = 3
      for (const x of ROADS_X) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1460); ctx.stroke() }
      for (const y of ROADS_Y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.w, y); ctx.stroke() }
      ctx.setLineDash([])
      for (const b of BUILDINGS) {
        ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.w, b.h)
        ctx.fillStyle = '#fde68a66'
        for (let wx = b.x + 8; wx < b.x + b.w - 8; wx += 16)
          for (let wy = b.y + 8; wy < b.y + b.h - 8; wy += 16)
            if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 6, 8)
      }
      ctx.textAlign = 'center'
      for (const l of LANDMARKS) {
        ctx.font = '30px system-ui'; ctx.fillText(l.icon, l.x, l.y)
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 15px system-ui'; ctx.fillText(l.name, l.x, l.y + 26)
      }
      if (st.quest) {
        const o = st.quest.objectives[st.objIdx]
        if (o) {
          const pulse = 34 + Math.sin(now / 220) * 10
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4
          ctx.beginPath(); ctx.arc(o.x, o.y, pulse, 0, 7); ctx.stroke()
          ctx.font = '36px system-ui'; ctx.fillText(o.icon, o.x, o.y - 52)
        }
      }
      const nearestWalker = [...st.walkers].sort((a, b) => dist(st.px, st.py, a.x, a.y) - dist(st.px, st.py, b.x, b.y))[0]
      for (const w of st.walkers) {
        ctx.fillStyle = w.def.color; ctx.beginPath(); ctx.arc(w.x, w.y, 13, 0, 7); ctx.fill()
        ctx.fillStyle = '#0b1026'; ctx.font = 'bold 13px system-ui'; ctx.fillText(w.def.name[0], w.x, w.y + 5)
        // Only the nearest NPC gets a name/prompt, so labels can never double up.
        if (w === nearestWalker && dist(st.px, st.py, w.x, w.y) < 190) {
          ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui'
          ctx.fillText(`${w.def.name} · ${w.def.role}`, w.x, w.y - 24)
          if (!st.quest && dist(st.px, st.py, w.x, w.y) < 70) { ctx.fillStyle = '#fbbf24'; ctx.fillText('Press E to talk', w.x, w.y - 44) }
        }
      }
      const drawCar = (x: number, y: number, angle: number, color: string, label?: string) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle)
        ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 7); ctx.fill()
        ctx.fillStyle = '#0f172a'; ctx.fillRect(-8, -9, 16, 18)
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(20, -10, 5, 6); ctx.fillRect(20, 4, 5, 6)
        ctx.restore()
        if (label) { ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.fillText(label, x, y - 22) }
      }
      for (const c of st.cars) drawCar(c.x, c.y, c.angle, c.color)
      drawCar(st.patrol.x, st.patrol.y, st.patrol.angle, st.heat >= 2 ? '#ef4444' : '#64748b', 'PATROL')
      ctx.save(); ctx.translate(st.px, st.py); ctx.rotate(st.angle)
      ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.roundRect(-20, -9, 42, 18, 9); ctx.fill()
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(-2, 0, 8, 0, 7); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(20, 0, 4, 0, 7); ctx.fill()
      ctx.restore()
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui'; ctx.fillText('YOU', st.px, st.py - 24)
      ctx.restore()

      const mw = 190; const mh = mw * WORLD.h / WORLD.w; const mx = vw - mw - 14; const my = 14
      ctx.fillStyle = '#0b1026dd'; ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fill()
      ctx.strokeStyle = '#22d3ee66'; ctx.stroke()
      const sx = (x: number) => mx + (x / WORLD.w) * mw; const sy = (y: number) => my + (y / WORLD.h) * mh
      ctx.fillStyle = '#0e3a5c'; ctx.fillRect(mx, sy(1460), mw, mh - (sy(1460) - my))
      for (const d of DISTRICTS) { ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(sx(d.x), sy(d.y), 4, 0, 7); ctx.fill() }
      for (const w of st.walkers) { ctx.fillStyle = '#fff'; ctx.fillRect(sx(w.x) - 2, sy(w.y) - 2, 4, 4) }
      if (st.quest) {
        const o = st.quest.objectives[st.objIdx]
        if (o) { ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(sx(o.x), sy(o.y), 6, 0, 7); ctx.fill() }
      }
      ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(sx(st.px), sy(st.py), 5, 0, 7); ctx.fill()
      ctx.strokeStyle = '#fff'; ctx.stroke()

      st.frame++
      if (st.frame % 6 === 0) {
        const near = [...st.walkers].sort((a, b) => dist(st.px, st.py, a.x, a.y) - dist(st.px, st.py, b.x, b.y))[0]
        const nearInRange = near && dist(st.px, st.py, near.x, near.y) < 70 ? near : undefined
        const dNear = [...DISTRICTS].sort((a, b) => dist(st.px, st.py, a.x, a.y) - dist(st.px, st.py, b.x, b.y))[0]
        setHud({
          speed: Math.round(Math.abs(st.speed) * 0.36), health: Math.round(st.health), heat: st.heat,
          rep: Math.round(st.rep), timeLeft: Math.max(0, Math.ceil(st.timeLeft)),
          objective: st.quest ? `${st.quest.objectives[st.objIdx]?.icon ?? ''} ${st.quest.objectives[st.objIdx]?.label ?? ''} (${st.objIdx + 1}/${st.quest.objectives.length})` : '',
          nearNpc: nearInRange ? nearInRange.def.name : '', district: dNear.name,
        })
      }
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  useEffect(() => {
    if (new URLSearchParams(location.search).has('offer')) {
      const t = setTimeout(() => openOfferRef.current(NPCS[1]), 600)
      return () => clearTimeout(t)
    }
  }, [])

  const touch = (key: string, on: boolean) => { if (on) g.current.keys.add(key); else g.current.keys.delete(key) }

  return (
    <div className="min-h-screen bg-[#0b1026] text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/20 px-4 py-3">
        <div>
          <h1 className="text-2xl font-black tracking-[0.25em] text-cyan-300">SOLMARA</h1>
          <p className="text-xs text-slate-400">Living-city side quests · by Muhammad Hateem Hussain · HACK CITY entry</p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <span>⭐ Level <b className="text-amber-300">{level}</b></span>
          <span>XP <b className="text-cyan-300">{save.xp}</b></span>
          <span>🪙 <b className="text-amber-300">{save.coins}</b></span>
          <span>❤️ {hud.health}</span>
          <span>🔥 Heat {'★'.repeat(hud.heat)}{'☆'.repeat(5 - hud.heat)}</span>
          <span>🤝 Rep {hud.rep}</span>
          <button onClick={() => setMuted(!muted)} className="rounded border border-slate-600 px-2">{muted ? '🔇' : '🔊'}</button>
          <button onClick={() => setScreen(screen === 'help' ? 'play' : 'help')} className="rounded border border-slate-600 px-2">? Help / Pause</button>
        </div>
      </header>

      <div className="relative">
        <canvas ref={canvasRef} className="block h-[68vh] w-full" />
        {hud.objective && (
          <div className="absolute left-3 top-3 max-w-sm rounded-xl bg-black/70 px-4 py-3 backdrop-blur">
            <div className="text-xs uppercase tracking-widest text-amber-300">Active quest · ⏱ {hud.timeLeft}s</div>
            <div className="font-bold">{hud.objective}</div>
            <div className="text-xs text-slate-400">Follow the gold beacon on the minimap.</div>
          </div>
        )}
        <div className="absolute bottom-3 left-3 rounded-lg bg-black/60 px-3 py-1 text-sm">
          📍 {hud.district} · 🏎 {hud.speed} km/h {hud.nearNpc && <>· 💬 {hud.nearNpc} nearby — press <b>E</b></>}
        </div>
        {toast && <div className="absolute bottom-14 left-1/2 w-[92%] max-w-xl -translate-x-1/2 rounded-xl bg-cyan-400 px-4 py-3 text-center font-bold text-slate-950 shadow-xl">{toast}</div>}

        {screen === 'menu' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4">
            <div className="max-w-lg rounded-2xl border border-cyan-400/40 bg-[#141b3d] p-6 text-center">
              <h2 className="text-3xl font-black text-cyan-300">Welcome to SOLMARA 🌅</h2>
              <p className="mt-2 text-slate-300">A fictional coastal city that never sleeps. Ride your scooter, talk to living NPCs who <b>remember you</b>, and run dynamic side quests — deliveries, races, rescues, treasure hunts.</p>
              <p className="mt-2 text-sm text-slate-400">Goal: reach <b>Level {WIN.level}</b> or <b>{WIN.coins} coins</b>. Avoid crashes and the patrol when heat is high.</p>
              <div className="mt-4 flex justify-center gap-2">
                {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
                  <button key={d} onClick={() => setDifficulty(d)} className={`rounded-full border px-4 py-1 ${difficulty === d ? 'border-amber-300 bg-amber-400/20 text-amber-200' : 'border-slate-600'}`}>{d}</button>
                ))}
              </div>
              <button onClick={() => setScreen('play')} className="mt-5 rounded-xl bg-cyan-400 px-8 py-3 text-lg font-black text-slate-950 hover:bg-cyan-300">▶ Start riding</button>
              <p className="mt-3 text-xs text-slate-500">WASD / arrows to ride · E talk · Space brake · P pause. Works offline, no key needed.</p>
            </div>
          </div>
        )}

        {screen === 'help' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4">
            <div className="max-w-lg rounded-2xl border border-slate-600 bg-[#141b3d] p-6">
              <h2 className="text-2xl font-black">How to play</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-300">
                <li><b>WASD / arrows</b> ride, <b>Space</b> brake, <b>E</b> talk to an NPC, <b>P</b> pause.</li>
                <li>NPCs offer quests. <b>Accept, refuse or re-roll</b> — they remember all three.</li>
                <li>Follow the gold beacon before the timer ends for XP + coins.</li>
                <li>Crashes raise <b>heat</b>; at heat 3+ the patrol can bust you. Heat cools over time.</li>
                <li>Win at Level {WIN.level} or {WIN.coins} coins. Lose if health hits 0 or you are busted.</li>
              </ul>
              <p className="mt-3 rounded bg-black/30 p-3 text-xs text-slate-400">
                Honest AI note: quests and NPC memory run on a deterministic <b>local engine</b> in your browser — fully offline, no fake “live AI”.
                Optionally paste your own Gemini key below to re-write quest briefings; the key stays in your browser.
              </p>
              <input value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} placeholder="Optional: your Gemini API key (browser-only)"
                className="mt-3 w-full rounded border border-slate-600 bg-black/40 px-3 py-2 text-sm" />
              <button onClick={() => setScreen('play')} className="mt-4 w-full rounded-xl bg-cyan-400 py-2 font-black text-slate-950">Resume</button>
            </div>
          </div>
        )}

        {(screen === 'over' || screen === 'win') && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/65 p-4">
            <div className="max-w-md rounded-2xl border border-amber-300/50 bg-[#141b3d] p-6 text-center">
              <h2 className="text-3xl font-black">{screen === 'win' ? '🏆 Legend of Solmara!' : '🌧 Shift over'}</h2>
              <p className="mt-2 text-slate-300">{screen === 'win'
                ? `Level ${level}, ${save.coins} coins — the city knows your name, fixer.`
                : 'The city forgives. Your XP, coins and NPC memories are saved.'}</p>
              <button onClick={restart} className="mt-5 rounded-xl bg-cyan-400 px-8 py-3 font-black text-slate-950">↻ Ride again</button>
              {screen === 'win' && <button onClick={() => setScreen('play')} className="ml-2 mt-5 rounded-xl border border-slate-500 px-6 py-3 font-bold">Free roam</button>}
            </div>
          </div>
        )}

        {offer && screen === 'play' && (
          <div className="absolute bottom-3 right-3 w-[94%] max-w-md rounded-2xl border border-amber-300/50 bg-[#141b3df2] p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full text-lg font-black text-slate-950" style={{ background: offer.npc.color }}>{offer.npc.name[0]}</span>
              <div>
                <div className="font-black">{offer.npc.name}</div>
                <div className="text-xs text-slate-400">{offer.npc.role} · {offer.npc.personality}</div>
              </div>
              <span className="ml-auto rounded-full bg-black/40 px-2 py-1 text-[11px] text-cyan-200">
                {offer.quest.source === 'gemini-flavour' ? '✨ Gemini flavour' : '⚙ Local engine'}
              </span>
            </div>
            <p className="mt-2 text-sm italic text-cyan-100">“{npcMoodLine(offer.npc, save.memory[offer.npc.id])}”</p>
            <h3 className="mt-3 text-lg font-black text-amber-200">{offer.quest.kind} · {offer.quest.title}</h3>
            <p className="text-sm text-slate-300">{offer.quest.story}</p>
            <p className="mt-1 text-sm italic text-slate-400">“{offer.quest.briefing}”</p>
            <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-sm">
              {offer.quest.objectives.map((o) => <li key={o.label}>{o.icon} {o.label}</li>)}
            </ol>
            <p className="mt-2 text-sm text-slate-400">⏱ {offer.quest.timeLimitSec}s · +{offer.quest.xp} XP · +{offer.quest.coins} 🪙 · {offer.quest.difficulty}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={acceptOffer} className="rounded-lg bg-emerald-400 px-5 py-2 font-black text-slate-950">Accept</button>
              <button onClick={() => openOffer(offer.npc)} className="rounded-lg border border-slate-500 px-4 py-2 font-bold">🎲 Re-roll</button>
              <button onClick={() => { finishQuest('refused', offer.quest); setOffer(null) }} className="rounded-lg border border-rose-400/60 px-4 py-2 font-bold text-rose-300">Refuse</button>
              {geminiKey && offer.quest.source === 'local-engine' && (
                <button disabled={aiBusy} onClick={geminiFlavour} className="rounded-lg border border-violet-400/60 px-4 py-2 font-bold text-violet-300 disabled:opacity-50">
                  {aiBusy ? 'Asking Gemini…' : '✨ Gemini flavour'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-2 sm:hidden">
        <div className="flex gap-2">
          {([['a', '◀'], ['w', '▲'], ['s', '▼'], ['d', '▶']] as const).map(([k, label]) => (
            <button key={k} className="h-12 w-12 rounded-full bg-slate-700 text-lg font-black"
              onTouchStart={() => touch(k, true)} onTouchEnd={() => touch(k, false)}
              onMouseDown={() => touch(k, true)} onMouseUp={() => touch(k, false)}>{label}</button>
          ))}
        </div>
        <button className="h-12 rounded-full bg-amber-400 px-5 font-black text-slate-950"
          onClick={() => { const near = g.current.walkers.find((w) => dist(g.current.px, g.current.py, w.x, w.y) < 70); if (near && !g.current.quest) openOffer(near.def) }}>
          💬 Talk
        </button>
      </div>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5 md:grid-cols-3">
        <section className="rounded-2xl border border-slate-700 bg-[#141b3d] p-4">
          <h2 className="font-black text-cyan-300">🧭 Districts & NPCs</h2>
          <ul className="mt-2 space-y-2 text-sm text-slate-300">
            {DISTRICTS.map((d) => (
              <li key={d.id}><b style={{ color: d.color }}>{d.name}</b> — {d.vibe}
                <div className="text-xs text-slate-500">{NPCS.filter((n) => n.districtId === d.id).map((n) => `${n.name} (${n.role})`).join(' · ')}</div>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-slate-700 bg-[#141b3d] p-4">
          <h2 className="font-black text-amber-300">📜 Quest history</h2>
          {save.history.length === 0
            ? <p className="mt-2 text-sm text-slate-500">No quests yet. Ride to an NPC and press E — the city is waiting.</p>
            : <ul className="mt-2 space-y-1 text-sm text-slate-300">
                {save.history.slice(0, 9).map((h, i) => (
                  <li key={i}>{h.result === 'completed' ? '✓' : h.result === 'failed' ? '✗' : '↩'} {h.title} <span className="text-slate-500">· {h.kind} · {h.npcName}{h.coins ? ` · +${h.coins}🪙` : ''}</span></li>
                ))}
              </ul>}
          <button onClick={() => { persist({ xp: 0, coins: 120, history: [], memory: {} }); restart() }}
            className="mt-3 rounded border border-slate-600 px-3 py-1 text-xs text-slate-400">Reset saved progress</button>
        </section>
        <section className="rounded-2xl border border-slate-700 bg-[#141b3d] p-4">
          <h2 className="font-black text-violet-300">🤖 How the “AI” works — honestly</h2>
          <p className="mt-2 text-sm text-slate-300">
            A deterministic <b>local quest engine</b> generates missions from your history, and every NPC keeps a
            memory of help, refusals and failures — so the city reacts to <i>you</i>. It runs offline with no key.
            Paste your own Gemini key in Help to optionally re-write briefings with a real LLM.
          </p>
          <div className="mt-3 flex gap-2">
            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
              <button key={d} onClick={() => setDifficulty(d)} className={`rounded-full border px-3 py-1 text-sm ${difficulty === d ? 'border-amber-300 bg-amber-400/20 text-amber-200' : 'border-slate-600'}`}>{d}</button>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-700/50 px-4 py-4 text-center text-xs text-slate-500">
        SOLMARA is original fiction by Muhammad Hateem Hussain for HACK CITY (Hack2Skill).
        Not affiliated with Rockstar Games or Take-Two Interactive. No GTA assets are used.
      </footer>
    </div>
  )
}
