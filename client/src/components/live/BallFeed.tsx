
import type { Ball } from '../../types';

interface BallFeedProps {
  balls: Ball[];
}

export default function BallFeed({ balls }: BallFeedProps) {
  return (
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
              className="rounded-xl border border-white/5 bg-white/[0.025] px-4 py-3 transition hover:bg-white/[0.06]"
            >
              <div className="flex items-center justify-between">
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

              {ball.commentary && (
                <div className="mt-3 rounded-lg border border-emerald-400/10 bg-emerald-400/[0.05] p-3">
                  <p className="mb-1 text-[10px] font-bold tracking-widest text-emerald-400">
                    AI COMMENTARY
                  </p>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {ball.commentary}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
