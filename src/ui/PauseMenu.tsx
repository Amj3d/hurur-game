interface PauseMenuProps {
  day: number;
  floor: string;
  onResume: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseMenu({
  day,
  floor,
  onResume,
  onOpenSettings,
  onOpenHowToPlay,
  onRestart,
  onMainMenu,
}: PauseMenuProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4 animate-fade-in">
      <div className="w-full max-w-sm border border-[#c8a265]/35 bg-[#0c0d11] p-6 sm:p-7">
        <p className="font-mono-tabular text-xs tracking-[0.18em] text-[#c8a265] uppercase">
          Day {day} · Floor {floor}
        </p>
        <h2 className="mt-1 font-display text-2xl tracking-[0.12em] text-[#efe9dd] uppercase">
          Paused
        </h2>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[46px] w-full border border-[#c8a265]/70 bg-[#c8a265]/20 px-4 text-xs font-semibold tracking-[0.15em] text-[#f5ede0] uppercase hover:bg-[#c8a265]/32"
          >
            Resume Shift
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] w-full border border-white/14 bg-[#14161b] px-4 text-xs font-medium tracking-[0.14em] text-[#d6cec0] uppercase hover:border-[#c8a265]/50"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="min-h-[44px] w-full border border-white/14 bg-[#14161b] px-4 text-xs font-medium tracking-[0.14em] text-[#d6cec0] uppercase hover:border-[#c8a265]/50"
          >
            How to Play
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] w-full border border-white/14 bg-[#14161b] px-4 text-xs font-medium tracking-[0.14em] text-[#d6cec0] uppercase hover:border-[#c92a35]/60"
          >
            Restart Game
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[42px] w-full px-4 text-xs font-medium tracking-[0.14em] text-[#9e9688] uppercase hover:text-[#efe9dd]"
          >
            Return to Menu
          </button>
        </div>
      </div>
    </div>
  );
}
