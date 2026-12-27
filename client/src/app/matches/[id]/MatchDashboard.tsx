
'use client';

import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

import BallFeed from '../../../components/live/BallFeed';
import ChatPanel from '../../../components/chat/ChatPanel';
import Header from '../../../components/layout/Header';
import InningsSummary from '../../../components/match/InningsSummary';
import MatchHeader from '../../../components/match/MatchHeader';
import Scoreboard from '../../../components/match/Scoreboard';
import Leaderboard from '../../../components/predictions/Leaderboard';
import PredictionPanel from '../../../components/predictions/PredictionPanel';
import LoginForm from '../../../components/auth/LoginForm';

import type {
  Ball,
  Bucket,
  ChatMessage,
  CricketMatch,
  CricketMatchInfoResponse,
  LeaderboardEntry,
  Scoreboard as ScoreboardData,
  User,
} from '../../../types';


const API = process.env.NEXT_PUBLIC_API_URL!;

interface MatchDashboardProps {
  matchId: string;
}

function getLegalBalls(overs: number): number {
  const wholeOvers = Math.floor(overs);
  const balls = Math.round((overs - wholeOvers) * 10);
  return wholeOvers * 6 + balls;
}

function getOversText(overs: number): string {
  if (!Number.isFinite(overs)) return '0.0';
  return overs.toFixed(1);
}

function getTeamFromInning(
  inning: string,
  teams: string[],
): string | undefined {
  return teams.find(team =>
    inning.toLowerCase().startsWith(team.toLowerCase()),
  );
}

function mapExternalMatch(match: CricketMatch): {
  score: ScoreboardData;
  teamA: string;
  teamB: string;
  format: string;
  venue: string;
  firstInnings?: {
    runs: number;
    wickets: number;
    legalBalls: number;
    overs: string;
    runRate: number;
  };
  secondInnings?: {
    runs: number;
    wickets: number;
    legalBalls: number;
    overs: string;
    runRate: number;
  };
  battingTeam: string;
  bowlingTeam: string;
} {
  const teamA = match.teams?.[0] ?? 'Team A';
  const teamB = match.teams?.[1] ?? 'Team B';
  const innings = match.score ?? [];

  const toInnings = (item: CricketMatch['score'][number]) => {
    const overs = Number(item.o) || 0;
    const legalBalls = getLegalBalls(overs);
    const oversDecimal =
      Math.floor(overs) + ((overs % 1) * 10) / 6;

    return {
      runs: Number(item.r) || 0,
      wickets: Number(item.w) || 0,
      legalBalls,
      overs: getOversText(overs),
      runRate:
        oversDecimal > 0
          ? (Number(item.r) || 0) / oversDecimal
          : 0,
    };
  };

  const firstInnings = innings[0]
    ? toInnings(innings[0])
    : undefined;

  const secondInnings = innings[1]
    ? toInnings(innings[1])
    : undefined;

  const latestInning = innings[innings.length - 1];

  const currentBattingTeam = latestInning
    ? getTeamFromInning(latestInning.inning, match.teams ?? [])
    : undefined;

  const battingTeam = currentBattingTeam ?? teamA;
  const bowlingTeam = battingTeam === teamA ? teamB : teamA;

  const currentScore = innings.length
    ? toInnings(innings[innings.length - 1])
    : {
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        overs: '0.0',
        runRate: 0,
      };

  const completed = Boolean(match.matchEnded);

  const target =
    secondInnings && firstInnings
      ? firstInnings.runs + 1
      : undefined;

  const score: ScoreboardData = {
    matchId: match.id,
    team: battingTeam,
    opponent: bowlingTeam,
    innings: innings.length || 1,
    status: completed ? 'COMPLETED' : 'LIVE',
    runs: currentScore.runs,
    wickets: currentScore.wickets,
    overs: currentScore.overs,
    legalBalls: currentScore.legalBalls,
    runRate: currentScore.runRate,
    firstInnings,
    secondInnings,
    target,
    requiredRuns:
      target !== undefined
        ? Math.max(0, target - currentScore.runs)
        : undefined,
  };

  return {
    score,
    teamA,
    teamB,
    format: match.matchType || 'Cricket',
    venue: match.venue || 'Venue not available',
    firstInnings,
    secondInnings,
    battingTeam,
    bowlingTeam,
  };
}

