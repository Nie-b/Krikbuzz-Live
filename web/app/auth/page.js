'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, LogOut, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../lib/AppContext';
import MobileBottomNav from '../../components/MobileBottomNav';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth, login, signup, logout, connectionMode } = useApp();

  const initialMode = searchParams.get('mode') === 'signin' ? 'signin' : 'signup';
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'signin' || paramMode === 'signup') {
      setMode(paramMode);
    }
  }, [searchParams]);

  const switchMode = (next) => {
    setMode(next);
    setFieldErrors({});
    setFormError('');
    setSuccessMsg('');
  };

  const validate = () => {
    const errs = {};
    if (mode === 'signup' && name.trim().length < 2) {
      errs.name = 'Enter your name (at least 2 characters).';
    }
    if (!EMAIL_RE.test(email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res =
        mode === 'signup'
          ? await signup({ name: name.trim(), email: email.trim(), password })
          : await login({ email: email.trim(), password });

      setSuccessMsg(
        res.mode === 'live'
          ? `Welcome, ${res.user.name}! Redirecting to Live Match Center…`
          : `Preview session created for ${res.user.name} (backend server offline). Redirecting…`
      );
      setTimeout(() => {
        router.push('/live');
      }, 650);
    } catch (err) {
      setFormError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface text-on-surface pb-14 md:pb-0">
      {/* Left 6 Cols: Cinematic Stadium Atmosphere */}
      <div className="lg:col-span-6 relative hidden lg:flex flex-col justify-between p-12 border-r border-outline-variant bg-surface-container-lowest overflow-hidden">
        <img
          src="/images/stadium_floodlights_pitch.jpg"
          alt="Cricket stadium at night under floodlights"
          className="w-full h-72 object-cover rounded-sm border border-outline-variant"
        />

        <div className="flex flex-col gap-4 max-w-lg">
          <span className="font-label text-label-md text-primary uppercase tracking-widest">
            KRIKBUZZ LIVE
          </span>
          <h1 className="font-display text-display-xl text-on-surface uppercase text-balance">
            {mode === 'signup' ? 'SIGN UP TO PLAY.' : 'WELCOME BACK.'}
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant">
            Predict every over, climb the match leaderboard, and join live fan commentary — all
            with one free account.
          </p>
        </div>

        <div className="flex items-center gap-6 border-t border-outline-variant pt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-label text-label-md text-on-surface-variant hover:text-on-surface uppercase"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Homepage</span>
          </Link>
          <Link
            href="/live"
            className="font-label text-label-md text-primary hover:underline uppercase ml-auto"
          >
            Explore Live Match
          </Link>
        </div>
      </div>

      {/* Right 6 Cols: Auth Form */}
      <main id="main-content" className="lg:col-span-6 flex items-center justify-center p-6 sm:p-8 lg:p-16 bg-surface-container-low">
        <div className="w-full max-w-md flex flex-col gap-7">
          {/* Top Bar */}
          <div className="flex items-center justify-between border-b border-outline-variant pb-4">
            <Link
              href="/"
              className="font-display text-headline-lg-mobile sm:text-headline-lg text-on-surface tracking-wider"
            >
              KRIKBUZZ LIVE
            </Link>
            <div
              className="flex items-center gap-4"
              role="tablist"
              aria-label="Authentication mode"
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  const next = mode === 'signup' ? 'signin' : 'signup';
                  switchMode(next);
                  document.getElementById(`auth-tab-${next}`)?.focus();
                }
              }}
            >
              <button
                id="auth-tab-signup"
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                tabIndex={mode === 'signup' ? 0 : -1}
                onClick={() => switchMode('signup')}
                className={`font-label text-label-md uppercase pb-1 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  mode === 'signup'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Sign Up
              </button>
              <button
                id="auth-tab-signin"
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                tabIndex={mode === 'signin' ? 0 : -1}
                onClick={() => switchMode('signin')}
                className={`font-label text-label-md uppercase pb-1 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  mode === 'signin'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Sign In
              </button>
            </div>
          </div>

          {connectionMode === 'offline' && (
            <div className="px-4 py-3 bg-surface-container border border-outline-variant rounded-sm text-body-sm text-on-surface-variant">
              <span className="font-label text-label-sm text-secondary uppercase block mb-0.5">
                Preview Session Mode
              </span>
              Backend API is not running on localhost:4000. Signing in creates a local browser
              preview profile only (no passwords stored).
            </div>
          )}

          {auth?.user ? (
            <div className="bg-surface-container border border-primary rounded-sm p-6 flex flex-col gap-5">
              <div className="flex items-center gap-2 text-primary font-label text-label-sm uppercase">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {auth.isPreviewSession ? 'PREVIEW SESSION ACTIVE' : 'SIGNED IN'}
                </span>
              </div>
              <div>
                <h2 className="font-display text-display-md-mobile text-on-surface uppercase">
                  {auth.user.name}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">{auth.user.email}</p>
              </div>
              <div className="flex flex-col gap-3">
                <Link
                  href="/live"
                  className="w-full py-3.5 text-center bg-primary text-on-primary rounded-sm font-label text-label-lg uppercase tracking-wider hover:bg-on-primary-container transition-colors"
                >
                  Go To Live Match Center
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full py-3 inline-flex items-center justify-center gap-2 bg-surface-container-low text-on-surface border border-outline rounded-sm font-label text-label-md uppercase tracking-wider hover:border-error hover:text-error transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <div>
                <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-surface uppercase">
                  {mode === 'signup' ? 'CREATE ACCOUNT' : 'WELCOME BACK'}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  {mode === 'signup'
                    ? 'Start predicting overs and tracking your points.'
                    : 'Sign in to resume your live over predictions.'}
                </p>
              </div>

              {mode === 'signup' && (
                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface uppercase tracking-wider">
                    Name
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                    }}
                    placeholder="Arjun Mehta"
                    autoComplete="name"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'err-name' : undefined}
                    className={`w-full px-4 py-3 bg-surface-container border rounded-sm text-on-surface font-body text-body-md placeholder:text-on-surface-variant focus:ring-1 focus:outline-none ${
                      fieldErrors.name
                        ? 'border-error focus:border-error focus:ring-error'
                        : 'border-outline-variant focus:border-primary focus:ring-primary'
                    }`}
                  />
                  {fieldErrors.name && (
                    <span id="err-name" role="alert" className="font-body text-body-sm text-error">
                      {fieldErrors.name}
                    </span>
                  )}
                </label>
              )}

              <label className="flex flex-col gap-2">
                <span className="font-label text-label-md text-on-surface uppercase tracking-wider">
                  Email
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="arjun@krikbuzz.live"
                  autoComplete="email"
                  inputMode="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'err-email' : undefined}
                  className={`w-full px-4 py-3 bg-surface-container border rounded-sm text-on-surface font-body text-body-md placeholder:text-on-surface-variant focus:ring-1 focus:outline-none ${
                    fieldErrors.email
                      ? 'border-error focus:border-error focus:ring-error'
                      : 'border-outline-variant focus:border-primary focus:ring-primary'
                  }`}
                />
                {fieldErrors.email && (
                  <span id="err-email" role="alert" className="font-body text-body-sm text-error">
                    {fieldErrors.email}
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-2">
                <span className="font-label text-label-md text-on-surface uppercase tracking-wider">
                  Password
                </span>
                <div className="relative flex items-center">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password)
                        setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder={
                      mode === 'signup' ? 'Create a password (6+ chars)' : 'Enter your password'
                    }
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'err-password' : undefined}
                    className={`w-full pl-4 pr-11 py-3 bg-surface-container border rounded-sm text-on-surface font-body text-body-md placeholder:text-on-surface-variant focus:ring-1 focus:outline-none ${
                      fieldErrors.password
                        ? 'border-error focus:border-error focus:ring-error'
                        : 'border-outline-variant focus:border-primary focus:ring-primary'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <span id="err-password" role="alert" className="font-body text-body-sm text-error">
                    {fieldErrors.password}
                  </span>
                )}
              </label>

              {formError && (
                <p role="alert" className="font-body text-body-sm text-error bg-error-container border border-error rounded-sm px-3.5 py-2.5">
                  {formError}
                </p>
              )}
              {successMsg && (
                <p role="status" className="font-body text-body-sm text-tertiary bg-tertiary-container border border-tertiary rounded-sm px-3.5 py-2.5">
                  {successMsg}
                </p>
              )}

              <div className="flex flex-col gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-primary text-on-primary rounded-sm font-label text-label-lg uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change disabled:opacity-50"
                >
                  {submitting
                    ? mode === 'signup'
                      ? 'Creating Account…'
                      : 'Signing In…'
                    : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In To Play'}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}
                  className="w-full py-3 bg-surface-container text-on-surface border border-outline rounded-sm font-label text-label-md uppercase tracking-wider hover:border-primary transition-colors duration-state-change"
                >
                  {mode === 'signup'
                    ? 'Have An Account? Sign In'
                    : 'New Here? Create Account'}
                </button>
              </div>
            </form>
          )}

          <div className="lg:hidden pt-2 border-t border-outline-variant flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-on-surface uppercase"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Homepage
            </Link>
            <Link href="/live" className="font-label text-label-sm text-primary uppercase">
              Live Match →
            </Link>
          </div>
        </div>
      </main>

      <MobileBottomNav />
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center font-label uppercase">
          Loading…
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
