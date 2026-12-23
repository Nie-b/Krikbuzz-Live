'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Sparkles, MessageSquare, Radio, AlertCircle } from 'lucide-react';
import AppHeader from '../../components/AppHeader';
import AppFooter from '../../components/AppFooter';
import MobileBottomNav from '../../components/MobileBottomNav';
import PredictionPanel from '../../components/PredictionPanel';
import DeliveryCard from '../../components/DeliveryCard';
import AskMatchPanel from '../../components/AskMatchPanel';
import FanChatPanel from '../../components/FanChatPanel';
import { useApp } from '../../lib/AppContext';
import { computeTargetMetrics, deriveLiveCreaseStats } from '../../lib/api';
import { SAMPLE_SCORE, getThisOverDeliveries } from '../../lib/sampleData';

function OverBallBadge({ ball }) {
  if (ball.wicket) {
    return (
      <span className="w-8 h-8 rounded-full bg-error text-on-error font-label text-label-sm flex items-center justify-center tabular-nums">
        W
      </span>
    );
  }
  if (ball.extra) {
    return (
      <span className="px-2 h-8 rounded-full bg-surface-container-highest text-secondary font-label text-[11px] flex items-center justify-center uppercase tabular-nums">
        {ball.extra}+{ball.runs}
      </span>
    );
  }
  if (ball.runs === 6) {
    return (
      <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-label text-label-sm flex items-center justify-center tabular-nums">
        6
      </span>
    );
  }
  if (ball.runs === 4) {
    return (
      <span className="w-8 h-8 rounded-full bg-secondary text-on-secondary font-label text-label-sm flex items-center justify-center tabular-nums">
        4
      </span>
    );
  }
  return (
    <span className="w-8 h-8 rounded-full bg-surface-container-highest text-on-surface font-label text-label-sm flex items-center justify-center tabular-nums">
      {ball.runs}
    </span>
  );
}

const MOBILE_TABS = [
  { key: 'comm', label: 'Commentary', icon: Radio },
  { key: 'ask', label: 'Ask Match', icon: Sparkles },
  { key: 'chat', label: 'Fan Chat', icon: MessageSquare },
];

