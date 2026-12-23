'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Zap, Sparkles } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import AppFooter from '../components/AppFooter';
import MobileBottomNav from '../components/MobileBottomNav';
import { useApp } from '../lib/AppContext';
import { computeTargetMetrics, formatRank } from '../lib/api';
import { SAMPLE_SCORE, getThisOverDeliveries } from '../lib/sampleData';

function DeliveryChip({ ball }) {
  if (ball.wicket) {
    return (
      <span className="px-2.5 py-1 rounded-full bg-error text-on-error font-label text-label-sm tabular-nums">
        W
      </span>
    );
  }
  if (ball.extra) {
    return (
      <span className="px-2.5 py-1 rounded-full bg-surface-container-highest text-secondary font-label text-label-sm uppercase tabular-nums">
        {ball.extra}+{ball.runs}
      </span>
    );
  }
  if (ball.runs === 6) {
    return (
      <span className="px-2.5 py-1 rounded-full bg-primary text-on-primary font-label text-label-sm tabular-nums">
        6
      </span>
    );
  }
  if (ball.runs === 4) {
    return (
      <span className="px-2.5 py-1 rounded-full bg-secondary text-on-secondary font-label text-label-sm tabular-nums">
        4
      </span>
    );
  }
  return (
    <span className="px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface font-label text-label-sm tabular-nums">
      {ball.runs}
    </span>
  );
}

