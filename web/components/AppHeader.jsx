'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut, User, Bell, BellOff } from 'lucide-react';
import { useApp } from '../lib/AppContext';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/live', label: 'Live Match' },
  { href: '/recap', label: 'Innings & Ranks' },
];

export default function AppHeader() {
  const pathname = usePathname();
  const { auth, connectionMode, logout, wicketAlertsEnabled, toggleWicketAlerts } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertNotice, setAlertNotice] = useState('');

  const handleAlertsClick = async () => {
    setAlertNotice('');
    try {
      await toggleWicketAlerts();
    } catch (err) {
      setAlertNotice(err.message || 'Notifications unavailable');
      setTimeout(() => setAlertNotice(''), 4000);
    }
  };

  const isLive = connectionMode === 'live';
  const isSyncing = connectionMode === 'connecting' || connectionMode === 'reconnecting';

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && menuOpen) setMenuOpen(false);
  };

  return (
    <header
      onKeyDown={handleKeyDown}
      className="sticky top-0 z-40 bg-surface border-b border-outline-variant"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-on-primary focus:rounded-sm focus:font-label focus:text-label-sm focus:uppercase"
      >
        Skip to main content
      </a>
      <div className="max-w-7xl mx-auto px-4 md:px-gutter-lg h-14 md:h-16 flex items-center justify-between gap-4">
        {/* Brand + Live Status */}
        <Link
          href="/"
          className="flex items-center gap-2.5 md:gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary shrink-0"
        >
          <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-wider">
            KRIKBUZZ
          </span>
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm uppercase ${
              isLive
                ? 'bg-tertiary-container text-on-tertiary-container'
                : isSyncing
                ? 'bg-secondary-container text-on-secondary-container'
                : 'bg-surface-container-highest text-on-surface-variant'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isLive ? 'bg-tertiary' : isSyncing ? 'bg-secondary' : 'bg-secondary'
              }`}
            />
            <span>
              {isLive
                ? 'LIVE'
                : connectionMode === 'reconnecting'
                ? 'SYNC…'
                : connectionMode === 'connecting'
                ? 'LOADING'
                : 'DEMO'}
            </span>
          </span>
        </Link>

        {/* Desktop Primary Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-xl">
          {NAV_ITEMS.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`font-label text-label-md uppercase tracking-wider py-1 transition-colors duration-state-change ${
                  active
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 md:gap-3">
          <button
            type="button"
            onClick={handleAlertsClick}
            aria-pressed={wicketAlertsEnabled}
            aria-label={wicketAlertsEnabled ? 'Disable wicket push notifications' : 'Enable wicket push notifications'}
            title={alertNotice || (wicketAlertsEnabled ? 'Wicket alerts enabled' : 'Enable wicket alerts')}
            className={`inline-flex items-center gap-1.5 px-2.5 h-9 rounded-sm border font-label text-[11px] uppercase tracking-wider transition-colors duration-state-change ${
              wicketAlertsEnabled
                ? 'bg-primary-container border-primary text-primary'
                : 'bg-surface-container border-outline-variant text-on-surface-variant hover:border-primary hover:text-on-surface'
            }`}
          >
            {wicketAlertsEnabled ? (
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">{wicketAlertsEnabled ? 'Alerts On' : 'Alerts'}</span>
          </button>
          {auth?.user ? (
            <div className="hidden md:flex items-center gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface-container border border-outline-variant rounded-sm">
                <User className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span className="font-label text-label-sm text-on-surface uppercase tracking-wider max-w-[140px] truncate">
                  {auth.user.name}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low text-on-surface-variant border border-outline-variant rounded-sm font-label text-label-sm uppercase tracking-wider hover:border-primary hover:text-on-surface transition-colors duration-state-change"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Log Out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="hidden md:inline-flex items-center justify-center px-4 py-2 bg-surface-container text-on-surface border border-outline rounded-sm font-label text-label-md uppercase tracking-wider hover:border-primary transition-colors duration-state-change"
            >
              Sign Up / Play
            </Link>
          )}

          {/* Mobile Compact CTA + Menu Toggle */}
          <Link
            href={auth?.user ? '/live' : '/auth'}
            className="md:hidden font-label text-label-sm text-primary uppercase tracking-wider px-2 py-1"
          >
            {auth?.user ? auth.user.name.slice(0, 10) : 'PLAY'}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 bg-surface-container border border-outline-variant rounded-sm text-on-surface hover:border-primary"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="md:hidden bg-surface-container-low border-t border-outline-variant px-4 py-4 flex flex-col gap-3">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3 py-2.5 rounded-sm font-label text-label-md uppercase tracking-wider border-l-2 ${
                    active
                      ? 'bg-surface-container border-primary text-primary'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-outline-variant flex flex-col gap-2">
            {auth?.user ? (
              <div className="flex items-center justify-between px-3">
                <span className="font-label text-label-sm text-on-surface uppercase">
                  Signed in as {auth.user.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                  }}
                  className="font-label text-label-sm text-error uppercase tracking-wider"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                onClick={() => setMenuOpen(false)}
                className="w-full py-2.5 text-center bg-primary text-on-primary rounded-sm font-label text-label-md uppercase tracking-wider"
              >
                Sign Up / Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
