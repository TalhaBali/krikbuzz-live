interface MatchResultProps {
  isCompleted: boolean;
  winner?: string | null;
  result?: string | null;
}

export default function MatchResult({
  isCompleted,
  winner,
  result,
}: MatchResultProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-[10px] font-bold tracking-widest text-slate-500">
        {isCompleted ? 'MATCH RESULT' : 'MATCH STATUS'}
      </p>

      <p className={`mt-1 font-bold ${
        isCompleted ? 'text-amber-300' : 'text-emerald-400'
      }`}>
        ● {isCompleted ? 'COMPLETED' : 'IN PROGRESS'}
      </p>

      {isCompleted && result && (
        <p className="mt-3 text-lg font-black leading-tight text-amber-200 sm:text-xl">
          {result}
        </p>
      )}

      {isCompleted && winner && (
        <p className="mt-2 text-sm font-bold text-slate-200">
          <span className="mr-2 text-[10px] tracking-widest text-slate-500">
            WINNER
          </span>
          {winner}
        </p>
      )}
    </div>
  );
}
