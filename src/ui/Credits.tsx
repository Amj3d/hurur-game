import { X } from 'lucide-react';

interface CreditsProps {
  onClose: () => void;
}

export function Credits({ onClose }: CreditsProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 animate-fade-in">
      <div className="w-full max-w-md border border-[#c8a265]/35 bg-[#0c0d11]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-display text-lg tracking-[0.14em] text-[#efe9dd] uppercase">
            Credits
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Credits"
            className="flex h-9 w-9 items-center justify-center border border-white/14 text-[#cfc7b8] hover:border-[#c8a265]/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-6 text-center">
          <div>
            <h3 className="font-display text-2xl tracking-[0.1em] text-[#efe9dd]">
              The Last Elevator
            </h3>
            <p className="mt-1 text-xs tracking-[0.18em] text-[#c8a265] uppercase">
              Grand Meridian Hotel Edition
            </p>
          </div>

          <div className="space-y-2 border-y border-white/10 py-4 text-xs leading-relaxed text-[#b2aa9c]">
            <p>Original 3D psychological horror experience.</p>
            <p>
              All 3D geometry, surface textures, facial expressions, and audio cues are generated procedurally in real time with Three.js and the Web Audio API.
            </p>
            <p>
              Progress, settings, and unlocked endings are saved locally in your browser.
            </p>
          </div>

          <p className="text-[11px] tracking-[0.14em] text-[#7c756a] uppercase">
            Built for desktop and mobile browsers
          </p>
        </div>

        <div className="border-t border-white/10 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#c8a265]/55 bg-[#c8a265]/15 px-5 text-xs font-semibold tracking-[0.14em] text-[#efe9dd] uppercase hover:bg-[#c8a265]/28"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
