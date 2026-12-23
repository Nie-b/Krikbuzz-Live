// Mathematically consistent sample match data used ONLY when the live Express/MongoDB
// server is unreachable. All numbers reconcile across scoreboard, balls, over strip, and recap.

export const PREDICTION_BUCKETS = [
  {
    id: '0-5',
    label: '0–5 RUNS',
    shortLabel: '0–5',
    tag: 'TIGHT OVER',
    description: 'Dot-heavy pressure or a wicket slowing the scoring.',
  },
  {
    id: '6-10',
    label: '6–10 RUNS',
    shortLabel: '6–10',
    tag: 'BALANCED OVER',
    description: 'Steady rotation with one boundary in the over.',
  },
  {
    id: '11+',
    label: '11+ RUNS',
    shortLabel: '11+',
    tag: 'HIGH MOMENTUM',
    description: 'Multiple boundaries or a maximum cleared over the ropes.',
  },
];

export const SAMPLE_SCORE = {
  matchId: 'demo',
  innings: 14,
  runs: 164,
  wickets: 7,
  overs: '14.3',
  legalBalls: 87,
  runRate: 11.31,
  target: 232,
  previousInnings: 13,
  previousScore: '231/2',
  previousTopBatter: 'Kohli',
  previousTopScore: 175,
  previousFours: 18,
  previousSixes: 7,
  striker: {
    name: 'Surya',
    runs: 44,
    balls: 19,
    strikeRate: 231.58,
  },
  bowler: {
    name: 'Starc',
    overs: '2.3',
    maidens: 0,
    runsConceded: 34,
    wickets: 2,
    economy: 13.6,
  },
  // Over 14 (0-indexed) is in progress (14.1, 14.2, 14.3 bowled); next open prediction is Over 16 (index 15).
  seq: 90,
  predictOver: 15,
};

// Reconciled ball-by-ball feed (newest shown last in array, reversed for UI display)
export const SAMPLE_BALLS = [
  {
    seq: 65,
    innings: 14,
    over: 10,
    legal: true,
    batter: 'Jadeja',
    bowler: 'Hazlewood',
    runs: 0,
    extra: null,
    wicket: true,
    total: 118,
    wkts: 7,
    overs: '11.0',
    commentary:
      'OUT! Sharp seam movement catches the outside edge and the keeper completes a clean low catch.',
  },
  {
    seq: 69,
    innings: 14,
    over: 11,
    legal: true,
    batter: 'Surya',
    bowler: 'Hazlewood',
    runs: 2,
    extra: null,
    wicket: false,
    total: 127,
    wkts: 7,
    overs: '11.4',
    commentary:
      'Hazlewood to Surya: Worked neatly behind square leg for a brisk couple.',
  },
  {
    seq: 70,
    innings: 14,
    over: 11,
    legal: false,
    batter: 'Surya',
    bowler: 'Hazlewood',
    runs: 1,
    extra: 'wd',
    wicket: false,
    total: 128,
    wkts: 7,
    overs: '11.4',
    commentary:
      'Wide from Hazlewood, drifting past leg stump. One extra run added.',
  },
  {
    seq: 71,
    innings: 14,
    over: 11,
    legal: false,
    batter: 'Surya',
    bowler: 'Hazlewood',
    runs: 2,
    extra: 'nb',
    wicket: false,
    total: 130,
    wkts: 7,
    overs: '11.4',
    commentary:
      'No ball from Hazlewood for overstepping; batters sneak an extra single. Two added.',
  },
  {
    seq: 87,
    innings: 14,
    over: 13,
    legal: true,
    batter: 'Surya',
    bowler: 'Cummins',
    runs: 2,
    extra: null,
    wicket: false,
    total: 151,
    wkts: 7,
    overs: '14.0',
    commentary:
      'Cummins to Surya: Punched into the gap at deep cover, completes two to close Over 14 on 151/7.',
  },
  {
    seq: 88,
    innings: 14,
    over: 14,
    legal: true,
    batter: 'Surya',
    bowler: 'Starc',
    runs: 4,
    extra: null,
    wicket: false,
    total: 155,
    wkts: 7,
    overs: '14.1',
    commentary:
      'FOUR! Starc to Surya: Pierces the gap between point and cover-point with razor-sharp timing.',
  },
  {
    seq: 89,
    innings: 14,
    over: 14,
    legal: true,
    batter: 'Surya',
    bowler: 'Starc',
    runs: 6,
    extra: null,
    wicket: false,
    total: 161,
    wkts: 7,
    overs: '14.2',
    commentary:
      'SIX! Starc to Surya: Clean whip over deep backward square! Picked the length early and sent it high into the second tier.',
  },
  {
    seq: 90,
    innings: 14,
    over: 14,
    legal: true,
    batter: 'Surya',
    bowler: 'Starc',
    runs: 3,
    extra: null,
    wicket: false,
    total: 164,
    wkts: 7,
    overs: '14.3',
    commentary:
      'Starc to Surya: Driven firmly through extra cover, deep fielder cuts it off inside the rope as they sprint back for three.',
    insight:
      "Over 15 stands at 13 runs from 3 legal balls (4, 6, 3), pushing Surya to 44 off 19 balls.",
  },
];

export const SAMPLE_SUMMARIES = [
  {
    innings: 13,
    runs: 231,
    wickets: 2,
    fours: 18,
    sixes: 7,
    topBatter: 'Kohli · 175',
    topBowler: 'Bumrah · 2/28 (4.0)',
    topBowlerEcon: '7.00',
    highlights: [
      'Innings 13 closed on a commanding 231/2 after accelerating through the final five overs.',
      "Kohli top-scored with 175, controlling 75.8% of the team's total runs with surgical placement.",
      '18 fours and 7 sixes were hit — 114 runs in boundaries across a 20-over display.',
    ],
  },
];

