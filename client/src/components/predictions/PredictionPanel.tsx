import type { Bucket } from '../../types';

interface PredictionPanelProps {
  battingTeam: string;
  bucket: Bucket;
  isCompleted: boolean;
  token: string;
  busy: boolean;
  predictionMessage: string;
  nextOver: number;
  onBucketChange: (bucket: Bucket) => void;
  onSubmit: () => void;
}

export default function PredictionPanel({
  battingTeam,
  bucket,
  isCompleted,
  token,
  busy,
  predictionMessage,
  nextOver,
  onBucketChange,
  onSubmit,
}: PredictionPanelProps) {
  return (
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
              onClick={() => onBucketChange(value)}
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
        onClick={onSubmit}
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
  );
}
