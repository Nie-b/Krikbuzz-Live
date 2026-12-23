import React from 'react';
import { Sparkles } from 'lucide-react';

export default function DeliveryCard({ ball, isLatest = false }) {
  const isWicket = Boolean(ball.wicket);
  const isSix = !ball.extra && ball.runs === 6;
  const isFour = !ball.extra && ball.runs === 4;
  const isExtra = Boolean(ball.extra);

  let badgeText = `${ball.runs} RUN${ball.runs === 1 ? '' : 'S'}`;
  let badgeClass = 'bg-surface-container-highest text-on-surface';

  if (isWicket) {
    badgeText = 'WICKET';
    badgeClass = 'bg-error text-on-error';
  } else if (isSix) {
    badgeText = 'SIX · 6 RUNS';
    badgeClass = 'bg-primary text-on-primary';
  } else if (isFour) {
    badgeText = 'FOUR · 4 RUNS';
    badgeClass = 'bg-secondary text-on-secondary';
  } else if (isExtra) {
    const label = ball.extra === 'wd' ? 'WIDE' : ball.extra === 'nb' ? 'NO BALL' : ball.extra.toUpperCase();
    badgeText = `${label} +${ball.runs}`;
    badgeClass = 'bg-surface-container-highest text-secondary';
  } else if (ball.runs === 0) {
    badgeText = 'DOT';
  }

  const cardClass = isWicket
    ? 'bg-error-container border-error'
    : isLatest
    ? 'bg-surface-container border-primary'
    : 'bg-surface-container-low border-outline-variant';

  const textClass = isWicket
    ? 'text-on-error-container'
    : isLatest
    ? 'text-on-surface'
    : 'text-on-surface-variant';

  return (
    <article
      className={`border rounded-sm p-4 md:p-5 flex flex-col gap-2.5 md:gap-3 delivery-enter ${cardClass}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <span
            className={`font-title text-title-lg tabular-nums ${
              isWicket ? 'text-on-error-container' : isLatest ? 'text-primary' : 'text-on-surface'
            }`}
          >
            {ball.overs}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm uppercase tabular-nums ${badgeClass}`}>
            {badgeText}
          </span>
          {isLatest && (
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              LATEST
            </span>
          )}
        </div>
        <span
          className={`font-title text-title-lg tabular-nums shrink-0 ${
            isWicket ? 'text-on-error-container' : 'text-on-surface'
          }`}
        >
          {ball.total}/{ball.wkts}
        </span>
      </div>

      <p className={`font-body text-body-md ${textClass}`}>
        {ball.commentary ||
          `${ball.bowler} to ${ball.batter}: ${
            isWicket
              ? 'OUT!'
              : isExtra
              ? `${ball.extra.toUpperCase()} +${ball.runs}`
              : `${ball.runs} run${ball.runs === 1 ? '' : 's'}`
          }.`}
      </p>

      {ball.insight && (
        <div className="pt-2 border-t border-outline-variant flex items-start gap-2 text-primary font-body text-body-sm">
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>AI Insight: {ball.insight}</span>
        </div>
      )}
    </article>
  );
}
