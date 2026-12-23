'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Send } from 'lucide-react';
import { useApp } from '../lib/AppContext';
import { formatTime } from '../lib/api';

export default function FanChatPanel({ compact = false }) {
  const { chat, sendChat, connectionMode, auth, loading: appLoading } = useApp();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [chat.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('Type a message before sending.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await sendChat(text);
      setText('');
    } catch (err) {
      setError(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const isLive = connectionMode === 'live' || connectionMode === 'reconnecting';

  return (
    <section
      aria-label="Fan Community Chat"
      className={
        compact
          ? 'flex flex-col gap-3'
          : 'bg-surface-container-low border border-outline-variant rounded-sm p-6 flex flex-col gap-4'
      }
    >
      <div className="flex items-center justify-between border-b border-outline-variant pb-3">
        <div>
          <span className="font-label text-label-sm text-tertiary uppercase block">
            {isLive ? 'REAL-TIME · AI MODERATED' : 'LOCAL PREVIEW CHAT'}
          </span>
          <h2 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase">
            FAN COMMUNITY
          </h2>
        </div>
        <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
          {chat.length} MSG{chat.length === 1 ? '' : 'S'}
        </span>
      </div>

      <div
        ref={feedRef}
        aria-live="polite"
        className={`flex flex-col gap-3 overflow-y-auto pr-1 ${compact ? 'max-h-64' : 'max-h-72'}`}
      >
        {appLoading ? (
          <p className="font-body text-body-sm text-on-surface-variant py-4">
            Loading fan chat…
          </p>
        ) : chat.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant py-4">
            No messages yet. Be the first to react to the match!
          </p>
        ) : (
          chat.map((msg, idx) => {
            const isOwn =
              (auth?.user?.name && msg.name === auth.user.name) || msg.name === 'YOU';
            return (
              <div
                key={`${msg.at || idx}-${idx}`}
                className={`flex flex-col gap-0.5 pb-2.5 ${
                  idx < chat.length - 1 ? 'border-b border-outline-variant' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-label text-label-sm uppercase ${
                      isOwn ? 'text-primary' : idx % 2 === 0 ? 'text-secondary' : 'text-on-surface'
                    }`}
                  >
                    {msg.name}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {formatTime(msg.at)}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface break-words">{msg.text}</p>
              </div>
            );
          })
        )}
      </div>

      {error && (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}{' '}
          {isLive && !auth?.user && (
            <Link href="/auth" className="underline text-primary ml-1">
              Sign in
            </Link>
          )}
        </p>
      )}

      {/* Working Chat Composer on BOTH Desktop & Mobile */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={appLoading}
            maxLength={300}
            aria-label="Fan chat message"
            placeholder="Join the live match chat..."
            className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2.5 bg-surface-container border border-outline-variant rounded-sm text-on-surface font-body text-body-md placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={sending || appLoading}
            aria-label="Send chat message"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 bg-primary text-on-primary rounded-sm hover:bg-on-primary-container transition-colors duration-state-change disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <span className="font-body text-[11px] text-on-surface-variant">
          Rate limit: 5 messages / 10 seconds · Abuse blocked automatically.
        </span>
      </form>
    </section>
  );
}
