import { ENDINGS } from '../game/GameProgression';
import { GameSnapshot } from '../types/game';

interface GameOverProps {
  snapshot: GameSnapshot;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function GameOver({ snapshot, onRestart, onMainMenu }: GameOverProps) {
  const isVictory = snapshot.screen === 'victory';
  const endingId = snapshot.ending ?? (isVictory ? 'survivor' : 'trapped');
  const ending = ENDINGS[endingId];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-4 animate-fade-in">
      <div
        className={`w-full max-w-lg border bg-[#0b0c10] p-6 sm:p-8 ${
          isVictory ? 'border-[#c8a265]/55' : 'border-[#c92a35]/60'
        }`}
      >
        <p
          className={`text-xs font-semibold tracking-[0.22em] uppercase ${
            isVictory ? 'text-[#c8a265]' : 'text-[#e04853]'
          }`}
        >
          {ending.subtitle} · {isVictory ? 'Shift Survived' : `Ended on Day ${snapshot.day}`}
        </p>

        <h2 className="mt-2 font-display text-3xl tracking-[0.06em] text-[#efe9dd] sm:text-4xl">
          {ending.title}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#b2aa9c]">
          {ending.description}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 border-y border-white/10 py-4 sm:grid-cols-4">
          <div>
            <p className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">Final Score</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#efe9dd]">
              {snapshot.score.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">Best Score</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#c8a265]">
              {snapshot.bestScore.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">Caught</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#72bf9b]">
              {snapshot.anomaliesCaught}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">Mistakes</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#e6dfd3]">
              {snapshot.mistakes}
            </p>
          </div>
        </div>

        <p className="mt-3 font-mono-tabular text-xs text-[#9e9688]">
          Endings discovered: {snapshot.unlockedEndings.length} / 4 · Anomalies logged:{' '}
          {snapshot.discoveredAnomalies.length} / 12
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[48px] flex-1 border border-[#c8a265]/75 bg-[#c8a265]/22 px-4 text-xs font-semibold tracking-[0.15em] text-[#f5ede0] uppercase hover:bg-[#c8a265]/34"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[48px] border border-white/14 bg-[#14161b] px-5 text-xs font-medium tracking-[0.14em] text-[#cfc7b8] uppercase hover:text-white"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