export default function HomePage() {
  const { score, balls, leaderboard, summaries, auth, connectionMode, loading } = useApp();
  const isLive = connectionMode === 'live' || connectionMode === 'reconnecting';
  const prevSummary = summaries[0] || null;
  const { hasTarget, target } = computeTargetMetrics(score, prevSummary);
  const latestBall = balls.length > 0 ? balls[balls.length - 1] : null;
  const recentOverBalls = score ? getThisOverDeliveries(balls, score.overs) : [];
  const topThree = leaderboard.slice(0, 3);
  const displayScore = score || SAMPLE_SCORE;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader />

      {connectionMode === 'offline' && (
        <div className="bg-surface-container-low border-b border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-2 flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-variant">
            <span>
              <strong className="text-secondary font-label uppercase tracking-wider mr-2">
                Preview Mode
              </strong>
              Backend server not detected on localhost:4000 — showing reconciled sample match telemetry.
            </span>
            <Link href="/live" className="font-label text-label-sm text-primary uppercase hover:underline">
              Open Live Center
            </Link>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1">
        {/* 03. HERO SECTION — Full-bleed cinematic stadium composition */}
        <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container-lowest">
          <div className="relative max-w-7xl mx-auto px-4 md:px-gutter-lg py-12 md:py-section lg:py-section-lg grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-xl items-center">
            <div className="lg:col-span-7 relative z-10 flex flex-col gap-5 md:gap-gutter-lg">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  role="status"
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-sm uppercase"
                >
                  <span className="w-2 h-2 rounded-full bg-tertiary" />
                  <span>
                    {connectionMode === 'live' ? 'LIVE CRICKET' : loading ? 'CONNECTING' : 'MATCH PREVIEW'} · INNINGS{' '}
                    {displayScore.innings}
                  </span>
                </span>
                <span className="font-label text-label-sm text-secondary uppercase tabular-nums">
                  RR {Number(displayScore.runRate).toFixed(2)}
                </span>
              </div>

              <h1 className="font-display text-display-xl-mobile sm:text-display-lg lg:text-display-xl text-on-surface uppercase text-balance">
                MORE THAN JUST A GAME.
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                Every ball tells a story. Every over creates a moment. Be part of the game with
                real-time broadcast telemetry, AI match intelligence, and over-by-over fan
                predictions.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-2">
                <Link
                  href="/live"
                  className="inline-flex items-center justify-center px-6 py-3.5 bg-primary text-on-primary rounded-sm font-label text-label-lg uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change"
                >
                  Explore Live Matches
                </Link>
                <Link
                  href="/auth"
                  className="inline-flex items-center justify-center px-6 py-3.5 bg-surface-container text-on-surface border border-outline rounded-sm font-label text-label-lg uppercase tracking-wider hover:border-primary transition-colors duration-state-change"
                >
                  Join The Experience
                </Link>
              </div>
            </div>

            {/* Integrated Player Photography + Broadcast Telemetry Strip */}
            <div className="lg:col-span-5 relative">
              <div className="relative overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low">
                <img
                  src="/images/hero_cricket_batter.jpg"
                  alt="Cricketer playing a lofted shot under stadium floodlights at night"
                  className="w-full h-72 sm:h-80 lg:h-96 object-cover"
                />
                <div className="p-4 md:p-5 bg-surface-container-low border-t border-outline-variant flex items-baseline justify-between gap-4">
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase block tabular-nums">
                      ON AIR NOW · {displayScore.overs} OVERS
                    </span>
                    <span className="font-display text-display-md-mobile md:text-display-md text-on-surface tabular-nums">
                      {displayScore.runs}/{displayScore.wickets}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                      LAST BALL
                    </span>
                    <span className="font-title text-headline-sm text-secondary tabular-nums">
                      {latestBall
                        ? `${latestBall.batter.toUpperCase()} · ${
                            latestBall.wicket
                              ? 'WICKET'
                              : latestBall.extra
                              ? `${latestBall.extra.toUpperCase()} +${latestBall.runs}`
                              : `${latestBall.runs} RUN${latestBall.runs === 1 ? '' : 'S'}`
                          }`
                        : 'AWAITING BALL'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 11a. THE GAME RIGHT NOW — Asymmetric Broadcast Feature */}
        <section className="border-b border-outline-variant bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-12 md:py-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-xl items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-lg">
              <div className="flex flex-col gap-3">
                <span className="font-label text-label-md text-primary uppercase tracking-widest">
                  THE GAME RIGHT NOW
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase text-balance">
                  {(latestBall?.batter || (isLive ? 'ACTION' : 'SURYA')).toUpperCase()} FIRES AS INNINGS{' '}
                  {displayScore.innings} HITS CRUNCH TIME.
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {hasTarget && prevSummary
                    ? `Chasing ${prevSummary.runs}/${prevSummary.wickets} from Innings ${prevSummary.innings}, the batting side sits at ${displayScore.runs}/${displayScore.wickets} after ${displayScore.overs} overs. Every boundary shifts the win equation.`
                    : `Innings ${displayScore.innings} is live at ${displayScore.runs}/${displayScore.wickets} after ${displayScore.overs} overs with a run rate of ${Number(displayScore.runRate).toFixed(2)}. Predict every over as it unfolds.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-6 md:gap-gutter-lg border-t border-outline-variant pt-5">
                {hasTarget && target && (
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                      TARGET
                    </span>
                    <span className="font-display text-headline-lg text-secondary tabular-nums">
                      {target}
                    </span>
                  </div>
                )}
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                    RUN RATE
                  </span>
                  <span className="font-display text-headline-lg text-primary tabular-nums">
                    {Number(displayScore.runRate).toFixed(2)}
                  </span>
                </div>
                <div className="sm:ml-auto">
                  <Link
                    href="/live"
                    className="inline-flex items-center gap-2 font-label text-label-lg text-primary uppercase tracking-wider hover:underline"
                  >
                    <span>Enter Match Center</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-surface-container border border-outline-variant rounded-sm p-5 md:p-6 flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-4">
                <span className="font-title text-headline-sm text-on-surface">
                  INNINGS {displayScore.innings} TELEMETRY
                </span>
                <span className="font-label text-label-sm text-tertiary uppercase tabular-nums">
                  OVER {Math.floor(Number(String(displayScore.overs).split('.')[0] || 0)) + 1} IN PROGRESS
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 items-center">
                <div>
                  <span className="font-label text-[10px] sm:text-label-sm text-on-surface-variant uppercase block">
                    CURRENT SCORE
                  </span>
                  <span className="font-display text-display-md-mobile sm:text-display-md lg:text-display-lg text-on-surface tabular-nums">
                    {displayScore.runs}/{displayScore.wickets}
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] sm:text-label-sm text-on-surface-variant uppercase block">
                    OVERS BOWLED
                  </span>
                  <span className="font-display text-display-md-mobile sm:text-display-md lg:text-display-lg text-on-surface tabular-nums">
                    {displayScore.overs}
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] sm:text-label-sm text-on-surface-variant uppercase block">
                    {prevSummary ? `INNINGS ${prevSummary.innings}` : 'RUN RATE'}
                  </span>
                  <span className="font-display text-display-md-mobile sm:text-display-md lg:text-display-lg text-secondary tabular-nums">
                    {prevSummary ? `${prevSummary.runs}/${prevSummary.wickets}` : Number(displayScore.runRate).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="border-t border-outline-variant pt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  THIS OVER ({recentOverBalls.reduce((sum, b) => sum + (b.runs || 0), 0)} RUNS)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {recentOverBalls.map((b) => (
                    <DeliveryChip key={b.seq} ball={b} />
                  ))}
                  {Array.from({
                    length: Math.max(
                      0,
                      6 - recentOverBalls.filter((b) => b.legal !== false).length
                    ),
                  }).map((_, idx) => (
                    <span
                      key={`rem-${idx}`}
                      className="w-7 h-7 rounded-full border border-outline-variant text-on-surface-variant font-label text-label-sm flex items-center justify-center"
                    >
                      •
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 11b. MOMENTS THAT MATTERED — Horizontal Editorial Highlight Strip */}
        <section className="border-b border-outline-variant bg-surface">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-12 md:py-section">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <span className="font-label text-label-md text-secondary uppercase tracking-widest block mb-2">
                  MOMENTS THAT MATTERED
                </span>
                <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface uppercase">
                  TURNING POINTS OF THE NIGHT
                </h2>
              </div>
              <Link
                href="/recap"
                className="font-label text-label-md text-primary uppercase tracking-wider hover:underline"
              >
                Full Innings Story
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              <article className="bg-surface-container-low border border-outline-variant rounded-sm overflow-hidden flex flex-col">
                <img
                  src="/images/stadium_floodlights_pitch.jpg"
                  alt="Floodlit cricket stadium pitch during Kohli's 175"
                  className="w-full h-48 object-cover"
                />
                <div className="p-5 flex flex-col gap-2">
                  <span className="font-label text-label-sm text-secondary uppercase">
                    INNINGS 13 · MASTERCLASS
                  </span>
                  <h3 className="font-title text-headline-sm text-on-surface">
                    Kohli&apos;s Commanding 175
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Anchored Innings 13 to 231/2 with 18 fours and 7 sixes across the ground.
                  </p>
                </div>
              </article>

              <article className="bg-surface-container-low border border-outline-variant rounded-sm overflow-hidden flex flex-col">
                <img
                  src="/images/bowler_action_night.jpg"
                  alt="Fast bowler releasing delivery under floodlights"
                  className="w-full h-48 object-cover"
                />
                <div className="p-5 flex flex-col gap-2">
                  <span className="font-label text-label-sm text-primary uppercase">
                    OVER 14.2 · MAXIMUM
                  </span>
                  <h3 className="font-title text-headline-sm text-on-surface">
                    Surya Launches Over Mid-Wicket
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Picked the slower delivery early and deposited it six rows deep to reach 161/7.
                  </p>
                </div>
              </article>

              <article className="bg-surface-container-low border border-outline-variant rounded-sm overflow-hidden flex flex-col">
                <img
                  src="/images/wicket_celebration.jpg"
                  alt="Fielding side celebrating a key wicket"
                  className="w-full h-48 object-cover"
                />
                <div className="p-5 flex flex-col gap-2">
                  <span className="font-label text-label-sm text-error uppercase">
                    OVER 11.0 · BREAKTHROUGH
                  </span>
                  <h3 className="font-title text-headline-sm text-on-surface">
                    Seventh Wicket Falls at 118
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Sharp seam movement forced an edge behind, swinging pressure onto the lower order.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 11c. KNOW THE NUMBERS — Oversized Typographic Stat Strip */}
        <section className="border-b border-outline-variant bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-12 md:py-section">
            <span className="font-label text-label-md text-primary uppercase tracking-widest block mb-6">
              KNOW THE NUMBERS
            </span>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-gutter-xl border-t border-outline-variant pt-8">
              <div className="flex flex-col gap-1">
                <span className="font-display text-display-lg md:text-display-xl text-primary tabular-nums">
                  {SAMPLE_SCORE.previousTopScore}
                </span>
                <span className="font-title text-title-lg text-on-surface">Kohli Top Score</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Innings 13 high-water mark
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-display text-display-lg md:text-display-xl text-secondary tabular-nums">
                  {prevSummary?.fours ?? SAMPLE_SCORE.previousFours}
                </span>
                <span className="font-title text-title-lg text-on-surface">Fours Struck</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Clinical ground placement
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-display text-display-lg md:text-display-xl text-on-surface tabular-nums">
                  {Number(displayScore.runRate).toFixed(2)}
                </span>
                <span className="font-title text-title-lg text-on-surface">Live Run Rate</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Sustained through Over {displayScore.overs}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-display text-display-lg md:text-display-xl text-tertiary tabular-nums">
                  10
                </span>
                <span className="font-title text-title-lg text-on-surface">Exact Over Points</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Free skill-based predictions
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 11d & 11e. THE INTELLIGENCE BEHIND EVERY BALL + YOUR PLACE IN THE GAME */}
        <section className="border-b border-outline-variant bg-surface">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-12 md:py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-7 bg-surface-container border border-outline-variant rounded-sm p-6 md:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <span className="font-label text-label-md text-primary uppercase tracking-widest">
                  THE INTELLIGENCE BEHIND EVERY BALL
                </span>
                <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface uppercase">
                  THE GAME HAS ANSWERS. ASK.
                </h2>
                <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                  Every delivery is enriched with live AI commentary and tactical context. Query
                  the match state in plain language — from partnership momentum to boundary rates.
                </p>
              </div>
              <div className="bg-surface-container-low border border-outline-variant rounded-sm p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-primary font-label text-label-sm uppercase">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>MATCH INTELLIGENCE PREVIEW</span>
                </div>
                <p className="font-body text-body-md text-on-surface">
                  &ldquo;Innings {displayScore.innings} stands at {displayScore.runs}/{displayScore.wickets} after{' '}
                  {displayScore.overs} overs (RR {Number(displayScore.runRate).toFixed(2)}). Ask the
                  match analyst for top scorers, sixes, fours, or bowling leaders.&rdquo;
                </p>
              </div>
              <div>
                <Link
                  href="/live#ask-match"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-on-primary rounded-sm font-label text-label-lg uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change"
                >
                  <Zap className="w-4 h-4" aria-hidden="true" />
                  <span>Ask The Match</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded-sm p-6 md:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <span className="font-label text-label-md text-secondary uppercase tracking-widest">
                  YOUR PLACE IN THE GAME
                </span>
                <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface uppercase">
                  CALL THE NEXT OVER.
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Predict runs per over (0–5, 6–10, 11+). Earn 10 points for an exact call and
                  climb the community podium.
                </p>
              </div>

              <div className="flex flex-col gap-1 border-t border-outline-variant pt-4">
                {topThree.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-variant py-3">
                    No leaderboard points yet. Be the first to predict an over!
                  </p>
                ) : (
                  topThree.map((entry, idx) => {
                  const isYou =
                    (auth?.user?.name && entry.name === auth.user.name) ||
                    (!auth?.user && entry.isDemoUser);
                  return (
                    <div
                      key={entry.userId || entry.name}
                      className={`flex items-center justify-between py-2.5 ${
                        idx < topThree.length - 1 ? 'border-b border-outline-variant' : ''
                      }`}
                    >
                      <span
                        className={`font-label text-label-md tabular-nums uppercase ${
                          isYou
                            ? 'text-primary'
                            : idx === 0
                            ? 'text-secondary'
                            : 'text-on-surface'
                        }`}
                      >
                        {formatRank(entry.rank)} · {isYou ? `YOU (${entry.name})` : entry.name}
                      </span>
                      <span
                        className={`font-title text-title-lg tabular-nums ${
                          isYou ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {entry.points} PTS
                      </span>
                    </div>
                  );
                }))}
              </div>

              <div>
                <Link
                  href="/recap"
                  className="inline-flex items-center gap-2 font-label text-label-lg text-secondary uppercase tracking-wider hover:underline"
                >
                  <span>View Full Leaderboard</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 11f. FINAL CTA */}
        <section className="bg-surface-container-lowest">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-16 md:py-section-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-gutter-xl">
            <div className="flex flex-col gap-3 max-w-2xl">
              <span className="font-label text-label-md text-tertiary uppercase tracking-widest">
                FREE POINTS-BASED FAN PLATFORM
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase text-balance">
                STEP INSIDE THE BROADCAST.
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant">
                Create your account in seconds to lock over predictions, chat live with fans, and
                track your rank across every innings.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link
                href="/auth"
                className="inline-flex items-center justify-center px-7 py-4 bg-primary text-on-primary rounded-sm font-label text-label-lg uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
      <MobileBottomNav />
    </div>
  );
}