export default function LiveMatchPage() {
  const { score, balls, summaries, loading, connectionMode, apiError } = useApp();
  const [mobileTab, setMobileTab] = useState('comm');

  const isLive = connectionMode === 'live' || connectionMode === 'reconnecting';
  const prevSummary = summaries[0] || null;

  const { hasTarget, target, ballsRemaining, runsNeeded, requiredRate } = useMemo(
    () => computeTargetMetrics(score, prevSummary),
    [score, prevSummary]
  );

  const thisOverBalls = useMemo(
    () => (score ? getThisOverDeliveries(balls, score.overs) : []),
    [balls, score]
  );
  const legalInThisOver = thisOverBalls.filter((b) => b.legal !== false).length;
  const remainingSlots = Math.max(0, 6 - legalInThisOver);

  const reversedBalls = useMemo(() => [...balls].reverse().slice(0, 40), [balls]);

  const crease = useMemo(() => {
    if (!score) return { striker: null, bowler: null };
    if (isLive) return deriveLiveCreaseStats(balls, score.innings);
    return {
      striker: score.striker || SAMPLE_SCORE.striker,
      bowler: score.bowler || SAMPLE_SCORE.bowler,
    };
  }, [isLive, balls, score]);

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = MOBILE_TABS[(idx + 1) % MOBILE_TABS.length];
      setMobileTab(next.key);
      document.getElementById(`mob-tab-${next.key}`)?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = MOBILE_TABS[(idx - 1 + MOBILE_TABS.length) % MOBILE_TABS.length];
      setMobileTab(prev.key);
      document.getElementById(`mob-tab-${prev.key}`)?.focus();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader />

      {/* Status Banners */}
      {connectionMode === 'reconnecting' && (
        <div role="status" className="bg-secondary-container border-b border-secondary">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-2 text-body-sm text-on-secondary-container flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>WebSocket reconnecting — missed deliveries will replay in order automatically.</span>
          </div>
        </div>
      )}

      {apiError && isLive && (
        <div role="alert" className="bg-error-container border-b border-error">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-2 text-body-sm text-on-error-container flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        </div>
      )}

      {connectionMode === 'offline' && (
        <div className="bg-surface-container-low border-b border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-2 flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-variant">
            <span>
              <strong className="text-secondary font-label uppercase tracking-wider mr-2">
                Preview Mode
              </strong>
              Live API disconnected. Displaying reconciled sample match telemetry. Connect{' '}
              <code className="text-primary">server</code> + <code className="text-primary">ai</code>{' '}
              for real-time WebSocket feed.
            </span>
            <Link href="/recap" className="font-label text-label-sm text-primary uppercase hover:underline">
              View Recap
            </Link>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1 pb-16 md:pb-0">
        {/* ================= DESKTOP & TABLET (md+) ================= */}
        <div className="hidden md:block">
          {/* 04. BROADCAST MATCH SCOREBOARD */}
          <section className="relative border-b border-outline-variant bg-surface-container-low">
            <div className="max-w-7xl mx-auto px-gutter-lg py-8 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              {loading || !score ? (
                <div className="lg:col-span-12 py-6 flex flex-col gap-3" role="status" aria-label="Loading scoreboard">
                  <div className="h-5 w-48 bg-surface-container rounded-sm animate-pulse" />
                  <div className="h-16 w-72 bg-surface-container rounded-sm animate-pulse" />
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Connecting to live match feed…
                  </p>
                </div>
              ) : (
                <>
                  <div className="lg:col-span-7 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        role="status"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm uppercase ${
                          connectionMode === 'live'
                            ? 'bg-tertiary-container text-on-tertiary-container'
                            : 'bg-surface-container-highest text-secondary'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            connectionMode === 'live' ? 'bg-tertiary' : 'bg-secondary'
                          }`}
                        />
                        <span>
                          {connectionMode === 'live'
                            ? 'LIVE BROADCAST'
                            : connectionMode === 'reconnecting'
                            ? 'RECONNECTING'
                            : 'SAMPLE BROADCAST'}
                        </span>
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant uppercase tabular-nums">
                        INNINGS {score.innings}
                        {hasTarget ? ` · CHASING ${target}` : ' · FIRST BATTING'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <div className="flex items-center gap-3">
                        <span className="w-11 h-11 rounded-sm bg-primary text-on-primary font-display text-headline-md flex items-center justify-center">
                          {isLive ? 'KBZ' : 'IND'}
                        </span>
                        <span className="font-display text-display-xl text-on-surface tabular-nums">
                          {score.runs}/{score.wickets}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-title text-headline-md text-primary tabular-nums">
                          {score.overs} OVERS
                        </span>
                        <span className="font-label text-label-md text-on-surface-variant uppercase tabular-nums">
                          CRR {Number(score.runRate).toFixed(2)}
                          {hasTarget && requiredRate ? ` · REQ ${requiredRate}` : ''}
                        </span>
                      </div>
                    </div>

                    <p className="font-body text-body-md text-on-surface-variant">
                      {hasTarget ? (
                        <>
                          Innings {prevSummary?.innings ?? score.innings - 1} closed on{' '}
                          <span className="text-secondary font-title tabular-nums">
                            {prevSummary ? `${prevSummary.runs}/${prevSummary.wickets}` : `${target - 1}`}
                          </span>
                          . Need{' '}
                          <span className="text-on-surface font-title tabular-nums">{runsNeeded}</span>{' '}
                          runs from{' '}
                          <span className="text-on-surface font-title tabular-nums">{ballsRemaining}</span>{' '}
                          balls.
                        </>
                      ) : (
                        <>
                          {ballsRemaining} legal balls remaining in Innings {score.innings}. Match
                          ID: <code className="text-primary">{score.matchId || 'demo'}</code>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Active Crease & This Over */}
                  <div className="lg:col-span-5 bg-surface-container border border-outline-variant rounded-sm p-5 flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-4 border-b border-outline-variant pb-4">
                      <div>
                        <span className="font-label text-label-sm text-primary uppercase block">
                          BATTER ON STRIKE
                        </span>
                        <span className="font-title text-headline-sm text-on-surface">
                          {crease.striker ? `${crease.striker.name}*` : '—'}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums block">
                          {crease.striker
                            ? `${crease.striker.runs} (${crease.striker.balls}) · SR ${Number(
                                crease.striker.strikeRate
                              ).toFixed(1)}`
                            : 'Awaiting first delivery'}
                        </span>
                      </div>
                      <div>
                        <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                          BOWLER
                        </span>
                        <span className="font-title text-headline-sm text-on-surface">
                          {crease.bowler ? crease.bowler.name : '—'}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums block">
                          {crease.bowler
                            ? `${crease.bowler.overs}-${crease.bowler.maidens}-${crease.bowler.runsConceded}-${crease.bowler.wickets}`
                            : 'Awaiting first delivery'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                        THIS OVER ({thisOverBalls.reduce((acc, b) => acc + (b.runs || 0), 0)})
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {thisOverBalls.map((b) => (
                          <OverBallBadge key={b.seq} ball={b} />
                        ))}
                        {Array.from({ length: remainingSlots }).map((_, i) => (
                          <span
                            key={`empty-${i}`}
                            className="w-8 h-8 rounded-full border border-outline-variant text-on-surface-variant font-label text-label-sm flex items-center justify-center"
                          >
                            •
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* 06. CALL THE NEXT OVER — Interactive Prediction Strip */}
          <PredictionPanel />

          {/* 05, 08, 09. COMMENTARY + ASK THE MATCH + FAN COMMUNITY */}
          <section className="bg-surface-container-lowest">
            <div className="max-w-7xl mx-auto px-gutter-lg py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              {/* Left 7 Cols: Ball-by-Ball Commentary */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-outline-variant pb-4">
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest block">
                      CHRONOLOGICAL FEED
                    </span>
                    <h2 className="font-display text-headline-lg text-on-surface uppercase">
                      BALL-BY-BALL COMMENTARY
                    </h2>
                  </div>
                  <span
                    className={`font-label text-label-sm uppercase ${
                      connectionMode === 'live' ? 'text-tertiary' : 'text-secondary'
                    }`}
                  >
                    {connectionMode === 'live' ? 'AUTO-SYNCING' : loading ? 'LOADING' : 'SAMPLE TIMELINE'}
                  </span>
                </div>

                <div className="flex flex-col gap-4" aria-live="polite">
                  {loading ? (
                    <div className="flex flex-col gap-3" role="status">
                      <div className="h-24 bg-surface-container-low border border-outline-variant rounded-sm animate-pulse" />
                      <div className="h-24 bg-surface-container-low border border-outline-variant rounded-sm animate-pulse" />
                    </div>
                  ) : reversedBalls.length === 0 ? (
                    <div className="bg-surface-container-low border border-outline-variant rounded-sm p-8 text-center">
                      <p className="font-body text-body-md text-on-surface-variant">
                        No deliveries recorded yet. Waiting for the next ball…
                      </p>
                    </div>
                  ) : (
                    reversedBalls.map((ball, idx) => (
                      <DeliveryCard key={ball.seq} ball={ball} isLatest={idx === 0} />
                    ))
                  )}
                </div>
              </div>

              {/* Right 5 Cols: Ask Match + Fan Chat */}
              <div className="lg:col-span-5 flex flex-col gap-gutter-xl">
                <AskMatchPanel />
                <FanChatPanel />
              </div>
            </div>
          </section>
        </div>

        {/* ================= MOBILE (< md) — Live Match Mobile ================= */}
        <div className="md:hidden flex flex-col">
          {/* Immediate Mobile Scoreboard */}
          <section className="bg-surface-container-low border-b border-outline-variant px-4 py-5 flex flex-col gap-3">
            {loading || !score ? (
              <div className="py-2 flex flex-col gap-2" role="status">
                <div className="h-4 w-36 bg-surface-container rounded-sm animate-pulse" />
                <div className="h-10 w-44 bg-surface-container rounded-sm animate-pulse" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                    INNINGS {score.innings}
                    {hasTarget ? ` · TARGET ${target}` : ''}
                  </span>
                  <span className="font-label text-label-sm text-primary uppercase tabular-nums">
                    RR {Number(score.runRate).toFixed(2)}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-display-xl-mobile text-on-surface tabular-nums">
                    {score.runs}/{score.wickets}
                  </span>
                  <span className="font-title text-headline-sm text-primary tabular-nums">
                    {score.overs} OVERS
                  </span>
                </div>

                <div className="flex items-center justify-between text-body-sm text-on-surface-variant border-t border-outline-variant pt-3 tabular-nums">
                  <span>
                    {crease.striker
                      ? `${crease.striker.name}* ${crease.striker.runs} (${crease.striker.balls})`
                      : 'Awaiting batter'}
                  </span>
                  <span>
                    {crease.bowler
                      ? `${crease.bowler.name} ${crease.bowler.overs}-${crease.bowler.runsConceded}-${crease.bowler.wickets}`
                      : 'Awaiting bowler'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-wider">
                    THIS OVER
                  </span>
                  <div className="flex items-center gap-1.5">
                    {thisOverBalls.map((b) => (
                      <OverBallBadge key={b.seq} ball={b} />
                    ))}
                    {Array.from({ length: remainingSlots }).map((_, i) => (
                      <span
                        key={`m-empty-${i}`}
                        className="w-7 h-7 rounded-full border border-outline-variant text-on-surface-variant font-label text-xs flex items-center justify-center"
                      >
                        •
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          <PredictionPanel compact />

          {/* Mobile Match Tabs with Keyboard Arrow Navigation */}
          <div className="flex-1 flex flex-col">
            <div
              role="tablist"
              aria-label="Mobile match sections"
              className="grid grid-cols-3 border-b border-outline-variant bg-surface-container-low sticky top-14 z-30"
            >
              {MOBILE_TABS.map((t, idx) => {
                const Icon = t.icon;
                const active = mobileTab === t.key;
                return (
                  <button
                    key={t.key}
                    id={`mob-tab-${t.key}`}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    aria-controls={`mob-panel-${t.key}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setMobileTab(t.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`min-h-[44px] py-3 inline-flex items-center justify-center gap-1.5 font-label text-label-sm uppercase transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                      active
                        ? 'text-primary border-b-2 border-primary bg-surface-container'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {mobileTab === 'comm' && (
              <div
                id="mob-panel-comm"
                role="tabpanel"
                aria-labelledby="mob-tab-comm"
                className="p-4 flex flex-col gap-3"
                aria-live="polite"
              >
                {loading ? (
                  <div className="h-24 bg-surface-container-low border border-outline-variant rounded-sm animate-pulse" />
                ) : reversedBalls.length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-variant py-6 text-center">
                    No deliveries recorded yet.
                  </p>
                ) : (
                  reversedBalls.map((ball, idx) => (
                    <DeliveryCard key={ball.seq} ball={ball} isLatest={idx === 0} />
                  ))
                )}
              </div>
            )}

            {mobileTab === 'ask' && (
              <div
                id="mob-panel-ask"
                role="tabpanel"
                aria-labelledby="mob-tab-ask"
                className="p-4"
              >
                <AskMatchPanel compact />
              </div>
            )}

            {mobileTab === 'chat' && (
              <div
                id="mob-panel-chat"
                role="tabpanel"
                aria-labelledby="mob-tab-chat"
                className="p-4"
              >
                <FanChatPanel compact />
              </div>
            )}
          </div>
        </div>
      </main>

      <div className="hidden md:block">
        <AppFooter />
      </div>
      <MobileBottomNav />
    </div>
  );
}
