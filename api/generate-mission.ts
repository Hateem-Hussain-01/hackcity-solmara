// SOLMARA — /api/generate-mission (Vercel serverless function).
//
// TODO — BUILD DAY, 16 Jan 2027:
//   1. Set GEMINI_API_KEY in the Vercel project env vars (never commit it).
//   2. Implement the Gemini call with structured JSON output matching the
//      Mission shape in src/types.ts (title, storyline, objectives[3-5],
//      timeLimitMin, xp, coins, questGiver id, briefing).
//   3. Pass the player's mission history in the prompt so new missions are
//      personalised (a listed bonus challenge of the problem statement).
//   4. Validate the JSON against the schema; on ANY failure, return
//      { ok: false, error } and let the frontend fall back to the local
//      template generator in src/lib/fallbackGenerator.ts — the demo must
//      never die because the API is down.
//
// Until then this stub answers 501 so the scaffold's local generator path
// is exercised instead.

export default function handler(_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) {
  res.status(501).json({
    ok: false,
    error: 'generate-mission is a stub until build day (16 Jan 2027). Use the local fallback generator.',
  })
}
