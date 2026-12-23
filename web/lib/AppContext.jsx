'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiFetch, WS_URL } from './api';
import {
  SAMPLE_BALLS,
  SAMPLE_CHAT,
  SAMPLE_LEADERBOARD,
  SAMPLE_SCORE,
  SAMPLE_SUMMARIES,
  localMatchDataLookup,
} from './sampleData';

const AppContext = createContext(null);

const BAD_WORDS_RE = /\b(fuck\w*|shit\w*|bitch\w*|bastard|asshole|idiot|stupid|kill yourself|hate you|trash)\b/i;

function getUserKey(auth) {
  return auth?.user?.id || auth?.user?.email || 'guest';
}

function localAssistantReply(message, score, balls, summaries) {
  const q = String(message || '').trim().toLowerCase();
  const s = score || SAMPLE_SCORE;
  const sum = (summaries && summaries[0]) || SAMPLE_SUMMARIES[0];

  if (/^(hi|hello|hey|good morning|good evening|good afternoon|yo|sup)\b/.test(q)) {
    return "Hey! I'm your Krikbuzz Assistant. Ask me anything about the match, predictions, leaderboard scoring, chat rules, voice queries, wicket alerts, offline mode, or just chat about cricket!";
  }
  if (/how are you|what's up|who are you|what can you do|help/.test(q)) {
    return "I'm doing great and tracking the match! I can help you with:\n• Live score, run rate & top stats\n• How predictions (0–5, 6–10, 11+) and points (10/3/0) work\n• Fan chat rules (5 msg/10s, AI moderation)\n• Voice 'Ask the Match', wicket push alerts & offline PWA\n• Navigating Home, Live Match, Recap & Auth";
  }
  if (/predict|bucket|points|scoring|locked|over\s*\d+/.test(q)) {
    return "Before each over starts, pick a run bracket: 0–5, 6–10, or 11+. Exact match earns 10 points, adjacent bracket earns 3 points, and anything else earns 0. Predictions lock when the over starts (one per fan per over).";
  }
  if (/leaderboard|rank|podium/.test(q)) {
    return "The leaderboard ranks fans dynamically by total points earned from over predictions. Open Innings & Ranks (/recap) to see the top 3 podium and full standings.";
  }
  if (/chat|rate limit|moderat|block|422|429|abuse/.test(q)) {
    return "Fan Chat is real-time and moderated automatically. Abusive messages are blocked with HTTP 422, and the rate limit is 5 messages every 10 seconds (HTTP 429).";
  }
  if (/voice|mic|microphone|speech|speak|read/.test(q)) {
    return "On the Live Match page (/live), click the mic icon inside 'Ask the Match' to ask questions by voice using your browser's Web Speech API. You can also click 'Read' to hear the answer spoken aloud.";
  }
  if (/notif|alert|push|wicket|bell/.test(q)) {
    return "Click the bell icon ('Alerts') in the header to enable browser push notifications for wickets. Whenever a wicket falls, you'll receive an alert plus an in-app wicket toast banner.";
  }
  if (/offline|pwa|install|cache|service worker/.test(q)) {
    return "Krikbuzz Live is an installable PWA. Our Service Worker caches the app shell and latest scorecard snapshot (along with local storage) so you can still view the scorecard even when offline.";
  }
  if (/redis|scale|g1|websocket|reconnect|since/.test(q)) {
    return "For G1 scaling, Redis pub/sub broadcasts events across 2+ API instances and elects a single simulator leader. When reconnecting, the client passes ?since=<seq> to replay missed balls in order before live ones.";
  }
  if (/summary|recap|highlight|g2|innings/.test(q)) {
    return "When an innings ends (20 overs or 10 wickets), the AI service writes 3 grounded highlights from stored match stats and broadcasts an innings_summary event. View them anytime on /recap.";
  }
  if (/sign ?up|log ?in|sign ?in|auth|account|admin|role/.test(q)) {
    return "Use /auth to sign up or log in. Accounts get the 'fan' role by default; signing up with ADMIN_EMAIL grants the 'admin' role (required for POST /api/matches/:id/simulate).";
  }
  if (/score|runs|wickets|overs|run rate|top scorer|batter|bowler|boundary|four|six/.test(q)) {
    return localMatchDataLookup(message, s, balls, summaries);
  }
  if (/thank|thanks|bye|cool|awesome|nice|great/.test(q)) {
    return "You're welcome! Enjoy the match and good luck calling the next over.";
  }
  return `I'm currently in offline preview helper mode. Right now Innings ${s.innings} is at ${s.runs}/${s.wickets} (${s.overs} overs, RR ${Number(s.runRate).toFixed(2)}). Ask me about predictions, leaderboard, chat rules, voice queries, wicket alerts, offline PWA, or connect the backend AI service for open-ended conversation!`;
}

