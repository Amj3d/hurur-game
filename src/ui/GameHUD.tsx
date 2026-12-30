import { BookOpen, Pause, Volume2, VolumeX } from 'lucide-react';
import { GameSnapshot } from '../types/game';

interface GameHUDProps {
  snapshot: GameSnapshot;
  muted: boolean;
  showGuideHints: boolean;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onPause: () => void;
}

export function GameHUD({
  snapshot,
  muted,
  showGuideHints,
  onToggleMute,
  onOpenGuide,
  onPause,
}: GameHUDProps) {
  const dangerPct = Math.round(snapshot.danger);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-3 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        {/* Top-left clean unboxed typographic HUD strip */}
        <div className="flex flex-col gap-1.5 bg-[#0a0b0e]/82 px-3.5 py-2.5 border border-[#c8a265]/22">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tracking-[0.16em] text-[#9e9688] uppercase">
            <span className="font-semibold text-[#c8a265] whitespace-nowrap">
              Day {snapshot.day} / 7
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#e6dfd3] whitespace-nowrap">
              Stop {snapshot.stopIndex}/{snapshot.stopsTotal}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#e6dfd3] whitespace-nowrap">
              Floor {snapshot.displayFloor}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="font-mono-tabular text-[#efe9dd] whitespace-nowrap">
              Score <strong className="font-semibold">{snapshot.score.toLocaleString()}</strong>
            </span>
            <span className="font-mono-tabular text-[#cfc7b8] whitespace-nowrap">
              Lives{' '}
              <strong
                className={
                  snapshot.lives <= 1 ? 'text-[#e03e49]' : 'text-[#e6dfd3]'
                }
              >
                {snapshot.lives}/{snapshot.maxLives}
              </strong>
            </span>
            <span className="font-mono-tabular text-[#9e9688] whitespace-nowrap">
              Mistakes {snapshot.mistakes}
            </span>
          </div>

          {/* Subtle danger bar */}
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-[10px] tracking-[0.14em] text-[#9e9688] uppercase">
              Danger
            </span>
            <div className="h-[3px] w-28 bg-white/10 sm:w-36">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${dangerPct}%`,
                  backgroundColor:
                    dangerPct >= 65 ? '#c92a35' : dangerPct >= 35 ? '#c8833e' : '#c8a265',
                }}
              />
            </div>
            <span className="font-mono-tabular text-[10px] text-[#9e9688]">
              {dangerPct}%
            </span>
          </div>
        </div>

        {/* Top-right compact functional icon actions */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenGuide}
            title="Operator Log"
            aria-label="Open Operator Log"
            className="flex h-10 w-10 items-center justify-center border border-[#c8a265]/25 bg-[#0a0b0e]/85 text-[#d8cfc0] transition-colors hover:border-[#c8a265]/60 hover:text-[#f5ede0] focus-visible:outline-2 focus-visible:outline-[#c8a265]"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex h-10 w-10 items-center justify-center border border-[#c8a265]/25 bg-[#0a0b0e]/85 text-[#d8cfc0] transition-colors hover:border-[#c8a265]/60 hover:text-[#f5ede0] focus-visible:outline-2 focus-visible:outline-[#c8a265]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            title="Pause (ESC)"
            aria-label="Pause Game"
            className="flex h-10 w-10 items-center justify-center border border-[#c8a265]/25 bg-[#0a0b0e]/85 text-[#d8cfc0] transition-colors hover:border-[#c8a265]/60 hover:text-[#f5ede0] focus-visible:outline-2 focus-visible:outline-[#c8a265]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Subtle evaluation / horror feedback banner */}
      {snapshot.phase === 'evaluating' && snapshot.lastEvaluation && (
        <div
          className={`mx-auto mt-2 max-w-md border px-5 py-3 text-center animate-fade-in ${
            snapshot.lastEvaluation.wasCorrect
              ? 'border-[#4c8c6f]/65 bg-[#0a1410]/92 text-[#d9efe5]'
              : 'border-[#c92a35]/75 bg-[#1a090b]/94 text-[#f5d7da]'
          }`}
        >
          <p className="font-display text-sm font-semibold tracking-[0.14em] uppercase">
            {snapshot.lastEvaluation.headline}
            {snapshot.lastEvaluation.scoreDelta > 0 && (
              <span className="ml-2 font-mono-tabular text-xs text-[#c8a265]">
                +{snapshot.lastEvaluation.scoreDelta}
              </span>
            )}
          </p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">
            {snapshot.lastEvaluation.detail}
          </p>
        </div>
      )}

      {/* Subtle passenger waiting name line while inspecting */}
      {snapshot.phase === 'inspecting' && snapshot.passengers.length > 0 && (
        <div className="mx-auto mt-1 flex flex-col items-center gap-1">
          <div className="bg-[#0a0b0e]/78 px-4 py-1.5 text-center border border-[#c8a265]/18">
            <p className="text-xs tracking-[0.12em] text-[#e6dfd3]">
              {snapshot.passengers.map((p) => `${p.profile.name} (${p.profile.role})`).join(' · ')}
            </p>
            {showGuideHints && (
              <p className="mt-0.5 text-[11px] text-[#9e9688]">
                {snapshot.dayHint}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Whisper subtitle */}
      {snapshot.subtitleText && (
        <div className="mx-auto mt-4 max-w-sm bg-[#07080a]/86 px-4 py-2 text-center italic text-xs tracking-wide text-[#d4b8b8] border border-[#c92a35]/30 animate-fade-in">
          “{snapshot.subtitleText}”
        </div>
      )}
    </div>
  );
}