// Dynamically ranked leaderboard (7 entries so ranks #04-#07 are all accurate and complete)
const RAW_LEADERBOARD = [
  { userId: 'u1', name: 'R.SHARMA_FAN', points: 148, predictions: 22 },
  { userId: 'u2', name: 'CRICKET_MIND', points: 132, predictions: 20 },
  { userId: 'u3', name: 'ARJUN_M', points: 119, predictions: 18, isDemoUser: true },
  { userId: 'u4', name: 'SURYA_FANCLUB', points: 104, predictions: 17 },
  { userId: 'u5', name: 'YORKER_KING', points: 96, predictions: 16 },
  { userId: 'u6', name: 'MEERA_CRICKET', points: 88, predictions: 15 },
  { userId: 'u7', name: 'COVER_DRIVE', points: 81, predictions: 14 },
];

export const SAMPLE_LEADERBOARD = [...RAW_LEADERBOARD]
  .sort((a, b) => b.points - a.points)
  .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

export const SAMPLE_CHAT = [
  {
    name: 'VIKRAM_99',
    text: 'That 14.2 six off Starc was pure timing!',
    at: '2026-12-23T21:31:00+05:30',
  },
  {
    name: 'ANANYA_C',
    text: 'Locking 6–10 runs for Over 16. Think Starc pulls the length back.',
    at: '2026-12-23T21:31:30+05:30',
  },
  {
    name: 'ROHIT_BLR',
    text: 'Chasing 232 is still alive if Surya stays till the 18th.',
    at: '2026-12-23T21:32:00+05:30',
  },
];

export const PRESET_QUESTIONS = [
  'Who is dominating this innings?',
  'What is the current run rate?',
  'Who has scored the most boundaries?',
];

/**
 * Deterministic local match-data lookup used ONLY when the backend AI service
 * is offline. Clearly labeled in the UI as offline data lookup, never as live AI.
 */
export function localMatchDataLookup(question, score, balls, summaries) {
  const q = String(question || '').toLowerCase();
  const s = score || SAMPLE_SCORE;
  const sum = (summaries && summaries[0]) || SAMPLE_SUMMARIES[0];

  if (/top scorer|dominat|most runs|highest|surya|kohli/.test(q)) {
    return `Current match record: In Innings ${sum.innings}, ${sum.topBatter} anchored the ${sum.runs}/${sum.wickets} total. In live Innings ${s.innings}, ${SAMPLE_SCORE.striker.name} is striking at ${SAMPLE_SCORE.striker.strikeRate.toFixed(1)} (${SAMPLE_SCORE.striker.runs} off ${SAMPLE_SCORE.striker.balls} balls).`;
  }
  if (/run rate|crr|required|rrr|chase|target|score|overs/.test(q)) {
    const ballsLeft = Math.max(0, 120 - (s.legalBalls || parseOversToBalls(s.overs)));
    const target = s.target || sum.runs + 1;
    const needed = Math.max(0, target - s.runs);
    const req = ballsLeft > 0 ? ((needed * 6) / ballsLeft).toFixed(2) : '0.00';
    return `Innings ${s.innings}: ${s.runs}/${s.wickets} after ${s.overs} overs (CRR ${Number(s.runRate).toFixed(2)}). Target ${target}: ${needed} runs needed from ${ballsLeft} balls (RRR ${req}).`;
  }
  if (/boundar|four|six/.test(q)) {
    const sixCount = (balls || []).filter((b) => b.runs === 6).length;
    const fourCount = (balls || []).filter((b) => b.runs === 4).length;
    return `Innings ${sum.innings} featured ${sum.fours} fours and ${sum.sixes} sixes (114 boundary runs). In the recent live feed, ${fourCount} four(s) and ${sixCount} six(es) were recorded, including Surya's 14.1 FOUR and 14.2 SIX.`;
  }
  if (/wicket|bowler|starc|bumrah|hazlewood/.test(q)) {
    return `In live Innings ${s.innings}, ${SAMPLE_SCORE.bowler.name} has figures of ${SAMPLE_SCORE.bowler.overs}-${SAMPLE_SCORE.bowler.maidens}-${SAMPLE_SCORE.bowler.runsConceded}-${SAMPLE_SCORE.bowler.wickets} (ECON ${SAMPLE_SCORE.bowler.economy.toFixed(2)}). In Innings ${sum.innings}, ${sum.topBowler} led the attack.`;
  }
  return "I can't answer that from the local match dataset available right now. Connect the backend AI service (FastAPI + GROQ_API_KEY) for open-ended AI analysis.";
}

export function parseOversToBalls(oversStr) {
  if (!oversStr) return 0;
  const [o, b] = String(oversStr).split('.').map(Number);
  return (o || 0) * 6 + (b || 0);
}

export function getThisOverDeliveries(balls, currentOvers) {
  if (!Array.isArray(balls) || balls.length === 0) return [];
  const [ovNum, ballInOv] = String(currentOvers || '0.0').split('.').map(Number);
  // If ballInOv > 0, active over index (0-based) is ovNum. If ballInOv === 0 and balls exist, show previous completed over.
  const targetOver = ballInOv > 0 ? ovNum : Math.max(0, ovNum - 1);
  return balls
    .filter((b) => b.over === targetOver)
    .sort((a, b) => a.seq - b.seq);
}
