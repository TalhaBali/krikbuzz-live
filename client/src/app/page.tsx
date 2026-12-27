
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL!;

interface InningsScore {
  runs: number;
  wickets: number;
  overs: string;
}

interface Scoreboard {
  team: string;
  opponent: string;
  innings: number;
  status: string;
  runs: number;
  wickets: number;
  overs: string;
  firstInnings: InningsScore;
  secondInnings: InningsScore;
  winner: string | null;
  result: string | null;
}

type MatchStatus = 'LIVE' | 'UPCOMING' | 'COMPLETED';

interface Match {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  format: string;
  status: MatchStatus;
  scoreboard?: Scoreboard;
  externalScores?: {
    inning: string;
    runs: number;
    wickets: number;
    overs: string;
  }[];
  matchResult?: string;
  source: 'local' | 'external';
  venue?: string;
}

interface CricketApiMatch {
  id: string;
  name: string;
  matchType: string;
  status: string;
  venue?: string;
  date?: string;
  dateTimeGMT?: string;
  teams: string[];
  score?: {
    r: number;
    w: number;
    o: number;
    inning: string;
  }[];
  matchStarted: boolean;
  matchEnded: boolean;
}

interface MatchSectionProps {
  title: string;
  subtitle: string;
  matches: Match[];
  emptyText: string;
}

function MatchCardContent({ match }: { match: Match }) {
  const score = match.scoreboard;
  const completed = match.status === 'COMPLETED';
  const upcoming = match.status === 'UPCOMING';

  const teamAScore =
    match.source === 'external'
      ? getTeamScore(match, match.teamA)
      : score?.firstInnings;

  const teamBScore =
    match.source === 'external'
      ? getTeamScore(match, match.teamB)
      : score?.secondInnings;

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="text-xs font-bold tracking-wider text-slate-400">
          {match.format} · {match.title}
        </span>

        <span
          className={`rounded-full px-3 py-1 text-[10px] font-bold ${
            match.status === 'LIVE'
              ? 'bg-red-500/15 text-red-400'
              : completed
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-blue-500/15 text-blue-400'
          }`}
        >
          {match.status}
        </span>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold text-white">{match.teamA}</span>

          {teamAScore && (
            <span className="text-sm font-bold text-white">
              {teamAScore.runs}/{teamAScore.wickets}
              <span className="ml-1 text-xs font-normal text-slate-400">
                ({teamAScore.overs})
              </span>
            </span>
          )}

          {!match.source.includes('external') && score?.firstInnings && (
            <span className="text-sm font-bold text-white">
              {score.firstInnings.runs}/{score.firstInnings.wickets}
              <span className="ml-1 text-xs font-normal text-slate-400">
                ({score.firstInnings.overs})
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-bold text-white">{match.teamB}</span>

          {teamBScore && (
            <span className="text-sm font-bold text-white">
              {teamBScore.runs}/{teamBScore.wickets}
              <span className="ml-1 text-xs font-normal text-slate-400">
                ({teamBScore.overs})
              </span>
            </span>
          )}

          {!match.source.includes('external') && score?.secondInnings && (
            <span className="text-sm font-bold text-white">
              {score.secondInnings.runs}/{score.secondInnings.wickets}
              <span className="ml-1 text-xs font-normal text-slate-400">
                ({score.secondInnings.overs})
              </span>
            </span>
          )}
        </div>
      </div>

      {match.venue && (
        <p className="mt-3 text-xs text-slate-500">
          {match.venue}
        </p>
      )}

      <div className="mt-5 border-t border-white/10 pt-3">
        {upcoming ? (
          <p className="text-sm text-blue-300">
            Match upcoming
          </p>
        ) : completed ? (
          <p className="text-sm font-semibold text-amber-300">
            {match.matchResult || score?.result || 'Match completed'}
          </p>
        ) : (
          <p className="text-sm font-semibold text-emerald-400">
            {match.externalScores?.length
              ? match.externalScores.map(
                  item =>
                    `${item.inning}: ${item.runs}/${item.wickets} (${item.overs})`,
                ).join(' · ')
              : score
                ? `${score.team}: ${score.runs}/${score.wickets} (${score.overs} overs)`
                : 'Live match · View score'}
          </p>
        )}

        {match.source === 'local' && (
          <p className="mt-3 text-xs font-semibold text-slate-500">
            VIEW MATCH CENTRE →
          </p>
        )}
      </div>
    </>
  );
}


function MatchCard({ match }: { match: Match }) {
  const className =
    'block rounded-2xl border border-white/10 bg-[#111c2c] p-5 transition hover:border-emerald-400/40 hover:bg-[#172538] cursor-pointer';

  return (
    <Link href={`/matches/${encodeURIComponent(match.id)}`} className={className}>
      <MatchCardContent match={match} />
    </Link>
  );
}


function MatchSection({
  title,
  subtitle,
  matches,
  emptyText,
}: MatchSectionProps) {
  return (
    <section className="mb-10">
      <div className="mb-5">
        <h2 className="text-xl font-extrabold text-white sm:text-2xl">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
      </div>

      {matches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/2 p-7 text-center text-sm text-slate-500">
          {emptyText}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {matches.map(match => (
            <MatchCard key={`${match.source}-${match.id}`} match={match} />
          ))}
        </div>
      )}
    </section>
  );
}

