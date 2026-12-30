import { X } from 'lucide-react';

interface HowToPlayProps {
  onClose: () => void;
}

export function HowToPlay({ onClose }: HowToPlayProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 animate-fade-in">
      <div className="flex max-h-[86vh] w-full max-w-lg flex-col border border-[#c8a265]/35 bg-[#0c0d11]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-display text-lg tracking-[0.14em] text-[#efe9dd] uppercase">
            How to Play
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How to Play"
            className="flex h-9 w-9 items-center justify-center border border-white/14 text-[#cfc7b8] hover:border-[#c8a265]/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="hotel-scroll flex flex-col gap-4 overflow-y-auto p-5 text-sm leading-relaxed text-[#cfc7b8]">
          <p>
            Work seven consecutive night shifts inside the <strong className="text-[#efe9dd]">Grand Meridian Hotel</strong>. At each floor, inspect the waiting passenger(s) carefully before pressing <strong className="text-[#72bf9b]">Allow Entry</strong> or <strong className="text-[#ea7880]">Deny Entry</strong>.
          </p>

          <div>
            <h3 className="mb-1.5 text-xs font-semibold tracking-[0.16em] text-[#c8a265] uppercase">
              What to Watch For
            </h3>
            <ul className="space-y-1 text-xs text-[#b5ad9f]">
              <li>• Unnaturally wide fixed smiles or sudden expression changes.</li>
              <li>• Erratic darting eyes, hollowed black pupils, or unblinking stares.</li>
              <li>• Tilted or snapping necks and elongated body proportions.</li>
              <li>• Missing contact shadows beneath shoes on the hotel carpet.</li>
              <li>• Glance at the brass mirror on the right wall for wrong or missing reflections.</li>
              <li>• On multi-passenger floors, if even one guest is abnormal, deny entry.</li>
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
            <div>
              <h3 className="mb-1.5 text-xs font-semibold tracking-[0.16em] text-[#c8a265] uppercase">
                Desktop Controls
              </h3>
              <ul className="space-y-1 font-mono-tabular text-[11px] text-[#b5ad9f]">
                <li>Drag mouse · Rotate camera</li>
                <li>WASD · Step inside cab</li>
                <li>E / Right-click · Zoom inspect</li>
                <li>M · Glance at side mirror</li>
                <li>F · Allow entry</li>
                <li>Q · Deny entry</li>
                <li>ESC · Pause shift</li>
              </ul>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold tracking-[0.16em] text-[#c8a265] uppercase">
                Mobile Controls
              </h3>
              <ul className="space-y-1 text-[11px] text-[#b5ad9f]">
                <li>Touch & drag screen to look around.</li>
                <li>Use Inspect & Mirror buttons for close checks.</li>
                <li>Tap Allow Entry or Deny Entry to decide.</li>
                <li>Use the bottom-left pad to shift position.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#c8a265]/55 bg-[#c8a265]/15 px-5 text-xs font-semibold tracking-[0.14em] text-[#efe9dd] uppercase hover:bg-[#c8a265]/28"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
