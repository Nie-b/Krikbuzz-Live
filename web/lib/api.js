export const API_URL = process.env.NEXT_PUBLIC_API || 'https://krikbuzz-live-s9eh.onrender.com';
export const WS_URL = API_URL.replace(/^http/, 'ws');

/**
 * Lightweight fetch wrapper for the Krikbuzz Express API.
 * No API secrets are ever exposed on the client.
 */
export async function apiFetch(path, { body, token, signal } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function formatRank(rank) {
  return `#${String(rank).padStart(2, '0')}`;
}

export function formatTime(isoOrDate) {
  if (!isoOrDate) return 'NOW';
  try {
    const d = new Date(isoOrDate);
    if (Number.isNaN(d.getTime())) return 'NOW';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return 'NOW';
  }
}

export function computeTargetMetrics(score, prevSummary = null) {
  const legal =
    typeof score?.legalBalls === 'number'
      ? score.legalBalls
      : (() => {
          const [o, b] = String(score?.overs || '0.0').split('.').map(Number);
          return (o || 0) * 6 + (b || 0);
        })();
  const ballsRemaining = Math.max(0, 120 - legal);

  // Only treat as a chase if a target is explicitly provided OR a completed previous innings exists
  const explicitTarget = typeof score?.target === 'number' ? score.target : null;
  const summaryTarget =
    prevSummary &&
    typeof prevSummary.runs === 'number' &&
    typeof score?.innings === 'number' &&
    prevSummary.innings === score.innings - 1
      ? prevSummary.runs + 1
      : null;

  const target = explicitTarget ?? summaryTarget;
  const hasTarget = target !== null;
  const runsNeeded = hasTarget ? Math.max(0, target - (score?.runs || 0)) : null;
  const requiredRate =
    hasTarget && ballsRemaining > 0 ? ((runsNeeded * 6) / ballsRemaining).toFixed(2) : null;

  return { legal, ballsRemaining, hasTarget, target, runsNeeded, requiredRate };
}

/**
 * Derive current striker and bowler figures strictly from actual recorded deliveries
 * so live telemetry never falls back to mismatched hardcoded sample player stats.
 */
export function deriveLiveCreaseStats(balls, innings) {
  if (!Array.isArray(balls) || balls.length === 0) {
    return { striker: null, bowler: null };
  }
  const innBalls = typeof innings === 'number' ? balls.filter((b) => b.innings === innings) : balls;
  if (innBalls.length === 0) return { striker: null, bowler: null };

  const latest = innBalls[innBalls.length - 1];
  const batName = latest.batter;
  const bowlName = latest.bowler;

  let batRuns = 0;
  let batBalls = 0;
  for (const b of innBalls) {
    if (b.batter === batName && b.extra !== 'wd') {
      if (b.extra === null) batRuns += b.runs || 0;
      if (b.legal !== false) batBalls += 1;
    }
  }

  let bowlLegal = 0;
  let bowlRuns = 0;
  let bowlWkts = 0;
  for (const b of innBalls) {
    if (b.bowler === bowlName) {
      bowlRuns += b.runs || 0;
      if (b.wicket) bowlWkts += 1;
      if (b.legal !== false) bowlLegal += 1;
    }
  }

  return {
    striker: {
      name: batName,
      runs: batRuns,
      balls: batBalls,
      strikeRate: batBalls > 0 ? (batRuns * 100) / batBalls : 0,
    },
    bowler: {
      name: bowlName,
      overs: `${Math.floor(bowlLegal / 6)}.${bowlLegal % 6}`,
      maidens: 0,
      runsConceded: bowlRuns,
      wickets: bowlWkts,
      economy: bowlLegal > 0 ? (bowlRuns * 6) / bowlLegal : 0,
    },
  };
}
