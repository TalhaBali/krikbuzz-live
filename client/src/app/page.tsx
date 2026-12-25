
'use client';

import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const API = 'http://localhost:3001';
const MATCH_ID = 'demo-t20';

interface User {
  id: string;
  name: string;
  email: string;
}

interface InningsScore {
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
}

interface Scoreboard {
  matchId: string;
  team: string;
  opponent: string;
  innings: number;
  status: string;
  runs: number;
  wickets: number;
  overs: string;
  legalBalls: number;
  runRate: number;
  firstInnings?: InningsScore;
  secondInnings?: InningsScore;
  target?: number;
  requiredRuns?: number;
}

interface Ball {
  id: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  batsman: string;
  bowler: string;
  totalRuns: number;
  isWicket: boolean;
  isLegal: boolean;
}

interface ChatMessage {
  id: string;
  text: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

interface LeaderboardEntry {
  userId: string;
  name: string;
  points: number;
}

type Bucket = 'ZERO_TO_FIVE' | 'SIX_TO_TEN' | 'ELEVEN_PLUS';

export default function Home() {
  const [score, setScore] = useState<Scoreboard | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('testuser@gmail.com');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [bucket, setBucket] = useState<Bucket>('SIX_TO_TEN');

  const [predictionMessage, setPredictionMessage] = useState('');
  const [chatError, setChatError] = useState('');
  const [busy, setBusy] = useState(false);

  const authHeaders = useCallback(() => ({
    Authorization: `Bearer ${token}`,
  }), [token]);

  const loadLeaderboard = useCallback(async () => {
    try {
      const response = await fetch(
        `${API}/api/matches/${MATCH_ID}/leaderboard`,
      );

      if (response.ok) {
        setLeaderboard(await response.json());
      }
    } catch {
      // Keep the last available leaderboard.
    }
  }, []);

  const loadMessages = useCallback(async () => {
    if (!token) return;

    try {
      const response = await fetch(
        `${API}/api/matches/${MATCH_ID}/chat`,
        { headers: authHeaders() },
      );

      if (response.ok) {
        const data: ChatMessage[] = await response.json();
        setMessages(data.reverse());
      }
    } catch {
      setChatError('Could not load chat messages.');
    }
  }, [token, authHeaders]);

  const refreshScoreboard = useCallback(async () => {
    try {
      const response = await fetch(
        `${API}/api/matches/${MATCH_ID}/scoreboard`,
      );

      if (!response.ok) {
        throw new Error('Scoreboard refresh failed.');
      }

      const data: Scoreboard = await response.json();
      setScore(data);
    } catch {
      setError('Unable to refresh scoreboard.');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadMatch() {
      try {
        const [scoreResponse, ballsResponse] = await Promise.all([
          fetch(`${API}/api/matches/${MATCH_ID}/scoreboard`),
          fetch(`${API}/api/matches/${MATCH_ID}/balls`),
        ]);

        if (!scoreResponse.ok || !ballsResponse.ok) {
          throw new Error('Unable to load match data.');
        }

        const scoreData: Scoreboard = await scoreResponse.json();
        const ballData: Ball[] = await ballsResponse.json();

        if (!active) return;

        setScore(scoreData);
        setBalls(ballData.slice(-12).reverse());
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Match unavailable.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMatch();

    const socket = io(API, {
      path: '/ws',
      query: { matchId: MATCH_ID },
      reconnection: true,
    });

    socket.on('connect', () => {
      setConnected(true);
      refreshScoreboard();
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('ball', async (event: { data: Ball }) => {
      if (!active) return;

      setBalls(previous => {
        if (previous.some(ball => ball.seq === event.data.seq)) {
          return previous;
        }

        return [event.data, ...previous].slice(0, 12);
      });

      await refreshScoreboard();
    });

    socket.on('chat:message', (message: ChatMessage) => {
      if (!active) return;

      setMessages(previous => {
        if (previous.some(item => item.id === message.id)) {
          return previous;
        }

        return [...previous, message].slice(-50);
      });
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [refreshScoreboard]);

  useEffect(() => {
    if (token) {
      loadMessages();
      loadLeaderboard();
    }
  }, [token, loadMessages, loadLeaderboard]);

  async function login(e: React.FormEvent) {
    e.preventDefault();

    setBusy(true);
    setError('');

    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.');
      }

      setToken(data.token);
      setUser(data.user);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    setToken('');
    setUser(null);
    setMessages([]);
    setChatError('');
    setPredictionMessage('');
  }

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();

    if (!chatText.trim() || !token) return;

    setChatError('');
    setBusy(true);

    try {
      const response = await fetch(
        `${API}/api/matches/${MATCH_ID}/chat`,
        {
          method: 'POST',
          headers: {
            ...authHeaders(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ text: chatText.trim() }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Message failed.');
      }

      setMessages(previous => {
        if (previous.some(item => item.id === data.id)) {
          return previous;
        }

        return [...previous, data].slice(-50);
      });

      setChatText('');
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Message failed.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitPrediction() {
    if (!token || !score) return;

    const currentInnings = score.innings;
    const latestBall = balls[0];

    const latestOver =
      latestBall && latestBall.innings === currentInnings
        ? latestBall.over
        : -1;

    const targetOver = latestOver + 1;

    setPredictionMessage('');
    setBusy(true);

    try {
      const response = await fetch(
        `${API}/api/matches/${MATCH_ID}/predictions`,
        {
          method: 'POST',
          headers: {
            ...authHeaders(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            innings: currentInnings,
            over: targetOver,
            bucket,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Prediction failed.');
      }

      setPredictionMessage(
        `Prediction saved for over ${targetOver + 1}!`,
      );

      loadLeaderboard();
    } catch (err) {
      setPredictionMessage(
        err instanceof Error ? err.message : 'Prediction failed.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080d19] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent" />
          <p className="font-semibold tracking-wide">
            LOADING KRIKBUZZ LIVE
          </p>
        </div>
      </main>
    );
  }

  const isSecondInnings = score?.innings === 2;
  const isCompleted = score?.status === 'COMPLETED';

  const firstInnings = score?.firstInnings;
  const secondInnings = score?.secondInnings;

  const battingTeam = score?.team ?? 'India';
  const bowlingTeam = score?.opponent ?? 'Australia';

  const target = score?.target ?? (
    firstInnings ? firstInnings.runs + 1 : 0
  );

  const requiredRuns = score?.requiredRuns ?? (
    target > 0 ? Math.max(0, target - (score?.runs ?? 0)) : 0
  );

  const latestBall = balls[0];
  const latestOver =
    latestBall && latestBall.innings === (score?.innings ?? 1)
      ? latestBall.over
      : -1;

  const nextOver = latestOver + 2;

  return (
    <main className="min-h-screen bg-[#080d19] text-white">

      {/* HEADER */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#080d19]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-xl font-black text-slate-950">
              K
            </div>

            <div>
              <h1 className="text-lg font-black tracking-wider">
                KRIKBUZZ <span className="text-emerald-400">LIVE</span>
              </h1>
              <p className="text-[10px] tracking-[0.25em] text-slate-500">
                THE GAME. THE MOMENT.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs">
              <span className={`h-2 w-2 rounded-full ${
                connected
                  ? 'animate-pulse bg-emerald-400'
                  : 'bg-red-400'
              }`} />
              {connected ? 'LIVE' : 'CONNECTING'}
            </div>

            {user ? (
              <button
                onClick={logout}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
              >
                {user.name} · Logout
              </button>
            ) : (
              <span className="hidden text-xs text-slate-400 sm:block">
                Guest viewer
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-7 md:px-8 md:py-10">

        {error && (
          <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-300">
            {error}
          </div>
        )}

        {/* MATCH TITLE */}
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              T20 INTERNATIONAL · LIVE DEMO
            </div>

            <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
              India <span className="text-slate-600">vs</span> Australia
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Krikbuzz Stadium · Match Centre
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <p className="text-[10px] font-bold tracking-widest text-slate-500">
              MATCH STATUS
            </p>

            <p className={`mt-1 font-bold ${
              isCompleted ? 'text-amber-300' : 'text-emerald-400'
            }`}>
              ● {isCompleted ? 'COMPLETED' : 'IN PROGRESS'}
            </p>
          </div>
        </div>

        {/* MAIN SCOREBOARD */}
        <section className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-[#102a2b] via-[#10202b] to-[#10182b] p-6 shadow-2xl shadow-emerald-950/20 sm:p-9">

          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full bg-red-500/15 px-3 py-1.5 text-xs font-black tracking-widest text-red-300">
                ● {isCompleted ? 'FINAL SCORE' : 'LIVE SCORE'}
              </span>

              <span className="text-xs text-slate-400">
                {score?.innings === 2 ? '2nd Innings' : '1st Innings'}
              </span>
            </div>

            <div className="mt-8 grid gap-8 md:grid-cols-[1fr_auto_1fr] md:items-center">

              {/* CURRENT BATTING TEAM */}
              <div>
                <div className="flex items-center gap-3">
                  <span className="text-4xl">
                    {battingTeam === 'India' ? '🇮🇳' : '🇦🇺'}
                  </span>

                  <span className="text-sm font-bold tracking-widest text-slate-300">
                    {battingTeam.toUpperCase()}
                  </span>
                </div>

                <div className="mt-3 text-5xl font-black tracking-tight sm:text-7xl">
                  {score?.runs ?? 0}
                  <span className="text-emerald-400">
                    /{score?.wickets ?? 0}
                  </span>
                </div>

                <p className="mt-3 text-sm text-slate-400">
                  Overs{' '}
                  <span className="font-bold text-white">
                    {score?.overs ?? '0.0'}
                  </span>
                </p>
              </div>

              <div className="hidden h-24 w-px bg-white/10 md:block" />

              {/* OPPONENT */}
              <div className="md:text-right">
                <div className="flex items-center gap-3 md:justify-end">
                  <span className="text-4xl">
                    {bowlingTeam === 'India' ? '🇮🇳' : '🇦🇺'}
                  </span>

                  <span className="text-sm font-bold tracking-widest text-slate-300">
                    {bowlingTeam.toUpperCase()}
                  </span>
                </div>

                {isSecondInnings ? (
                  <>
                    <p className="mt-5 text-2xl font-black text-slate-200">
                      {firstInnings?.runs ?? 0}/
                      {firstInnings?.wickets ?? 0}
                    </p>
                    <p className="mt-2 text-sm text-slate-400">
                      First innings score
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-5 text-2xl font-black text-slate-300">
                      Yet to bat
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      Second innings
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* TARGET INFORMATION */}
            {isSecondInnings && (
              <div className="mt-7 grid gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-400">TARGET</p>
                  <p className="mt-1 text-2xl font-black text-emerald-300">
                    {target}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">RUNS REQUIRED</p>
                  <p className="mt-1 text-2xl font-black">
                    {requiredRuns}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">TO WIN</p>
                  <p className="mt-1 text-2xl font-black">
                    {requiredRuns === 0 ? 'Target reached' : `${requiredRuns} runs`}
                  </p>
                </div>
              </div>
            )}

            {/* MATCH STATISTICS */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">

              <div>
                <p className="text-[10px] font-bold tracking-widest text-slate-500">
                  RUN RATE
                </p>
                <p className="mt-2 text-2xl font-black">
                  {score?.runRate?.toFixed(2) ?? '0.00'}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-widest text-slate-500">
                  LEGAL BALLS
                </p>
                <p className="mt-2 text-2xl font-black">
                  {score?.legalBalls ?? 0}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-widest text-slate-500">
                  FORMAT
                </p>
                <p className="mt-2 text-2xl font-black">T20</p>
              </div>
            </div>

          </div>
        </section>

        {/* FIRST INNINGS SUMMARY */}
        {firstInnings && (
          <section className="mt-5 rounded-2xl border border-white/10 bg-[#101827] p-5">
            <p className="text-xs font-bold tracking-widest text-slate-400">
              FIRST INNINGS SUMMARY
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-bold">
                  {isSecondInnings ? bowlingTeam : battingTeam}
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {firstInnings.overs} overs
                </p>
              </div>

              <p className="text-3xl font-black">
                {firstInnings.runs}/{firstInnings.wickets}
              </p>
            </div>

            {secondInnings && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-bold">
                      {isSecondInnings ? battingTeam : bowlingTeam}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {secondInnings.overs} overs
                    </p>
                  </div>

                  <p className="text-2xl font-black">
                    {secondInnings.runs}/{secondInnings.wickets}
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* LIVE FEED AND FAN CHALLENGE */}
        <div className="mt-7 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">

          {/* BALL FEED */}
          <section className="rounded-2xl border border-white/10 bg-[#101827] p-5 sm:p-6">

            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-widest text-emerald-400">
                  LIVE FEED
                </p>
                <h3 className="mt-1 text-xl font-extrabold">
                  Ball-by-ball
                </h3>
              </div>

              <span className="rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-400">
                Latest 12
              </span>
            </div>

            <div className="space-y-2">
              {balls.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Waiting for deliveries...
                </p>
              ) : (
                balls.map(ball => (
                  <div
                    key={ball.id}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.025] px-4 py-3 transition hover:bg-white/[0.06]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold">
                        {ball.innings === 1 ? '1st' : '2nd'} Innings · Over{' '}
                        {ball.over + 1}.{ball.ballInOver}
                      </p>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        {ball.batsman} · {ball.bowler}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-10 min-w-10 items-center justify-center rounded-xl px-2 text-sm font-black ${
                          ball.isWicket
                            ? 'bg-red-500 text-white'
                            : ball.totalRuns === 6
                              ? 'bg-purple-500 text-white'
                              : ball.totalRuns === 4
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-slate-700 text-white'
                        }`}
                      >
                        {ball.isWicket ? 'W' : ball.totalRuns}
                      </span>

                      <span className="hidden text-[10px] text-slate-600 sm:block">
                        #{ball.seq}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* PREDICTIONS */}
          <div className="space-y-6">

            <section className="rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-[#122c2b] to-[#101827] p-5 sm:p-6">

              <p className="text-xs font-bold tracking-widest text-emerald-400">
                FAN CHALLENGE
              </p>

              <h3 className="mt-1 text-xl font-extrabold">
                Predict the over
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                How many runs will {battingTeam} score in the next over?
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2">
                {([
                  ['ZERO_TO_FIVE', '0–5', 'Low'],
                  ['SIX_TO_TEN', '6–10', 'Medium'],
                  ['ELEVEN_PLUS', '11+', 'High'],
                ] as [Bucket, string, string][]).map(
                  ([value, label, sub]) => (
                    <button
                      key={value}
                      onClick={() => setBucket(value)}
                      className={`rounded-xl border p-3 text-center transition ${
                        bucket === value
                          ? 'border-emerald-400 bg-emerald-400/15 text-emerald-300'
                          : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/30'
                      }`}
                    >
                      <span className="block text-lg font-black">
                        {label}
                      </span>
                      <span className="mt-1 block text-[10px]">
                        {sub}
                      </span>
                    </button>
                  ),
                )}
              </div>

              <button
                disabled={busy || isCompleted}
                onClick={() => {
                  if (!token) {
                    document.getElementById('login-section')?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                    return;
                  }

                  submitPrediction();
                }}
                className="mt-4 w-full rounded-xl bg-emerald-400 py-3 font-extrabold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
              >
                {isCompleted
                  ? 'Match completed'
                  : !token
                    ? 'Login to predict'
                    : busy
                      ? 'Submitting...'
                      : 'Submit prediction'}
              </button>

              {predictionMessage && (
                <p className="mt-3 text-center text-xs text-emerald-300">
                  {predictionMessage}
                </p>
              )}

              <p className="mt-3 text-center text-[11px] text-slate-500">
                Exact: 10 pts · Adjacent: 3 pts · Wrong: 0 pts
              </p>

              {token && !isCompleted && (
                <p className="mt-2 text-center text-[11px] text-slate-500">
                  Prediction for next over: {nextOver}
                </p>
              )}
            </section>

            {/* LEADERBOARD */}
            <section className="rounded-2xl border border-white/10 bg-[#101827] p-5 sm:p-6">

              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-widest text-amber-400">
                    TOP FANS
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold">
                    Leaderboard
                  </h3>
                </div>

                <button
                  onClick={loadLeaderboard}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Refresh ↻
                </button>
              </div>

              {leaderboard.length === 0 ? (
                <p className="py-5 text-center text-sm text-slate-500">
                  No points yet. Be the first!
                </p>
              ) : (
                leaderboard.map((entry, index) => (
                  <div
                    key={entry.userId}
                    className="flex items-center justify-between border-b border-white/5 py-3 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-sm font-black text-amber-300">
                        {index + 1}
                      </span>

                      <span className="text-sm font-semibold">
                        {entry.name}
                      </span>
                    </div>

                    <span className="font-black text-emerald-400">
                      {entry.points} pts
                    </span>
                  </div>
                ))
              )}
            </section>
          </div>
        </div>

        {/* CHAT */}
        <section className="mt-7 rounded-2xl border border-white/10 bg-[#101827] p-5 sm:p-6">

          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold tracking-widest text-sky-400">
                COMMUNITY
              </p>
              <h3 className="mt-1 text-xl font-extrabold">
                Fan zone · Live chat
              </h3>
            </div>

            <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">
              Real-time
            </span>
          </div>

          <div className="mb-4 max-h-72 min-h-32 space-y-3 overflow-y-auto rounded-xl bg-[#080d19] p-4">

            {messages.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No messages yet. Start the conversation!
              </p>
            ) : (
              messages.map(message => (
                <div key={message.id} className="flex gap-3">

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-400/15 text-xs font-black text-sky-300">
                    {message.user.name.slice(0, 1).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-sky-300">
                        {message.user.name}
                      </span>

                      <span className="text-[10px] text-slate-600">
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="mt-1 break-words text-sm text-slate-300">
                      {message.text}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {chatError && (
            <p className="mb-3 text-xs text-red-400">
              {chatError}
            </p>
          )}

          {user ? (
            <form onSubmit={sendChat} className="flex gap-2">
              <input
                value={chatText}
                onChange={e => setChatText(e.target.value)}
                maxLength={500}
                placeholder="Share your thoughts about the match..."
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-400/60"
              />

              <button
                disabled={busy || !chatText.trim()}
                className="rounded-xl bg-sky-400 px-5 font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-40"
              >
                Send
              </button>
            </form>
          ) : (
            <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center text-sm text-slate-400">
              Login below to join the live conversation and make predictions.
            </p>
          )}
        </section>

        {/* LOGIN */}
        {!user && (
          <section
            id="login-section"
            className="mx-auto mt-7 max-w-lg rounded-2xl border border-white/10 bg-[#101827] p-6"
          >
            <p className="text-xs font-bold tracking-widest text-emerald-400">
              JOIN THE ACTION
            </p>

            <h3 className="mt-1 text-xl font-extrabold">
              Login to Krikbuzz
            </h3>

            <form onSubmit={login} className="mt-5 space-y-3">

              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none focus:border-emerald-400/60"
              />

              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none focus:border-emerald-400/60"
              />

              <button
                disabled={busy}
                className="w-full rounded-xl bg-emerald-400 py-3 font-extrabold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
              >
                {busy ? 'Please wait...' : 'Login'}
              </button>
            </form>

            <p className="mt-3 text-center text-xs text-slate-500">
              Use your existing Krikbuzz account.
            </p>
          </section>
        )}

        <footer className="py-8 text-center text-xs text-slate-600">
          KRIKBUZZ LIVE · Built for cricket fans · Live demo environment
        </footer>

      </div>
    </main>
  );
}
