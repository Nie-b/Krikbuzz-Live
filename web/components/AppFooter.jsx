import React from 'react';
import Link from 'next/link';

export default function AppFooter() {
  return (
    <footer className="bg-surface-container-low border-t border-outline-variant pb-16 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <span className="font-display text-title-lg text-on-surface tracking-wider">
            KRIKBUZZ LIVE
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            Cinematic Cricket Intelligence · Free points-based predictions, no wagers or odds.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <Link
            href="/live"
            className="font-label text-label-sm text-on-surface-variant hover:text-on-surface uppercase tracking-wider transition-colors"
          >
            Live Match
          </Link>
          <Link
            href="/recap"
            className="font-label text-label-sm text-on-surface-variant hover:text-on-surface uppercase tracking-wider transition-colors"
          >
            Leaderboard
          </Link>
          <Link
            href="/auth"
            className="font-label text-label-sm text-on-surface-variant hover:text-on-surface uppercase tracking-wider transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    </footer>
  );
}