export default function MatchDashboard({
  matchId,
}: MatchDashboardProps) {
  const MATCH_ID = matchId;
  const isDemoMatch = MATCH_ID === 'demo-t20';

  const [score, setScore] = useState<ScoreboardData | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [externalMatch, setExternalMatch] =
    useState<CricketMatch | null>(null);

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

  // Ask Match AI state
  const [askQuestion, setAskQuestion] = useState('');
  const [askAnswer, setAskAnswer] = useState('');
  const [askError, setAskError] = useState('');
  const [asking, setAsking] = useState(false);

  const authHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token}`,
    }),
    [token],
  );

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
  }, [MATCH_ID]);

  const loadMessages = useCallback(
    async (authToken: string) => {
      if (!authToken) return;

      try {
        const endpoint = isDemoMatch
          ? `${API}/api/matches/${MATCH_ID}/chat`
          : `${API}/api/matches/${MATCH_ID}/chat/external`;

        const response = await fetch(endpoint, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        if (response.ok) {
          const data: ChatMessage[] = await response.json();
          setMessages(data);
        } else {
          setChatError('Could not load chat messages.');
        }
      } catch {
        setChatError('Could not load chat messages.');
      }
    },
    [MATCH_ID, isDemoMatch],
  );

  const refreshScoreboard = useCallback(async () => {
    if (!isDemoMatch) return;

    try {
      const response = await fetch(
        `${API}/api/matches/${MATCH_ID}/scoreboard`,
      );

      if (!response.ok) {
        throw new Error('Scoreboard refresh failed.');
      }

      const data: ScoreboardData = await response.json();
      setScore(data);
    } catch {
      setError('Unable to refresh scoreboard.');
    }
  }, [MATCH_ID, isDemoMatch]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');
    setScore(null);
    setBalls([]);
    setExternalMatch(null);
    setMessages([]);
    setLeaderboard([]);

    async function loadDemoMatch() {
      try {
        const [scoreResponse, ballsResponse] = await Promise.all([
          fetch(`${API}/api/matches/${MATCH_ID}/scoreboard`),
          fetch(`${API}/api/matches/${MATCH_ID}/balls`),
        ]);

        if (!scoreResponse.ok || !ballsResponse.ok) {
          throw new Error('Unable to load demo match data.');
        }

        const scoreData: ScoreboardData = await scoreResponse.json();
        const ballData: Ball[] = await ballsResponse.json();

        if (!active) return;

        setScore(scoreData);
        setBalls(ballData.slice(-12).reverse());
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Match unavailable.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    async function loadExternalMatch() {
      try {
        const response = await fetch(
          `${API}/api/cricket/matches/${MATCH_ID}`,
        );

        if (!response.ok) {
          throw new Error('Unable to load this cricket match.');
        }

        const data: CricketMatchInfoResponse = await response.json();
        const match = data.match;

        if (!match) {
          throw new Error('Match details are unavailable.');
        }

        if (!active) return;

        const mapped = mapExternalMatch(match);

        setExternalMatch(match);
        setScore(mapped.score);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Match unavailable.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (isDemoMatch) {
      loadDemoMatch();
    } else {
      loadExternalMatch();
    }

    const socket = io(API, {
      path: '/ws',
      query: { matchId: MATCH_ID },
      reconnection: true,
    });

    socket.on('connect', () => {
      setConnected(true);

      if (isDemoMatch) {
        refreshScoreboard();
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    if (isDemoMatch) {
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

      socket.on(
        'commentary',
        (event: { type: string; seq: number; data: Ball }) => {
          if (!active) return;

          setBalls(previous =>
            previous.map(ball =>
              ball.seq === event.seq
                ? {
                    ...ball,
                    commentary: event.data.commentary,
                  }
                : ball,
            ),
          );
        },
      );
    }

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
  }, [MATCH_ID, isDemoMatch, refreshScoreboard]);

  async function login(e: React.FormEvent) {
    e.preventDefault();

    setBusy(true);
    setError('');

    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.');
      }

      setToken(data.token);
      setUser(data.user);
      setPassword('');

      if (data.token) {
        await loadMessages(data.token);
        await loadLeaderboard();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Login failed.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function signup(name: string, e: React.FormEvent) {
    e.preventDefault();

    setBusy(true);
    setError('');

    try {
      const response = await fetch(`${API}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Signup failed.');
      }

      setToken(data.token);
      setUser(data.user);
      setPassword('');

      if (data.token) {
        await loadMessages(data.token);
        await loadLeaderboard();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Signup failed.',
      );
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
    setLeaderboard([]);

    setAskQuestion('');
    setAskAnswer('');
    setAskError('');
  }

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();

    if (!chatText.trim() || !token) return;

    setChatError('');
    setBusy(true);

    try {
      const endpoint = isDemoMatch
        ? `${API}/api/matches/${MATCH_ID}/chat`
        : `${API}/api/matches/${MATCH_ID}/chat/external`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: chatText.trim(),
        }),
      });

      const data: ChatMessage & { message?: string } =
        await response.json();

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

  // Ask Match AI
  async function askMatch(e: React.FormEvent) {
    e.preventDefault();

    if (!askQuestion.trim() || !token || asking) return;

    setAsking(true);
    setAskError('');
    setAskAnswer('');

    try {
      const endpoint = isDemoMatch
        ? `${API}/api/matches/${MATCH_ID}/ask`
        : `${API}/api/matches/${MATCH_ID}/ask/external`;

      const body = isDemoMatch
        ? {
            question: askQuestion.trim(),
          }
        : {
            question: askQuestion.trim(),
            matchContext: {
              name: externalMatch?.name,
              status: externalMatch?.status,
              date: externalMatch?.date,
              venue: externalMatch?.venue,
              teams: externalMatch?.teams,
              matchType: externalMatch?.matchType,
              score: externalMatch?.score,
              tossWinner: externalMatch?.tossWinner,
              tossChoice: externalMatch?.tossChoice,
              matchStarted: externalMatch?.matchStarted,
              matchEnded: externalMatch?.matchEnded,
              bbbEnabled: externalMatch?.bbbEnabled,
              scoreboard: score,
            },
          };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.message === 'string'
            ? data.message
            : 'Unable to get an AI answer.',
        );
      }

      setAskAnswer(data.answer || 'No answer received.');
      setAskQuestion('');
    } catch (err) {
      setAskError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setAsking(false);
    }
  }

  // Submit predictions for demo and external matches.
  async function submitPrediction() {
    if (!token || !score) return;

    if (isCompleted || !isLive) {
      setPredictionMessage(
        'Predictions are available only for live matches.',
      );
      return;
    }

    const currentInnings = score.innings;
    let targetOver: number;

    if (isDemoMatch) {
      const latestBall = balls[0];

      const latestOver =
        latestBall && latestBall.innings === currentInnings
          ? latestBall.over
          : -1;

      targetOver = latestOver + 1;
    } else {
      const completedOvers = Math.floor(score.legalBalls / 6);
      const partialOver = score.legalBalls % 6 !== 0;

      targetOver = completedOvers + (partialOver ? 1 : 0);
    }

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

      await loadLeaderboard();
    } catch (err) {
      setPredictionMessage(
        err instanceof Error
          ? err.message
          : 'Prediction failed.',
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

  const isCompleted = isDemoMatch
    ? score?.status === 'COMPLETED'
    : Boolean(externalMatch?.matchEnded);

  const isLive = isDemoMatch
    ? !isCompleted
    : Boolean(
        externalMatch?.matchStarted &&
        !externalMatch?.matchEnded,
      );

  const isSecondInnings = (score?.innings ?? 1) >= 2;

  const firstInnings = score?.firstInnings;
  const secondInnings = score?.secondInnings;

  const battingTeam = score?.team ?? 'India';
  const bowlingTeam = score?.opponent ?? 'Australia';

  const target =
    score?.target ??
    (firstInnings ? firstInnings.runs + 1 : 0);

  const requiredRuns =
    score?.requiredRuns ??
    (target > 0
      ? Math.max(0, target - (score?.runs ?? 0))
      : 0);

  const latestBall = balls[0];

  const latestOver =
    latestBall &&
    latestBall.innings === (score?.innings ?? 1)
      ? latestBall.over
      : -1;

  const nextOver = isDemoMatch
    ? latestOver + 2
    : Math.floor((score?.legalBalls ?? 0) / 6) +
      ((score?.legalBalls ?? 0) % 6 !== 0 ? 2 : 1);

  const mappedExternal = externalMatch
    ? mapExternalMatch(externalMatch)
    : null;

  const matchTeamA = mappedExternal?.teamA ?? 'India';
  const matchTeamB = mappedExternal?.teamB ?? 'Australia';

  const matchFormat = mappedExternal?.format ?? 'T20 INTERNATIONAL';
  const matchVenue = mappedExternal?.venue ?? 'Krikbuzz Stadium';

  return (
    <main className="min-h-screen bg-[#080d19] text-white">
      <Header
        connected={connected}
        user={user}
        onLogout={logout}
      />

      <div className="mx-auto max-w-7xl px-4 py-7 md:px-8 md:py-10">
        {error && (
          <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-300">
            {error}
          </div>
        )}

        {externalMatch && (
          <MatchHeader
            isCompleted={Boolean(isCompleted)}
            isLive={isLive}
            winner={score?.winner}
            result={externalMatch.status}
            teamA={matchTeamA}
            teamB={matchTeamB}
            format={matchFormat}
            venue={matchVenue}
            matchTitle={externalMatch.name}
          />
        )}

        {isDemoMatch && (
          <MatchHeader
            isCompleted={Boolean(isCompleted)}
            isLive={isLive}
            winner={score?.winner}
            result={score?.result}
          />
        )}

        {score && (isDemoMatch || externalMatch?.matchStarted) ? (
          <Scoreboard
            score={score}
            isSecondInnings={isSecondInnings}
            isCompleted={Boolean(isCompleted)}
            firstInnings={firstInnings}
            battingTeam={battingTeam}
            bowlingTeam={bowlingTeam}
            target={target}
            requiredRuns={requiredRuns}
            format={matchFormat}
          />
        ) : externalMatch ? (
          <section className="rounded-2xl border border-white/10 bg-[#101827] p-8 text-center">
            <p className="text-lg font-bold">
              Match not started yet
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {externalMatch.status}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {externalMatch.date}
            </p>
          </section>
        ) : null}

        {firstInnings && (
          <InningsSummary
            firstInnings={firstInnings}
            secondInnings={secondInnings}
            isSecondInnings={isSecondInnings}
            battingTeam={battingTeam}
            bowlingTeam={bowlingTeam}
          />
        )}

        <div className="mt-7 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {isDemoMatch ? (
            <BallFeed balls={balls} />
          ) : (
            <section className="rounded-2xl border border-white/10 bg-[#101827] p-6">
              <p className="text-xs font-bold tracking-widest text-emerald-400">
                LIVE FEED
              </p>

              <h3 className="mt-1 text-xl font-extrabold">
                Ball-by-ball
              </h3>

              <p className="mt-5 text-sm leading-relaxed text-slate-400">
                {externalMatch?.bbbEnabled
                  ? 'Ball-by-ball data is not yet connected to this match centre.'
                  : 'Ball-by-ball commentary is not available from the cricket data provider for this match.'}
              </p>
            </section>
          )}

          <div className="space-y-6">
            <PredictionPanel
              battingTeam={battingTeam}
              bucket={bucket}
              isCompleted={Boolean(isCompleted)}
              token={token}
              busy={busy || !isLive}
              predictionMessage={predictionMessage}
              nextOver={nextOver}
              onBucketChange={setBucket}
              onSubmit={() => {
                if (!token) {
                  document
                    .getElementById('login-section')
                    ?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });

                  return;
                }

                submitPrediction();
              }}
            />

            <Leaderboard
              leaderboard={leaderboard}
              onRefresh={loadLeaderboard}
            />
          </div>
        </div>

        {/* ASK MATCH AI */}
        <section className="mt-7 overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#101827]">
          <div className="border-b border-white/10 bg-emerald-400/[0.06] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400 text-lg font-black text-[#08111d]">
                AI
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Ask Match AI
                </h2>
                <p className="text-xs text-slate-400">
                  Your intelligent cricket match assistant
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-5">
            <form
              onSubmit={askMatch}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={askQuestion}
                onChange={e => setAskQuestion(e.target.value)}
                placeholder="Ask anything about this match..."
                maxLength={500}
                disabled={!user || asking}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-400/50 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!user || !askQuestion.trim() || asking}
                className="rounded-xl bg-emerald-400 px-6 py-3 text-sm font-extrabold text-[#08111d] transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {asking ? 'Thinking...' : 'Ask AI'}
              </button>
            </form>

            {!user && (
              <p className="text-xs text-amber-300">
                Login to use Ask Match AI.
              </p>
            )}

            {asking && (
              <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-4">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
                <p className="text-sm text-slate-400">
                  AI is analysing the match...
                </p>
              </div>
            )}

            {askError && (
              <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
                {askError}
              </div>
            )}

            {askAnswer && (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4">
                <p className="mb-2 text-xs font-bold tracking-widest text-emerald-400">
                  KRIKBUZZ AI RESPONSE
                </p>

                <p className="whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {askAnswer}
                </p>
              </div>
            )}
          </div>
        </section>

        <ChatPanel
          messages={messages}
          chatError={chatError}
          user={user}
          chatText={chatText}
          busy={busy}
          onChatTextChange={setChatText}
          onSubmit={sendChat}
        />

        {!user && (
          <LoginForm
            email={email}
            password={password}
            busy={busy}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onSubmit={login}
            onSignup={signup}
          />
        )}

        <footer className="py-8 text-center text-xs text-slate-600">
          KRIKBUZZ LIVE · Built for cricket fans ·
          {isDemoMatch
            ? ' Live demo environment'
            : ' Cricket data provider'}
        </footer>
      </div>
    </main>
  );
}
