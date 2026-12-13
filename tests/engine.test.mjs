import assert from 'node:assert'
import { NPCS, LANDMARKS, DISTRICTS, generateQuest, npcMoodLine, levelForXp } from '../src/game/engine.ts'

assert.equal(NPCS.length, 8)
assert.equal(DISTRICTS.length, 5)
assert.ok(LANDMARKS.length >= 10)
for (const diff of ['Easy', 'Medium', 'Hard']) {
  for (let seed = 1; seed <= 40; seed++) {
    const q = generateQuest({ seed, npc: NPCS[seed % NPCS.length], difficulty: diff, history: [], memory: undefined })
    assert.ok(q.objectives.length >= 2, 'objectives')
    assert.ok(q.timeLimitSec >= 35, 'time')
    assert.ok(q.xp > 0 && q.coins > 0, 'rewards')
    assert.equal(q.source, 'local-engine')
    for (const o of q.objectives) assert.ok(o.x >= 0 && o.x <= 2400 && o.y >= 0 && o.y <= 1600)
  }
}
// Deterministic: same seed -> same quest
const a = generateQuest({ seed: 123, npc: NPCS[0], difficulty: 'Medium', history: [], memory: undefined })
const b = generateQuest({ seed: 123, npc: NPCS[0], difficulty: 'Medium', history: [], memory: undefined })
assert.deepEqual(a, b)
// NPC memory changes dialogue + trusted bonus
assert.match(npcMoodLine(NPCS[0], { met: 4, helped: 3, refused: 0, failed: 0 }), /trusts you/)
assert.match(npcMoodLine(NPCS[0], { met: 2, helped: 0, refused: 2, failed: 0 }), /turned me down/)
assert.equal(levelForXp(0), 1)
assert.ok(levelForXp(5000) >= 5)
console.log('engine tests: ALL PASS')
