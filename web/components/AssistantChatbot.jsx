'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MessageSquare, X, Send, Sparkles, Bot, RotateCcw } from 'lucide-react';
import { useApp } from '../lib/AppContext';

const INITIAL_MESSAGE = {
  role: 'assistant',
  text: "Hi! I'm Krikbuzz Assistant. Ask me anything about the live match, predictions & points, chat rules, voice queries, wicket alerts, offline PWA, or just chat about cricket!",
  source: 'welcome',
};

const QUICK_CHIPS = [
  'How do predictions work?',
  'What is the current score?',
  'How do wicket alerts work?',
  'Chat & moderation rules',
];

export default function AssistantChatbot() {
  const { sendAssistantMessage, connectionMode, wicketToast, dismissWicketToast } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [open, messages.length, sending]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const sendMessage = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || sending) return;

    const userMsg = { role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await sendAssistantMessage(
        text,
        nextHistory.map((m) => ({ role: m.role, content: m.text }))
      );
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, source: res.source },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Sorry, I hit a quick snag. Please try asking again in a moment.',
          source: 'error',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setInput('');
  };

  const isLive = connectionMode === 'live' || connectionMode === 'reconnecting';

  return (
    <>
      {/* Global Live Wicket Toast Banner */}
      {wicketToast && (
        <div
          role="alert"
          className="fixed top-16 md:top-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-error-container border-2 border-error rounded-sm p-4 shadow-lg flex items-start justify-between gap-3 delivery-enter"
        >
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-error-container uppercase tracking-widest">
              WICKET! · {wicketToast.overs} OVERS
            </span>
            <p className="font-body text-body-sm text-on-error-container">
              <strong>{wicketToast.bowler}</strong> removes <strong>{wicketToast.batter}</strong>. Score is now{' '}
              <strong className="tabular-nums">
                {wicketToast.total}/{wicketToast.wkts}
              </strong>
              .
            </p>
            <Link
              href="/live"
              onClick={dismissWicketToast}
              className="font-label text-[11px] text-primary uppercase underline mt-1 w-fit"
            >
              Open Live Center
            </Link>
          </div>
          <button
            type="button"
            onClick={dismissWicketToast}
            aria-label="Dismiss wicket alert"
            className="text-on-error-container hover:text-on-surface p-1"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Floating AI Assistant Chatbot (Bottom-Right) */}
      <div className="fixed bottom-16 md:bottom-6 right-4 md:right-6 z-50 flex flex-col items-end gap-3">
        {open && (
          <section
            role="dialog"
            aria-modal="false"
            aria-label="Krikbuzz AI Assistant"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
            }}
            className="w-[calc(100vw-2rem)] sm:w-[370px] h-[460px] max-h-[70vh] bg-surface-container-low border border-outline rounded-sm flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="bg-surface-container border-b border-outline-variant px-4 py-3 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-sm bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-title text-title-lg text-on-surface leading-tight">
                    Krikbuzz Assistant
                  </h2>
                  <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-variant inline-flex items-center gap-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isLive ? 'bg-tertiary' : 'bg-secondary'
                      }`}
                    />
                    {isLive ? 'AI CONNECTED' : 'LOCAL HELPER MODE'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  title="New chat"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Messages */}
            <div
              ref={listRef}
              aria-live="polite"
              className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3"
            >
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col gap-1 ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] px-3.5 py-2.5 rounded-sm font-body text-body-sm whitespace-pre-line break-words ${
                      m.role === 'user'
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container border border-outline-variant text-on-surface'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2 rounded-sm bg-surface-container border border-outline-variant font-body text-body-sm text-on-surface-variant">
                    Thinking…
                  </div>
                </div>
              )}

              {messages.length === 1 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendMessage(chip)}
                      className="px-2.5 py-1.5 bg-surface-container border border-outline-variant rounded-sm font-body text-xs text-on-surface hover:border-primary transition-colors text-left"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-outline-variant bg-surface p-3 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                aria-label="Message Krikbuzz Assistant"
                placeholder="Ask a doubt, FAQ, or chat..."
                className="flex-1 min-w-0 min-h-[40px] px-3 py-2 bg-surface-container-low border border-outline-variant rounded-sm text-on-surface font-body text-body-sm placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message to assistant"
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center bg-primary text-on-primary rounded-sm hover:bg-on-primary-container transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </section>
        )}

        {/* Launcher Button */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close Krikbuzz Assistant' : 'Open Krikbuzz Assistant'}
          className="inline-flex items-center gap-2 px-4 h-12 bg-primary text-on-primary rounded-sm border border-primary font-label text-label-sm uppercase tracking-wider hover:bg-on-primary-container transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {open ? (
            <>
              <X className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Close</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>AI Help</span>
              <MessageSquare className="w-4 h-4 sm:hidden" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </>
  );
}
