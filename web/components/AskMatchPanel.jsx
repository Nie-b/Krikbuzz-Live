'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Mic, MicOff, Volume2 } from 'lucide-react';
import { useApp } from '../lib/AppContext';
import { PRESET_QUESTIONS } from '../lib/sampleData';

export default function AskMatchPanel({ compact = false }) {
  const { askMatch, connectionMode, aiStatus, auth, score, loading: appLoading } = useApp();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [source, setSource] = useState(aiStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      setVoiceSupported(Boolean(SR));
    }
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  const runAsk = async (qText) => {
    const trimmed = String(qText || '').trim();
    if (!trimmed) {
      setError('Please enter a match question.');
      return;
    }
    setQuestion(trimmed);
    setLoading(true);
    setError('');
    try {
      const res = await askMatch(trimmed);
      setAnswer(res.answer);
      setSource(res.source);
    } catch (err) {
      setError(err.message || 'Unable to query match data right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runAsk(question);
  };

  const toggleVoice = () => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }

    setError('');
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    rec.onstart = () => setListening(true);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuestion(transcript);
        runAsk(transcript);
      }
    };
    rec.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed') {
        setError('Microphone permission denied. Allow mic access to use voice queries.');
      } else if (event.error !== 'aborted') {
        setError('Could not capture voice query. Please try again.');
      }
    };
    rec.onend = () => setListening(false);

    try {
      rec.start();
    } catch {
      setListening(false);
      setError('Unable to start microphone.');
    }
  };

  const speakAnswer = () => {
    if (!answer || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(answer);
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore synthesis failure
    }
  };

  const isLiveAi =
    (connectionMode === 'live' || connectionMode === 'reconnecting') &&
    (source === 'live-api' || aiStatus === 'live-api');

  return (
    <section
      id={compact ? undefined : 'ask-match'}
      aria-label="Ask the Match"
      className={
        compact
          ? 'flex flex-col gap-4'
          : 'bg-surface-container border border-outline-variant rounded-sm p-6 flex flex-col gap-5'
      }
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-label text-label-sm text-primary uppercase tracking-widest inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {isLiveAi ? 'AI CRICKET INTELLIGENCE' : 'OFFLINE MATCH DATA LOOKUP'}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full font-label text-[10px] uppercase tracking-wider shrink-0 ${
              isLiveAi
                ? 'bg-tertiary-container text-on-tertiary-container'
                : 'bg-surface-container-highest text-secondary'
            }`}
          >
            {appLoading ? 'CONNECTING' : isLiveAi ? 'API CONNECTED' : 'PREVIEW MODE'}
          </span>
        </div>
        {!compact && (
          <>
            <h2 className="font-display text-headline-lg text-on-surface uppercase">
              THE GAME HAS ANSWERS. ASK.
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {isLiveAi
                ? 'Type or use voice input — grounded strictly in stored match data via the Krikbuzz AI service.'
                : 'Type or use voice input — backend offline, answering deterministically from local sample data.'}
            </p>
          </>
        )}
      </div>

      {/* Preset Question Chips */}
      <div className="flex flex-wrap gap-2">
        {PRESET_QUESTIONS.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={loading || appLoading}
            onClick={() => runAsk(preset)}
            className="min-h-[36px] px-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-sm font-body text-body-sm text-on-surface hover:border-primary transition-colors duration-state-change text-left disabled:opacity-50"
          >
            {preset}
          </button>
        ))}
      </div>

      {/* Grounded Answer Box / Empty Prompt */}
      <div
        role="status"
        aria-live="polite"
        className="bg-surface-container-low border border-outline-variant rounded-sm p-4 flex flex-col gap-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-sm text-primary uppercase">
            {isLiveAi ? 'ANALYST BRIEF' : 'MATCH DATA SUMMARY'}
          </span>
          {answer && (
            <button
              type="button"
              onClick={speakAnswer}
              aria-label="Read answer aloud"
              className="inline-flex items-center gap-1 font-label text-[10px] uppercase text-on-surface-variant hover:text-primary transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Read</span>
            </button>
          )}
        </div>
        {loading ? (
          <p className="font-body text-body-md text-on-surface-variant">
            Querying match telemetry…
          </p>
        ) : answer ? (
          <p className="font-body text-body-md text-on-surface">{answer}</p>
        ) : (
          <p className="font-body text-body-md text-on-surface-variant">
            {appLoading || !score
              ? 'Loading live match context…'
              : `Innings ${score.innings} is at ${score.runs}/${score.wickets} (${score.overs} overs). Pick a quick question, type, or tap the mic to ask by voice.`}
          </p>
        )}
      </div>

      {listening && (
        <p role="status" className="font-label text-label-sm text-primary uppercase">
          Listening… speak your question now.
        </p>
      )}

      {error && (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}{' '}
          {(connectionMode === 'live' || connectionMode === 'reconnecting') && !auth?.user && (
            <Link href="/auth" className="underline text-primary ml-1">
              Sign in
            </Link>
          )}
        </p>
      )}

      {/* Working Submit Form with Voice Mic on BOTH Desktop & Mobile */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={appLoading}
          maxLength={300}
          aria-label="Ask a question about this match"
          placeholder={listening ? 'Listening…' : 'Ask about run rate, top scorer...'}
          className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-sm text-on-surface font-body text-body-md placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:opacity-50"
        />
        <button
          type="button"
          onClick={toggleVoice}
          disabled={appLoading}
          aria-label={listening ? 'Stop voice input' : 'Ask with voice'}
          aria-pressed={listening}
          title={voiceSupported ? 'Voice Ask the Match' : 'Voice input requires Chrome/Edge'}
          className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-sm border transition-colors duration-state-change shrink-0 ${
            listening
              ? 'bg-error border-error text-on-error'
              : 'bg-surface-container-low border-outline-variant text-on-surface hover:border-primary hover:text-primary'
          }`}
        >
          {listening ? (
            <MicOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Mic className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
        <button
          type="submit"
          disabled={loading || appLoading}
          className="min-h-[44px] px-4 py-2.5 bg-primary text-on-primary rounded-sm font-label text-label-md uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change disabled:opacity-50 shrink-0"
        >
          {loading ? '…' : 'Ask'}
        </button>
      </form>
    </section>
  );
}
