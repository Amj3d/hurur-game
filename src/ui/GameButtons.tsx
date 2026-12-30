import { Eye, FlipHorizontal2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { GameSnapshot } from '../types/game';

interface GameButtonsProps {
  snapshot: GameSnapshot;
  onAllow: () => void;
  onDeny: () => void;
  onToggleInspect: () => void;
  onToggleMirror: () => void;
}

export function GameButtons({
  snapshot,
  onAllow,
  onDeny,
  onToggleInspect,
  onToggleMirror,
}: GameButtonsProps) {
  const canDecide = snapshot.phase === 'inspecting';

  const statusLabel =
    snapshot.phase === 'moving'
      ? `Moving to floor ${snapshot.displayFloor}...`
      : snapshot.phase === 'arriving'
        ? `Arriving at floor ${snapshot.displayFloor}`
        : snapshot.phase === 'doors_opening'
          ? 'Doors opening...'
          : snapshot.phase === 'doors_closing'
            ? 'Doors closing...'
            : snapshot.phase === 'evaluating'
              ? 'Recording decision...'
              : 'Inspect passengers before deciding';

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-3 pb-4 sm:p-5">
      {/* Subtle phase caption */}
      <p className="text-[11px] tracking-[0.16em] text-[#b8b0a2] uppercase">
        {statusLabel}
      </p>

      {/* Unified bottom decision dock */}
      <div className="pointer-events-auto flex w-full max-w-[680px] flex-col gap-2 border border-[#c8a265]/26 bg-[#0a0b0e]/90 p-2 sm:flex-row sm:items-center sm:p-2.5">
        {/* Inspection Utility Toggles */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleInspect}
            disabled={!canDecide}
            className={`flex min-h-[46px] flex-1 items-center justify-center gap-1.5 border px-3 text-xs font-medium tracking-[0.1em] uppercase transition-colors disabled:opacity-40 sm:flex-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#c8a265] ${
              snapshot.inspecting
                ? 'border-[#c8a265] bg-[#c8a265]/25 text-[#f6efe2]'
                : 'border-white/14 bg-[#14161b] text-[#d6cec0] hover:border-[#c8a265]/50'
            }`}
          >
            <Eye className="h-4 w-4 shrink-0" />
            <span>Inspect</span>
          </button>

          <button
            type="button"
            onClick={onToggleMirror}
            disabled={!canDecide}
            className={`flex min-h-[46px] flex-1 items-center justify-center gap-1.5 border px-3 text-xs font-medium tracking-[0.1em] uppercase transition-colors disabled:opacity-40 sm:flex-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#c8a265] ${
              snapshot.mirrorGlance
                ? 'border-[#c8a265] bg-[#c8a265]/25 text-[#f6efe2]'
                : 'border-white/14 bg-[#14161b] text-[#d6cec0] hover:border-[#c8a265]/50'
            }`}
          >
            <FlipHorizontal2 className="h-4 w-4 shrink-0" />
            <span>Mirror</span>
          </button>
        </div>

        {/* Primary Allow / Deny Action Buttons */}
        <div className="flex flex-1 items-center gap-2">
          <button
            type="button"
            onClick={onAllow}
            disabled={!canDecide}
            className="flex min-h-[50px] flex-1 items-center justify-center gap-2 border border-[#4c8c6f]/75 bg-[#122b20] px-4 text-xs font-semibold tracking-[0.13em] text-[#e6f6ee] uppercase transition-colors hover:bg-[#19402f] active:bg-[#1f4f3a] disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#5ab089]"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Allow Entry</span>
            <span className="hidden font-mono-tabular text-[10px] opacity-70 sm:inline">F</span>
          </button>

          <button
            type="button"
            onClick={onDeny}
            disabled={!canDecide}
            className="flex min-h-[50px] flex-1 items-center justify-center gap-2 border border-[#c92a35]/80 bg-[#2e1013] px-4 text-xs font-semibold tracking-[0.13em] text-[#fae6e8] uppercase transition-colors hover:bg-[#47161b] active:bg-[#5c1c23] disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#e04853]"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Deny Entry</span>
            <span className="hidden font-mono-tabular text-[10px] opacity-70 sm:inline">Q</span>
          </button>
        </div>
      </div>
    </div>
  );
}
