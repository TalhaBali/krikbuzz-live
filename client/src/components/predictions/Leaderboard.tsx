import type { LeaderboardEntry } from '../../types';

interface LeaderboardProps {
  leaderboard: LeaderboardEntry[];
  onRefresh: () => void;
}

export default function Leaderboard({
  leaderboard,
  onRefresh,
}: LeaderboardProps) {
  return (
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
          onClick={onRefresh}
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
  );
}
