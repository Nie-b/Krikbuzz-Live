'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AppHeader from '../../components/AppHeader';
import AppFooter from '../../components/AppFooter';
import MobileBottomNav from '../../components/MobileBottomNav';
import { useApp } from '../../lib/AppContext';
import { formatRank } from '../../lib/api';

export default function RecapPage() {
  const { summaries, leaderboard, auth, connectionMode } = useApp();
  const [selectedIdx, setSelectedIdx] = useState(0);

  const activeSummary = summaries[selectedIdx] || summaries[0];
  const sortedLeaderboard = useMemo(
    () =>
      [...leaderboard]
        .sort((a, b) => b.points - a.points)
        .map((entry, idx) => ({ ...entry, rank: idx + 1 })),
    [leaderboard]
  );

  const podium = sortedLeaderboard.slice(0, 3);
  const runners = sortedLeaderboard.slice(3);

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
              Showing reconciled sample innings recap and community standings.
            </span>
            <Link href="/live" className="font-label text-label-sm text-primary uppercase hover:underline">
              Back to Live Match
            </Link>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1 pb-16 md:pb-0">
        {/* 10. INNINGS RECAP — THE STORY OF THE INNINGS */}
        <section className="border-b border-outline-variant bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-12 md:py-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-xl items-center">
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-label text-label-md text-secondary uppercase tracking-widest">
                  {activeSummary
                    ? `INNINGS ${activeSummary.innings} · POST-INNINGS EDITORIAL`
                    : 'POST-INNINGS EDITORIAL'}
                </span>
                {summaries.length > 1 && (
                  <div className="flex items-center gap-2">
                    {summaries.map((s, idx) => (
                      <button
                        key={s.innings}
                        type="button"
                        onClick={() => setSelectedIdx(idx)}
                        className={`px-2.5 py-1 rounded-sm font-label text-label-sm uppercase border ${
                          idx === selectedIdx
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container border-outline-variant text-on-surface-variant hover:border-primary'
                        }`}
                      >
                        INN {s.innings}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <h1 className="font-display text-display-xl-mobile sm:text-display-lg lg:text-display-xl text-on-surface uppercase text-balance">
                THE STORY OF THE INNINGS.
              </h1>

              {activeSummary ? (
                <>
                  <div className="flex flex-wrap items-baseline gap-6 md:gap-8 border-y border-outline-variant py-6">
                    <div>
                      <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                        FINAL SCORE
                      </span>
                      <span className="font-display text-display-md md:text-display-lg text-secondary tabular-nums">
                        {activeSummary.runs}/{activeSummary.wickets}
                      </span>
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                        TOP BATTER
                      </span>
                      <span className="font-title text-headline-sm md:text-headline-md text-on-surface">
                        {activeSummary.topBatter || 'Match Summary'}
                      </span>
                    </div>
                    {(typeof activeSummary.fours === 'number' ||
                      typeof activeSummary.sixes === 'number') && (
                      <div>
                        <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                          BOUNDARIES
                        </span>
                        <span className="font-title text-headline-sm md:text-headline-md text-primary tabular-nums">
                          {activeSummary.fours ?? 0}×4 · {activeSummary.sixes ?? 0}×6
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Three AI-Generated Highlights */}
                  <div className="flex flex-col gap-3">
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                      {connectionMode === 'live'
                        ? 'THREE AI-GENERATED HIGHLIGHTS'
                        : 'THREE INNINGS HIGHLIGHTS (SAMPLE)'}
                    </span>
                    <ul className="flex flex-col gap-3">
                      {(activeSummary.highlights || []).map((highlight, idx) => {
                        const numColor =
                          idx === 0
                            ? 'text-primary'
                            : idx === 1
                            ? 'text-secondary'
                            : 'text-tertiary';
                        return (
                          <li
                            key={idx}
                            className="flex items-start gap-3 bg-surface-container border border-outline-variant rounded-sm p-4"
                          >
                            <span className={`font-label text-label-md tabular-nums ${numColor}`}>
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <p className="font-body text-body-md text-on-surface">{highlight}</p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </>
              ) : (
                <div className="bg-surface-container border border-outline-variant rounded-sm p-6">
                  <p className="font-body text-body-md text-on-surface-variant">
                    No completed innings summary yet. Summaries are automatically generated when an
                    innings ends.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col gap-4">
              <img
                src="/images/cricket_ball_seam.jpg"
                alt="Red leather cricket ball resting on manicured pitch under stadium floodlight"
                className="w-full h-64 sm:h-80 object-cover rounded-sm border border-outline-variant"
              />
              <div className="bg-surface-container border border-outline-variant rounded-sm p-5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                    TOP BOWLING
                  </span>
                  <span className="font-title text-title-lg text-on-surface">
                    {activeSummary?.topBowler || 'Generated at innings close'}
                  </span>
                </div>
                {activeSummary?.topBowlerEcon && (
                  <span className="font-label text-label-sm text-tertiary uppercase tabular-nums shrink-0">
                    ECON {activeSummary.topBowlerEcon}
                  </span>
                )}
              </div>
              <Link
                href="/live"
                className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-primary text-on-primary rounded-sm font-label text-label-md uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change"
              >
                <span>Return To Live Match Center</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 07. LEADERBOARD — THE COMPETITIVE EDGE */}
        <section className="bg-surface">
          <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-12 md:py-section">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <span className="font-label text-label-md text-primary uppercase tracking-widest block mb-1">
                  OVER PREDICTION STANDINGS
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                  THE COMPETITIVE EDGE.
                </h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Top {sortedLeaderboard.length} predictors ranked dynamically by total points earned across live overs.
              </p>
            </div>

            {sortedLeaderboard.length === 0 ? (
              <div className="bg-surface-container-low border border-outline-variant rounded-sm p-8 text-center">
                <p className="font-body text-body-md text-on-surface-variant">
                  No scores yet. Lock your next-over prediction to claim #01!
                </p>
              </div>
            ) : (
              <>
                {/* Top 3 Podium */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg mb-8">
                  {podium.map((player, idx) => {
                    const isYou =
                      (auth?.user?.name && player.name === auth.user.name) ||
                      (!auth?.user && player.isDemoUser);
                    const isFirst = idx === 0;
                    const borderClass = isYou
                      ? 'bg-surface-container border-2 border-primary'
                      : isFirst
                      ? 'bg-surface-container border-2 border-secondary'
                      : 'bg-surface-container-low border border-outline';
                    const rankClass = isYou
                      ? 'text-primary'
                      : isFirst
                      ? 'text-secondary'
                      : 'text-on-surface';

                    return (
                      <article
                        key={player.userId || player.name}
                        className={`${borderClass} rounded-sm p-6 flex flex-col gap-3`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-display text-display-md tabular-nums ${rankClass}`}>
                            {formatRank(player.rank)}
                          </span>
                          {isYou ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-label text-label-sm uppercase">
                              YOU
                            </span>
                          ) : isFirst ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary font-label text-label-sm uppercase">
                              LEADER
                            </span>
                          ) : (
                            <span className="font-label text-label-sm text-on-surface-variant uppercase">
                              PODIUM
                            </span>
                          )}
                        </div>
                        <h3 className="font-title text-headline-md text-on-surface truncate">
                          {player.name}
                        </h3>
                        <div className="flex items-center justify-between border-t border-outline-variant pt-3">
                          <span className={`font-display text-headline-lg tabular-nums ${rankClass}`}>
                            {player.points} PTS
                          </span>
                          <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                            {player.predictions ?? 0} PREDICTION
                            {(player.predictions ?? 0) === 1 ? '' : 'S'}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Dynamically Numbered Leaderboard Table for Ranks #04+ */}
                {runners.length > 0 && (
                  <div className="bg-surface-container-low border border-outline-variant rounded-sm overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[420px]">
                      <thead>
                        <tr className="border-b border-outline-variant bg-surface-container">
                          <th className="px-4 md:px-6 py-3.5 font-label text-label-sm text-on-surface-variant uppercase">
                            RANK
                          </th>
                          <th className="px-4 md:px-6 py-3.5 font-label text-label-sm text-on-surface-variant uppercase">
                            PLAYER
                          </th>
                          <th className="px-4 md:px-6 py-3.5 font-label text-label-sm text-on-surface-variant uppercase text-right">
                            PREDICTIONS
                          </th>
                          <th className="px-4 md:px-6 py-3.5 font-label text-label-sm text-on-surface-variant uppercase text-right">
                            POINTS
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant">
                        {runners.map((player) => {
                          const isYou = auth?.user?.name && player.name === auth.user.name;
                          return (
                            <tr
                              key={player.userId || player.name}
                              className={isYou ? 'bg-surface-container' : ''}
                            >
                              <td
                                className={`px-4 md:px-6 py-4 font-title text-title-lg tabular-nums ${
                                  isYou ? 'text-primary' : 'text-on-surface-variant'
                                }`}
                              >
                                {formatRank(player.rank)}
                              </td>
                              <td className="px-4 md:px-6 py-4 font-title text-title-lg text-on-surface">
                                {player.name}
                                {isYou && (
                                  <span className="ml-2 px-2 py-0.5 rounded-full bg-primary text-on-primary font-label text-[10px] uppercase">
                                    YOU
                                  </span>
                                )}
                              </td>
                              <td className="px-4 md:px-6 py-4 font-body text-body-md text-on-surface-variant text-right tabular-nums">
                                {player.predictions ?? 0}
                              </td>
                              <td
                                className={`px-4 md:px-6 py-4 font-title text-title-lg text-right tabular-nums ${
                                  isYou ? 'text-primary' : 'text-on-surface'
                                }`}
                              >
                                {player.points}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <AppFooter />
      <MobileBottomNav />
    </div>
  );
}