function getTeamScore(match: Match, teamName: string) {
  if (!match.externalScores) return undefined;

  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]/g, '');

  const target = normalize(teamName);

  // First, find an exact team match.
  const exactMatch = match.externalScores.find(score => {
    const inningName = score.inning
      .replace(/\s+inning\s+\d+/i, '')
      .trim();

    const inningTeams = inningName.split(',').map(name =>
      normalize(name.trim()),
    );

    return inningTeams.length === 1 && inningTeams[0] === target;
  });

  if (exactMatch) return exactMatch;

  // Fallback: use the remaining score only when
  // exactly two innings scores exist and the other
  // score is clearly identified as the opposing team.
  if (match.externalScores.length === 2) {
    const otherTeam = normalize(
      teamName === match.teamA ? match.teamB : match.teamA,
    );

    const otherScore = match.externalScores.find(score => {
      const inningName = score.inning
        .replace(/\s+inning\s+\d+/i, '')
        .trim();

      const inningTeams = inningName.split(',').map(name =>
        normalize(name.trim()),
      );

      return inningTeams.length === 1 && inningTeams[0] === otherTeam;
    });

    if (otherScore) {
      return match.externalScores.find(score => score !== otherScore);
    }
  }

  return undefined;
}

function convertExternalMatch(apiMatch: CricketApiMatch): Match {
  const status: MatchStatus = apiMatch.matchEnded
    ? 'COMPLETED'
    : apiMatch.matchStarted
      ? 'LIVE'
      : 'UPCOMING';

  return {
    id: apiMatch.id,
    title: apiMatch.name,
    teamA: apiMatch.teams?.[0] || 'Team A',
    teamB: apiMatch.teams?.[1] || 'Team B',
    format: apiMatch.matchType?.toUpperCase() || 'CRICKET',
    status,
    source: 'external',
    venue: apiMatch.venue,
    matchResult: apiMatch.status,
    externalScores: (apiMatch.score || []).map(item => ({
      inning: item.inning,
      runs: item.r,
      wickets: item.w,
      overs: String(item.o),
    })),
  };
}

