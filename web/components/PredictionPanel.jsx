'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Lock, Trophy } from 'lucide-react';
import { useApp } from '../lib/AppContext';
import { PREDICTION_BUCKETS } from '../lib/sampleData';

export default function PredictionPanel({ compact = false }) {
  const {
    score,
    loading: appLoading,
    getLockedBucketFor,
    submitPrediction,
    connectionMode,
    auth,
    lastScoredEvent,
  } = useApp();

  const targetOverNumber = score ? score.predictOver + 1 : null;
  const predKey = score ? `${score.innings}-${score.predictOver}` : 'loading';
  const lockedBucket = score ? getLockedBucketFor(score.innings, score.predictOver) : null;

  const [selectedBucket, setSelectedBucket] = useState(lockedBucket);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedBucket(lockedBucket);
    setFeedback('');
    setError('');
  }, [predKey, lockedBucket]);

  const handleConfirm = async () => {
    if (!selectedBucket || lockedBucket || !score) return;
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      const res = await submitPrediction(selectedBucket);
      const label = PREDICTION_BUCKETS.find((b) => b.id === selectedBucket)?.label || selectedBucket;
      setFeedback(
        res.mode === 'live'
          ? `Locked in ${label} for Over ${targetOverNumber}. Scored when the 6th legal ball lands.`
          : `Demo lock saved: ${label} for Over ${targetOverNumber}. Start backend server to compete on live leaderboard.`
      );
    } catch (err) {
      setError(err.message || 'Could not lock prediction.');
    } finally {
      setSubmitting(false);
    }
  };

  if (appLoading || !score) {
    return (
      <section
        aria-label="Prediction loading"
        className={compact ? 'px-4 py-4 border-b border-outline-variant' : 'border-b border-outline-variant bg-surface'}
      >
        <div className={compact ? '' : 'max-w-7xl mx-auto px-4 md:px-gutter-lg py-8'}>
          <div className="h-6 w-48 bg-surface-container rounded-sm animate-pulse mb-3" />
          <div className={`grid grid-cols-3 ${compact ? 'gap-2' : 'gap-gutter-md'}`}>
            <div className="h-20 bg-surface-container-low border border-outline-variant rounded-sm animate-pulse" />
            <div className="h-20 bg-surface-container-low border border-outline-variant rounded-sm animate-pulse" />
            <div className="h-20 bg-surface-container-low border border-outline-variant rounded-sm animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  const activeBucketMeta = PREDICTION_BUCKETS.find((b) => b.id === (lockedBucket || selectedBucket));
  const isLive = connectionMode === 'live' || connectionMode === 'reconnecting';
  const showScoredToast =
    lastScoredEvent && Date.now() - lastScoredEvent.at < 15000;

  if (compact) {
    return (
      <section
        aria-label={`Call Over ${targetOverNumber} prediction`}
        className="bg-surface border-b border-outline-variant px-4 py-4 flex flex-col gap-3"
      >
        {showScoredToast && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 px-3 py-2 bg-tertiary-container border border-tertiary rounded-sm text-on-tertiary-container font-label text-[11px] uppercase"
          >
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              Over {lastScoredEvent.over + 1} scored!
            </span>
            <Link href="/recap" className="underline">
              Leaderboard
            </Link>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-display-md-mobile text-on-surface uppercase">
            CALL OVER {targetOverNumber}
          </h2>
          <span className="font-label text-label-sm text-secondary uppercase">
            {lockedBucket ? 'LOCKED' : '10 PTS EXACT'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {PREDICTION_BUCKETS.map((bucket) => {
            const isLockedChoice = lockedBucket === bucket.id;
            const isSelected = !lockedBucket && selectedBucket === bucket.id;
            return (
              <button
                key={bucket.id}
                type="button"
                disabled={Boolean(lockedBucket)}
                aria-pressed={isLockedChoice || isSelected}
                onClick={() => {
                  setSelectedBucket(bucket.id);
                  setError('');
                  setFeedback('');
                }}
                className={`min-h-[56px] py-3 px-2 rounded-sm font-title text-label-md text-center tabular-nums transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  isLockedChoice
                    ? 'bg-primary-container border-2 border-primary text-primary'
                    : isSelected
                    ? 'bg-surface-container border-2 border-primary text-primary'
                    : 'bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary'
                } ${lockedBucket && !isLockedChoice ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className="block">{bucket.shortLabel}</span>
                <span className="block font-label text-[10px] uppercase mt-0.5 tracking-wider">
                  {isLockedChoice ? 'LOCKED' : isSelected ? 'SELECTED' : 'RUNS'}
                </span>
              </button>
            );
          })}
        </div>

        {lockedBucket ? (
          <div
            role="status"
            className="flex items-center justify-between gap-2 px-3 py-2.5 bg-surface-container border border-primary rounded-sm"
          >
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary uppercase">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              LOCKED: {activeBucketMeta?.label || lockedBucket}
            </span>
            <span className="font-label text-[10px] text-on-surface-variant uppercase">
              OVER {targetOverNumber}
            </span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!selectedBucket || submitting}
            onClick={handleConfirm}
            className="w-full min-h-[44px] py-2.5 bg-primary text-on-primary rounded-sm font-label text-label-md uppercase tracking-wider disabled:opacity-40 disabled:cursor-not-allowed hover:bg-on-primary-container transition-colors duration-state-change"
          >
            {submitting
              ? 'Locking…'
              : selectedBucket
              ? `Lock ${activeBucketMeta?.shortLabel} for Over ${targetOverNumber}`
              : `Select a bracket for Over ${targetOverNumber}`}
          </button>
        )}

        {error && (
          <p role="alert" className="font-body text-body-sm text-error">
            {error}{' '}
            {isLive && !auth?.user && (
              <Link href="/auth" className="underline text-primary">
                Sign in
              </Link>
            )}
          </p>
        )}
        {feedback && !error && (
          <p role="status" className="font-body text-body-sm text-tertiary">
            {feedback}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label={`Over ${targetOverNumber} Prediction`}
      className="border-b border-outline-variant bg-surface"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-8">
        {showScoredToast && (
          <div
            role="status"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-tertiary-container border border-tertiary rounded-sm text-on-tertiary-container"
          >
            <span className="inline-flex items-center gap-2 font-label text-label-sm uppercase">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              Innings {lastScoredEvent.innings} · Over {lastScoredEvent.over + 1} complete — predictions scored!
            </span>
            <Link href="/recap" className="font-label text-label-sm uppercase underline">
              View Leaderboard
            </Link>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <span className="font-label text-label-md text-secondary uppercase tracking-widest block mb-1">
              OVER {targetOverNumber} PREDICTION · {lockedBucket ? 'LOCKED' : 'OPEN'}
            </span>
            <h2 className="font-display text-display-md text-on-surface uppercase">
              CALL THE NEXT OVER.
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Read the game. Trust your instinct. 10 pts for exact match, 3 pts for adjacent. Free points-based game.
            </p>
          </div>

          <div
            role="status"
            className={`px-4 py-2 rounded-sm border font-label text-label-sm uppercase inline-flex items-center gap-2 ${
              lockedBucket
                ? 'bg-primary-container border-primary text-primary'
                : selectedBucket
                ? 'bg-surface-container border-primary text-primary'
                : 'bg-surface-container border-outline-variant text-on-surface-variant'
            }`}
          >
            {lockedBucket ? (
              <>
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>LOCKED FOR OVER {targetOverNumber}: {activeBucketMeta?.label}</span>
              </>
            ) : selectedBucket ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>SELECTED: {activeBucketMeta?.label} · CONFIRM BELOW</span>
              </>
            ) : (
              <span>SELECT A RUN BRACKET FOR OVER {targetOverNumber}</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {PREDICTION_BUCKETS.map((bucket) => {
            const isLockedChoice = lockedBucket === bucket.id;
            const isSelected = !lockedBucket && selectedBucket === bucket.id;
            const isHighlighted = isLockedChoice || isSelected;

            return (
              <button
                key={bucket.id}
                type="button"
                disabled={Boolean(lockedBucket)}
                aria-pressed={isHighlighted}
                onClick={() => {
                  setSelectedBucket(bucket.id);
                  setError('');
                  setFeedback('');
                }}
                className={`text-left rounded-sm p-6 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  isLockedChoice
                    ? 'bg-primary-container border-2 border-primary'
                    : isSelected
                    ? 'bg-surface-container border-2 border-primary'
                    : 'bg-surface-container-low border border-outline-variant hover:border-primary'
                } ${lockedBucket && !isLockedChoice ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`font-display text-display-md tabular-nums ${
                      isHighlighted ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    {bucket.label}
                  </span>
                  <span
                    className={`font-label text-label-sm uppercase ${
                      isHighlighted
                        ? 'text-primary'
                        : bucket.id === '11+'
                        ? 'text-secondary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {isLockedChoice
                      ? 'LOCKED · 10 PTS'
                      : isSelected
                      ? 'SELECTED · 10 PTS'
                      : bucket.tag}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {bucket.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Distinct Confirmation Footer */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-outline-variant pt-5">
          <div className="font-body text-body-sm text-on-surface-variant">
            {error ? (
              <span role="alert" className="text-error">
                {error}{' '}
                {isLive && !auth?.user && (
                  <Link href="/auth" className="underline text-primary ml-1">
                    Sign in now
                  </Link>
                )}
              </span>
            ) : feedback ? (
              <span role="status" className="text-tertiary">
                {feedback}
              </span>
            ) : connectionMode === 'offline' ? (
              <span>
                Preview mode: predictions are stored locally in your browser until the backend API is connected.
              </span>
            ) : (
              <span>
                Predictions lock at the first delivery of Over {targetOverNumber}. One prediction per fan per over.
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!selectedBucket || Boolean(lockedBucket) || submitting}
            onClick={handleConfirm}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-sm font-label text-label-lg uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
          >
            {lockedBucket ? (
              <>
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Prediction Locked</span>
              </>
            ) : submitting ? (
              <span>Locking…</span>
            ) : (
              <span>
                {selectedBucket ? `Lock ${activeBucketMeta?.label}` : 'Lock Prediction'}
              </span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
