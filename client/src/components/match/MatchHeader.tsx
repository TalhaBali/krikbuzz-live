
import MatchResult from './MatchResult';

interface MatchHeaderProps {
  isCompleted: boolean;
  winner?: string | null;
  result?: string | null;
  teamA?: string;
  teamB?: string;
  format?: string;
  venue?: string;
  matchTitle?: string;
  isLive?: boolean;
}

export default function MatchHeader({
  isCompleted,
  winner,
  result,
  teamA = 'India',
  teamB = 'Australia',
  format = 'T20 INTERNATIONAL',
  venue = 'Krikbuzz Stadium',
  matchTitle = 'LIVE DEMO',
  isLive = true,
}: MatchHeaderProps) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-emerald-400">
          <span
            className={`h-2 w-2 rounded-full ${
              isLive && !isCompleted
                ? 'animate-pulse bg-emerald-400'
                : 'bg-slate-500'
            }`}
          />
          {format} · {isCompleted ? 'COMPLETED' : isLive ? 'LIVE' : matchTitle}
        </div>

        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
          {teamA} <span className="text-slate-600">vs</span> {teamB}
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          {venue} · Match Centre
        </p>
      </div>

      <MatchResult
        isCompleted={isCompleted}
        winner={winner}
        result={result}
      />
    </div>
  );
}
