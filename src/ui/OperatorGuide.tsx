import { X } from 'lucide-react';
import { ALL_ANOMALY_TYPES, ANOMALY_DEFINITIONS } from '../game/PassengerData';
import { AnomalyType } from '../types/game';

interface OperatorGuideProps {
  discovered: AnomalyType[];
  onClose: () => void;
}

export function OperatorGuide({ discovered, onClose }: OperatorGuideProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 animate-fade-in">
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col border border-[#c8a265]/35 bg-[#0c0d11] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg tracking-[0.12em] text-[#efe9dd] uppercase">
              Operator Field Log
            </h2>
            <p className="mt-0.5 font-mono-tabular text-xs text-[#9e9688]">
              Documented anomalies: {discovered.length} / {ALL_ANOMALY_TYPES.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Operator Log"
            className="flex h-9 w-9 items-center justify-center border border-white/14 text-[#cfc7b8] hover:border-[#c8a265]/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="hotel-scroll grid gap-2.5 overflow-y-auto p-5 sm:grid-cols-2">
          {ALL_ANOMALY_TYPES.map((id) => {
            const def = ANOMALY_DEFINITIONS[id];
            const found = discovered.includes(id);
            return (
              <div
                key={id}
                className={`border p-3.5 ${
                  found
                    ? 'border-[#c8a265]/40 bg-[#141311]'
                    : 'border-white/10 bg-[#101116]/70'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#e6dfd3]">{def.title}</h3>
                  <span className="font-mono-tabular text-[10px] tracking-wider text-[#9e9688] uppercase">
                    {found ? 'Logged' : `Tier ${def.difficulty}`}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#a8a092]">
                  {def.clue}
                </p>
              </div>
            );
          })}
        </div>

        <div className="border-t border-white/10 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#c8a265]/55 bg-[#c8a265]/15 px-5 text-xs font-semibold tracking-[0.14em] text-[#efe9dd] uppercase hover:bg-[#c8a265]/28"
          >
            Return to Shift
          </button>
        </div>
      </div>
    </div>
  );
}