export function AppProvider({ children }) {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connectionMode, setConnectionMode] = useState('connecting'); // 'live' | 'reconnecting' | 'connecting' | 'offline'
  const [apiError, setApiError] = useState('');
  const [score, setScore] = useState(null);
  const [balls, setBalls] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [chat, setChat] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [lockedPredictions, setLockedPredictions] = useState({}); // key: `${userKey}-${innings}-${over}` -> bucket
  const [aiStatus, setAiStatus] = useState('offline-lookup'); // 'live-api' | 'offline-lookup'
  const [lastScoredEvent, setLastScoredEvent] = useState(null); // { innings, over, at }
  const [wicketAlertsEnabled, setWicketAlertsEnabled] = useState(false);
  const [wicketToast, setWicketToast] = useState(null); // { overs, batter, bowler, total, wkts, at }
  const [swReady, setSwReady] = useState(false);

  const lastSeqRef = useRef(0);
  const authRef = useRef(null);
  const wicketAlertsRef = useRef(false);
  authRef.current = auth;
  wicketAlertsRef.current = wicketAlertsEnabled;

  // Register PWA Service Worker for offline scorecard & push notifications
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => setSwReady(true))
      .catch(() => {});
  }, []);

  // Hydrate auth, locally saved preview predictions & notification preference
  useEffect(() => {
    try {
      const savedAuth = localStorage.getItem('kb');
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (parsed?.user) setAuth(parsed);
      }
      const savedPreds = localStorage.getItem('kb_preds_v2');
      if (savedPreds) {
        setLockedPredictions(JSON.parse(savedPreds));
      }
      const savedAlerts = localStorage.getItem('kb_wicket_alerts');
      if (savedAlerts === 'true' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        setWicketAlertsEnabled(true);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  const notifyWicket = useCallback(async (ball) => {
    const toast = {
      overs: ball.overs,
      batter: ball.batter,
      bowler: ball.bowler,
      total: ball.total,
      wkts: ball.wkts,
      at: Date.now(),
    };
    setWicketToast(toast);
    setTimeout(() => {
      setWicketToast((prev) => (prev?.at === toast.at ? null : prev));
    }, 8000);

    if (!wicketAlertsRef.current || typeof window === 'undefined' || typeof Notification === 'undefined') {
      return;
    }
    if (Notification.permission !== 'granted') return;

    const title = `WICKET! ${ball.total}/${ball.wkts} (${ball.overs})`;
    const body = `${ball.bowler} removes ${ball.batter}! Tap to open Krikbuzz Live.`;
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon.svg',
          badge: '/icons/icon.svg',
          tag: `wicket-${ball.seq}`,
          data: { url: '/live' },
        });
      } else {
        new Notification(title, { body, icon: '/icons/icon.svg' });
      }
    } catch {
      // ignore browser notification failures
    }
  }, []);

  const toggleWicketAlerts = useCallback(async () => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      throw new Error('Browser notifications are not supported on this device.');
    }
    if (wicketAlertsEnabled) {
      setWicketAlertsEnabled(false);
      try {
        localStorage.setItem('kb_wicket_alerts', 'false');
      } catch {}
      return { enabled: false };
    }
    const perm =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
    if (perm !== 'granted') {
      throw new Error('Notification permission denied. Enable notifications in browser settings.');
    }
    setWicketAlertsEnabled(true);
    try {
      localStorage.setItem('kb_wicket_alerts', 'true');
    } catch {}
    return { enabled: true };
  }, [wicketAlertsEnabled]);

  const syncUserPredictions = useCallback(async (userAuth) => {
    if (!userAuth?.token) return;
    try {
      const res = await apiFetch('/api/matches/demo/predictions', { token: userAuth.token });
      if (Array.isArray(res?.predictions)) {
        const userKey = getUserKey(userAuth);
        setLockedPredictions((prev) => {
          const next = { ...prev };
          for (const p of res.predictions) {
            next[`${userKey}-${p.innings}-${p.over}`] = p.bucket;
          }
          return next;
        });
      }
    } catch {
      // ignore if endpoint unavailable or unauthorized
    }
  }, []);

  const refreshLiveMeta = useCallback(async () => {
    try {
      const [scRes, lbRes] = await Promise.all([
        apiFetch('/api/matches/demo/score'),
        apiFetch('/api/matches/demo/leaderboard'),
      ]);
      if (scRes && typeof scRes.runs === 'number') {
        setScore(scRes);
      }
      if (Array.isArray(lbRes?.leaderboard)) {
        setLeaderboard(
          [...lbRes.leaderboard]
            .sort((a, b) => b.points - a.points)
            .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
        );
      }
      setApiError('');
    } catch {
      setApiError('Unable to refresh live match data.');
    }
  }, []);

  // Connect to Express API + WebSocket if running; otherwise cleanly enter offline preview mode
  useEffect(() => {
    let ws = null;
    let reconnectTimer = null;
    let dead = false;
    let hadLiveConnection = false;

    const addBall = (b) => {
      setBalls((prev) => {
        if (prev.some((x) => x.seq === b.seq)) return prev;
        return [...prev, b].sort((a, c) => a.seq - c.seq).slice(-120);
      });
    };

    const loadSampleFallback = () => {
      try {
        const cached = localStorage.getItem('kb_offline_scorecard');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.score) {
            setScore(parsed.score);
            setBalls(Array.isArray(parsed.balls) && parsed.balls.length > 0 ? parsed.balls : SAMPLE_BALLS);
            setLeaderboard(Array.isArray(parsed.leaderboard) ? parsed.leaderboard : SAMPLE_LEADERBOARD);
            setSummaries(Array.isArray(parsed.summaries) ? parsed.summaries : SAMPLE_SUMMARIES);
            setChat(SAMPLE_CHAT);
            setConnectionMode('offline');
            setAiStatus('offline-lookup');
            setLoading(false);
            return;
          }
        }
      } catch {
        // ignore corrupted cache
      }
      setScore(SAMPLE_SCORE);
      setBalls(SAMPLE_BALLS);
      setLeaderboard(SAMPLE_LEADERBOARD);
      setChat(SAMPLE_CHAT);
      setSummaries(SAMPLE_SUMMARIES);
      setConnectionMode('offline');
      setAiStatus('offline-lookup');
      setLoading(false);
    };

    const openWs = () => {
      if (dead) return;
      try {
        ws = new WebSocket(`${WS_URL}/ws?matchId=demo&since=${lastSeqRef.current}`);
      } catch {
        if (!hadLiveConnection) loadSampleFallback();
        return;
      }

      ws.onopen = () => {
        if (dead) return;
        hadLiveConnection = true;
        setConnectionMode('live');
        setAiStatus('live-api');
        setApiError('');
      };

      ws.onmessage = (event) => {
        try {
          const m = JSON.parse(event.data);
          if (m.type === 'ball') {
            lastSeqRef.current = Math.max(lastSeqRef.current, m.seq);
            addBall(m);
            if (m.wicket) notifyWicket(m);
            refreshLiveMeta();
          } else if (m.type === 'commentary') {
            setBalls((prev) => prev.map((b) => (b.seq === m.seq ? { ...b, commentary: m.text } : b)));
          } else if (m.type === 'innings_summary') {
            setSummaries((prev) => [m, ...prev.filter((x) => x.innings !== m.innings)].slice(0, 5));
          } else if (m.type === 'chat') {
            setChat((prev) => [...prev, m].slice(-50));
          } else if (m.type === 'over_scored') {
            setLastScoredEvent({ innings: m.innings, over: m.over, at: Date.now() });
            refreshLiveMeta();
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        if (!hadLiveConnection && !dead) {
          loadSampleFallback();
        }
      };

      ws.onclose = () => {
        if (dead) return;
        if (hadLiveConnection) {
          setConnectionMode('reconnecting');
          reconnectTimer = setTimeout(openWs, 1500);
        } else {
          loadSampleFallback();
        }
      };
    };

    (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      try {
        const s = await apiFetch('/api/matches/demo/score', { signal: controller.signal });
        clearTimeout(timeout);
        if (dead) return;

        // Server is live: load EXACT real data (including real empty arrays!)
        setScore(s);
        const since = Math.max(0, (s.seq || 0) - 40);
        const [ballsRes, chatRes, sumRes, lbRes] = await Promise.all([
          apiFetch(`/api/matches/demo/balls?since=${since}`),
          apiFetch('/api/matches/demo/chat'),
          apiFetch('/api/matches/demo/summaries'),
          apiFetch('/api/matches/demo/leaderboard'),
        ]);
        if (dead) return;

        setBalls(Array.isArray(ballsRes?.balls) ? ballsRes.balls.sort((a, b) => a.seq - b.seq) : []);
        lastSeqRef.current = s.seq || 0;
        setChat(Array.isArray(chatRes?.messages) ? chatRes.messages : []);
        setSummaries(Array.isArray(sumRes?.summaries) ? sumRes.summaries : []);
        setLeaderboard(
          Array.isArray(lbRes?.leaderboard)
            ? [...lbRes.leaderboard]
                .sort((a, b) => b.points - a.points)
                .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
            : []
        );
        setConnectionMode('live');
        setAiStatus('live-api');
        setApiError('');
        setLoading(false);

        if (authRef.current?.token) {
          syncUserPredictions(authRef.current);
        }
        openWs();
      } catch {
        clearTimeout(timeout);
        if (dead) return;
        loadSampleFallback();
      }
    })();

    return () => {
      dead = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [refreshLiveMeta, syncUserPredictions, notifyWicket]);

  // Persist latest live scorecard snapshot for offline PWA usage
  useEffect(() => {
    if (connectionMode === 'live' && score) {
      try {
        localStorage.setItem(
          'kb_offline_scorecard',
          JSON.stringify({ score, balls: balls.slice(-40), leaderboard, summaries, savedAt: Date.now() })
        );
      } catch {
        // ignore storage quota errors
      }
    }
  }, [connectionMode, score, balls, leaderboard, summaries]);

  // Sync server-side locked predictions whenever user logs in while connected
  useEffect(() => {
    if (connectionMode === 'live' && auth?.token) {
      syncUserPredictions(auth);
    }
  }, [connectionMode, auth, syncUserPredictions]);

  const login = useCallback(async ({ email, password }) => {
    try {
      const res = await apiFetch('/api/auth/login', { body: { email, password } });
      localStorage.setItem('kb', JSON.stringify(res));
      setAuth(res);
      return { ok: true, mode: 'live', user: res.user };
    } catch (err) {
      if (err.status) throw err;
      const name = email.split('@')[0].replace(/[._-]+/g, '_').toUpperCase().slice(0, 20) || 'FAN';
      const localSession = {
        token: null,
        isPreviewSession: true,
        user: { id: 'preview-' + email.toLowerCase(), email, name, role: 'fan' },
      };
      localStorage.setItem('kb', JSON.stringify(localSession));
      setAuth(localSession);
      return { ok: true, mode: 'preview', user: localSession.user };
    }
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    try {
      const res = await apiFetch('/api/auth/signup', { body: { name, email, password } });
      localStorage.setItem('kb', JSON.stringify(res));
      setAuth(res);
      return { ok: true, mode: 'live', user: res.user };
    } catch (err) {
      if (err.status) throw err;
      const localSession = {
        token: null,
        isPreviewSession: true,
        user: { id: 'preview-' + email.toLowerCase(), email, name: name.trim().slice(0, 40), role: 'fan' },
      };
      localStorage.setItem('kb', JSON.stringify(localSession));
      setAuth(localSession);
      return { ok: true, mode: 'preview', user: localSession.user };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('kb');
    setAuth(null);
  }, []);

  const getLockedBucketFor = useCallback(
    (innings, over) => {
      const userKey = getUserKey(auth);
      return lockedPredictions[`${userKey}-${innings}-${over}`] || null;
    },
    [auth, lockedPredictions]
  );

  const submitPrediction = useCallback(
    async (bucket) => {
      if (!score) throw new Error('Match data is still loading.');
      const innings = score.innings;
      const over = score.predictOver;
      const userKey = getUserKey(authRef.current);
      const key = `${userKey}-${innings}-${over}`;

      if (lockedPredictions[key]) {
        throw new Error(`Prediction already locked for Over ${over + 1} (${lockedPredictions[key]}).`);
      }

      if (connectionMode === 'live' || connectionMode === 'reconnecting') {
        if (!authRef.current?.token) {
          throw new Error('Sign in to lock your live over prediction and earn leaderboard points.');
        }
        await apiFetch('/api/matches/demo/predictions', {
          body: { innings, over, bucket },
          token: authRef.current.token,
        });
      }

      const next = { ...lockedPredictions, [key]: bucket };
      setLockedPredictions(next);
      try {
        localStorage.setItem('kb_preds_v2', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { innings, over, bucket, mode: connectionMode === 'offline' ? 'offline' : 'live' };
    },
    [score, lockedPredictions, connectionMode]
  );

  const sendChat = useCallback(
    async (rawText) => {
      const text = String(rawText || '').trim().slice(0, 300);
      if (!text) throw new Error('Please enter a message before sending.');

      if (connectionMode === 'live' || connectionMode === 'reconnecting') {
        if (!authRef.current?.token) {
          throw new Error('Sign in to post in the live fan chat.');
        }
        // Let the server enforce rate limit (429) and AI moderation (422)
        await apiFetch('/api/matches/demo/chat', {
          body: { text },
          token: authRef.current.token,
        });
        return { ok: true, mode: 'live' };
      }

      // Offline preview mode only
      if (BAD_WORDS_RE.test(text)) {
        throw new Error('Message blocked by preview moderation filter.');
      }
      const name = authRef.current?.user?.name || 'YOU';
      const entry = { name, text, at: new Date().toISOString() };
      setChat((prev) => [...prev, entry].slice(-50));
      return { ok: true, mode: 'preview' };
    },
    [connectionMode]
  );

  const askMatch = useCallback(
    async (rawQuestion) => {
      const question = String(rawQuestion || '').trim().slice(0, 300);
      if (!question) throw new Error('Please enter a question about the match.');

      if (connectionMode === 'live' || connectionMode === 'reconnecting') {
        if (!authRef.current?.token) {
          throw new Error('Sign in to query the live AI match analyst.');
        }
        const res = await apiFetch('/api/matches/demo/ask', {
          body: { question },
          token: authRef.current.token,
        });
        setAiStatus('live-api');
        return { answer: res.answer, source: 'live-api' };
      }

      setAiStatus('offline-lookup');
      return {
        answer: localMatchDataLookup(question, score, balls, summaries),
        source: 'offline-lookup',
      };
    },
    [connectionMode, score, balls, summaries]
  );

  const sendAssistantMessage = useCallback(
    async (rawMessage, history = []) => {
      const message = String(rawMessage || '').trim().slice(0, 500);
      if (!message) throw new Error('Please type a question or message.');

      if (connectionMode === 'live' || connectionMode === 'reconnecting') {
        try {
          const res = await apiFetch('/api/assistant', {
            body: { message, history: history.slice(-6) },
            token: authRef.current?.token,
          });
          if (res?.reply) return { reply: res.reply, source: res.source || 'ai-service' };
        } catch {
          // fall through to local assistant fallback
        }
      }
      return {
        reply: localAssistantReply(message, score, balls, summaries),
        source: 'local-assistant',
      };
    },
    [connectionMode, score, balls, summaries]
  );

  const dismissWicketToast = useCallback(() => setWicketToast(null), []);

  const value = {
    auth,
    loading,
    connectionMode,
    apiError,
    aiStatus,
    score,
    balls,
    leaderboard,
    chat,
    summaries,
    lastScoredEvent,
    wicketAlertsEnabled,
    wicketToast,
    swReady,
    getLockedBucketFor,
    toggleWicketAlerts,
    dismissWicketToast,
    login,
    signup,
    logout,
    submitPrediction,
    sendChat,
    askMatch,
    sendAssistantMessage,
    refreshLiveMeta,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
