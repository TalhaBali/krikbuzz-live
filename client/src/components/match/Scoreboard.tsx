
import type { InningsScore, Scoreboard as ScoreboardData } from '../../types';

interface ScoreboardProps {
  score: ScoreboardData | null;
  isSecondInnings: boolean;
  isCompleted: boolean;
  firstInnings?: InningsScore;
  battingTeam: string;
  bowlingTeam: string;
  target: number;
  requiredRuns: number;
  format?: string;
}

function getTeamIcon(team: string) {
  const name = team.toLowerCase();

  if (name.includes('india')) return '🇮🇳';
  if (name.includes('australia')) return '🇦🇺';
  if (name.includes('england')) return '🏴';
  if (name.includes('pakistan')) return '🇵🇰';
  if (name.includes('south africa')) return '🇿🇦';
  if (name.includes('new zealand')) return '🇳🇿';
  if (name.includes('sri lanka')) return '🇱🇰';
  if (name.includes('bangladesh')) return '🇧🇩';
  if (name.includes('afghanistan')) return '🇦🇫';
  if (name.includes('west indies')) return '🏏';

  return '🏏';
}

export default function Scoreboard({
  score,
  isSecondInnings,
  isCompleted,
  firstInnings,
  battingTeam,
  bowlingTeam,
  target,
  requiredRuns,
  format = 'T20',
}: ScoreboardProps) {
  const showTarget = isSecondInnings && target > 0;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-[#102a2b] via-[#10202b] to-[#10182b] p-6 shadow-2xl shadow-emerald-950/20 sm:p-9">
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`rounded-full px-3 py-1.5 text-xs font-black tracking-widest ${
            isCompleted
              ? 'bg-amber-500/15 text-amber-300'
              : 'bg-red-500/15 text-red-300'
          }`}>
            ● {isCompleted ? 'FINAL SCORE' : 'LIVE SCORE'}
          </span>

          <span className="text-xs text-slate-400">
            {isSecondInnings ? '2nd Innings' : '1st Innings'}
          </span>
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_auto_1fr] md:items-center">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-4xl">
                {getTeamIcon(battingTeam)}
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

          <div className="md:text-right">
            <div className="flex items-center gap-3 md:justify-end">
              <span className="text-4xl">
                {getTeamIcon(bowlingTeam)}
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

        {showTarget && (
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
              <p className="text-xs text-slate-400">
                {isCompleted ? 'MATCH RESULT' : 'TO WIN'}
              </p>

              <p className="mt-1 text-2xl font-black">
                {isCompleted
                  ? score?.result
                  : requiredRuns === 0
                    ? 'Target reached'
                    : `${requiredRuns} runs`}
              </p>
            </div>
          </div>
        )}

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
            <p className="mt-2 text-2xl font-black">
              {format.toUpperCase()}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