export default function Home() {
  const [localMatches, setLocalMatches] = useState<Match[]>([]);
  const [externalMatches, setExternalMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  // Existing local demo matches and simulator data.
  const loadLocalMatches = useCallback(async () => {
    try {
      setError('');

      const response = await fetch(`${API}/api/matches`, {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error('Unable to fetch matches from server.');
      }

      const data: Omit<Match, 'source'>[] = await response.json();

      const validMatches = data.filter(match => match.id !== 'demo');

      const matchesWithScores = await Promise.all(
        validMatches.map(async match => {
          if (match.scoreboard) {
            return { ...match, source: 'local' as const };
          }

          try {
            const scoreResponse = await fetch(
              `${API}/api/matches/${match.id}/scoreboard`,
              { cache: 'no-store' },
            );

            if (!scoreResponse.ok) {
              return { ...match, source: 'local' as const };
            }

            const scoreboard: Scoreboard = await scoreResponse.json();

            return {
              ...match,
              scoreboard,
              source: 'local' as const,
            };
          } catch {
            return { ...match, source: 'local' as const };
          }
        }),
      );

      setLocalMatches(matchesWithScores);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while loading matches.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Real cricket API. This is intentionally refreshed less often
  // to protect the daily API request quota.
  const loadExternalMatches = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/cricket/current`, {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error('Cricket API request failed.');
      }

      const result: {
        matches: CricketApiMatch[];
      } = await response.json();

      const convertedMatches = (result.matches || []).map(
        convertExternalMatch,
      );

      setExternalMatches(convertedMatches);
    } catch (err) {
      console.error('External cricket API error:', err);
    }
  }, []);

  useEffect(() => {
    loadLocalMatches();
    loadExternalMatches();

    // Local simulator data refreshes every 30 seconds.
    const localInterval = setInterval(loadLocalMatches, 30000);

    // External API refreshes every 30 minutes to reduce quota usage.
    const externalInterval = setInterval(
      loadExternalMatches,
      30 * 60 * 1000,
    );

    return () => {
      clearInterval(localInterval);
      clearInterval(externalInterval);
    };
  }, [loadLocalMatches, loadExternalMatches]);

  const matches = [...externalMatches, ...localMatches];

  const liveMatches = matches.filter(
    match => match.status === 'LIVE',
  );

  const upcomingMatches = matches.filter(
    match => match.status === 'UPCOMING',
  );

  const completedMatches = matches.filter(
    match => match.status === 'COMPLETED',
  );

  const visibleMatches =
    filter === 'ALL'
      ? matches
      : matches.filter(match => match.status === filter);

  return (
    <main className="min-h-screen bg-[#080d19] text-white">
      <header className="border-b border-white/10 bg-[#0b1422]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-300 text-xl font-black text-[#08111d]">
              K
            </span>

            <span>
              <span className="block text-lg font-black tracking-wide">
                KRIKBUZZ <span className="text-emerald-400">LIVE</span>
              </span>

              <span className="text-[9px] font-bold tracking-[0.25em] text-slate-500">
                THE GAME. THE MOMENT.
              </span>
            </span>
          </Link>

          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-400">
            ● MATCH CENTRE
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
        {/* Hero section */}
        <section className="mb-10">
          <p className="mb-3 text-xs font-bold tracking-[0.25em] text-emerald-400">
            WELCOME TO KRIKBUZZ LIVE
          </p>

          <h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-5xl">
            Cricket lives here.
            <span className="block text-emerald-400">
              Every match. Every moment.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400 sm:text-base">
            Follow live scores, check upcoming fixtures and revisit completed
            matches — all in one place.
          </p>
        </section>

        {/* Match filters */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold">All Matches</h2>

          <div className="flex flex-wrap gap-2">
            {['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'].map(item => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  filter === item
                    ? 'bg-emerald-400 text-[#08111d]'
                    : 'border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                {item === 'COMPLETED' ? 'RESULTS' : item}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-52 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent" />
              <p className="text-sm text-slate-400">
                Loading matches...
              </p>
            </div>
          </div>
        ) : error && localMatches.length === 0 ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/10 p-6 text-center">
            <p className="font-semibold text-red-300">{error}</p>

            <button
              onClick={loadLocalMatches}
              className="mt-4 rounded-lg bg-red-400 px-5 py-2 text-sm font-bold text-[#08111d]"
            >
              Try again
            </button>
          </div>
        ) : filter === 'ALL' ? (
          <>
            <MatchSection
              title="🔴 Live Matches"
              subtitle="Follow the action as it happens."
              matches={liveMatches}
              emptyText="No live matches at the moment."
            />

            <MatchSection
              title="Upcoming Matches"
              subtitle="Matches scheduled to begin."
              matches={upcomingMatches}
              emptyText="No upcoming matches available."
            />

            <MatchSection
              title="Recent Results"
              subtitle="Completed matches and final scores."
              matches={completedMatches}
              emptyText="No completed matches available."
            />
          </>
        ) : (
          <MatchSection
            title={
              filter === 'LIVE'
                ? 'Live Matches'
                : filter === 'UPCOMING'
                  ? 'Upcoming Matches'
                  : 'Recent Results'
            }
            subtitle="Select a match to open its match centre."
            matches={visibleMatches}
            emptyText="No matches found in this category."
          />
        )}

        <footer className="mt-14 border-t border-white/10 py-7 text-center text-xs text-slate-600">
          KRIKBUZZ LIVE · THE GAME. THE MOMENT.
        </footer>
      </div>
    </main>
  );
}
