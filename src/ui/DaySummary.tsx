import { getDayConfig } from '../game/GameProgression';
import { GameSnapshot } from '../types/game';

interface DaySummaryProps {
  snapshot: GameSnapshot;
  onStartNextDay: () => void;
  onMainMenu: () => void;
}

export function DaySummary({ snapshot, onStartNextDay, onMainMenu }: DaySummaryProps) {
  const nextCfg = getDayConfig(Math.min(7, snapshot.day + 1));

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-4 animate-fade-in">
      <div className="w-full max-w-md border border-[#c8a265]/40 bg-[#0c0d11] p-6 sm:p-8">
        <p className="font-mono-tabular text-xs tracking-[0.2em] text-[#c8a265] uppercase">
          Shift Complete · Night {snapshot.day} of 7
        </p>
        <h2 className="mt-1 font-display text-2xl tracking-[0.08em] text-[#efe9dd] sm:text-3xl">
          {snapshot.dayTitle}
        </h2>

        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/10 py-4 text-center">
          <div>
            <p className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">Shift Score</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#efe9dd]">
              +{snapshot.dayScoreGained}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">Caught</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#72bf9b]">
              {snapshot.dayAnomaliesCaught}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">Mistakes</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#e6dfd3]">
              {snapshot.dayMistakes}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#c8a265] uppercase">
            Next: {nextCfg.title}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#b2aa9c]">
            {nextCfg.briefing}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onStartNextDay}
            className="min-h-[48px] flex-1 border border-[#c8a265]/75 bg-[#c8a265]/22 px-4 text-xs font-semibold tracking-[0.15em] text-[#f5ede0] uppercase hover:bg-[#c8a265]/34"
          >
            Begin Night {nextCfg.day}
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[48px] border border-white/14 bg-[#14161b] px-4 text-xs font-medium tracking-[0.14em] text-[#cfc7b8] uppercase hover:text-white"
          >
            Menu
          </button>
        </div>
      </div>
    </div>
  );
}
