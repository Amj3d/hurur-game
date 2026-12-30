interface MainMenuProps {
  canContinue: boolean;
  currentDay: number;
  bestScore: number;
  unlockedEndingsCount: number;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
  onOpenCredits: () => void;
}

export function MainMenu({
  canContinue,
  currentDay,
  bestScore,
  unlockedEndingsCount,
  onNewGame,
  onContinue,
  onOpenSettings,
  onOpenHowToPlay,
  onOpenCredits,
}: MainMenuProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#07080a]/92 via-[#07080a]/55 to-[#07080a]/25 p-6 sm:p-10 md:p-14">
      {/* Top quiet hotel emblem */}
      <div className="flex items-center justify-between text-xs tracking-[0.22em] text-[#9e9688]">
        <span className="font-display uppercase text-[#c8a265]">Grand Meridian Hotel</span>
        {bestScore > 0 && (
          <span className="font-mono-tabular text-[#c9c0b1]">
            Best {bestScore.toLocaleString()} · Endings {unlockedEndingsCount}/4
          </span>
        )}
      </div>

      {/* Main Title + Menu Stack */}
      <div className="my-auto max-w-lg py-6">
        <p className="mb-3 text-xs font-medium tracking-[0.28em] text-[#c8a265] uppercase">
          Night Shift Operator
        </p>
        <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-[0.06em] text-[#efe9dd] sm:text-5xl md:text-6xl">
          The Last Elevator
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#b2aa9c] sm:text-[15px]">
          Seven nights between the lobby and the thirteenth floor. Watch their eyes, check the mirror, and never let the wrong guest step inside.
        </p>

        <nav className="mt-8 flex flex-col items-start gap-2.5 sm:mt-10">
          {canContinue && (
            <button
              type="button"
              onClick={onContinue}
              className="group flex min-h-[46px] w-full max-w-[260px] items-center justify-between border border-[#c8a265]/60 bg-[#c8a265]/15 px-5 py-2.5 text-left text-sm font-semibold tracking-[0.14em] text-[#f4ecde] uppercase transition-colors hover:bg-[#c8a265]/28 focus-visible:outline-2 focus-visible:outline-[#c8a265]"
            >
              <span className="whitespace-nowrap">Continue</span>
              <span className="font-mono-tabular text-xs text-[#c8a265]">Day {currentDay}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewGame}
            className={`flex min-h-[46px] w-full max-w-[260px] items-center justify-between px-5 py-2.5 text-left text-sm font-semibold tracking-[0.14em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-[#c8a265] ${
              canContinue
                ? 'border border-[#e6dfd3]/18 bg-[#0e0f13]/85 text-[#e6dfd3] hover:border-[#c8a265]/55 hover:text-[#f4ecde]'
                : 'border border-[#c8a265]/70 bg-[#c8a265]/20 text-[#f4ecde] hover:bg-[#c8a265]/32'
            }`}
          >
            <span className="whitespace-nowrap">New Game</span>
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="flex min-h-[42px] w-full max-w-[260px] items-center px-5 py-2 text-left text-xs font-medium tracking-[0.16em] text-[#cfc7b8] uppercase transition-colors hover:bg-white/5 hover:text-[#f2ebde] focus-visible:outline-2 focus-visible:outline-[#c8a265]"
          >
            <span className="whitespace-nowrap">How to Play</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-h-[42px] w-full max-w-[260px] items-center px-5 py-2 text-left text-xs font-medium tracking-[0.16em] text-[#cfc7b8] uppercase transition-colors hover:bg-white/5 hover:text-[#f2ebde] focus-visible:outline-2 focus-visible:outline-[#c8a265]"
          >
            <span className="whitespace-nowrap">Settings</span>
          </button>

          <button
            type="button"
            onClick={onOpenCredits}
            className="flex min-h-[42px] w-full max-w-[260px] items-center px-5 py-2 text-left text-xs font-medium tracking-[0.16em] text-[#9e9688] uppercase transition-colors hover:bg-white/5 hover:text-[#e6dfd3] focus-visible:outline-2 focus-visible:outline-[#c8a265]"
          >
            <span className="whitespace-nowrap">Credits</span>
          </button>
        </nav>
      </div>

      {/* Quiet bottom helper line */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] tracking-[0.14em] text-[#8d8578]">
        <span>Headphones recommended · Desktop & Mobile</span>
        <span className="font-mono-tabular">Drag to look · F Allow · Q Deny</span>
      </div>
    </div>
  );
}
