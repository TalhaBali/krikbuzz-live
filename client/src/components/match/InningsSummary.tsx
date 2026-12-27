import type { InningsScore } from '../../types';

interface InningsSummaryProps {
  firstInnings: InningsScore;
  secondInnings?: InningsScore;
  isSecondInnings: boolean;
  battingTeam: string;
  bowlingTeam: string;
}

export default function InningsSummary({
  firstInnings,
  secondInnings,
  isSecondInnings,
  battingTeam,
  bowlingTeam,
}: InningsSummaryProps) {
  return (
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
  );
}
