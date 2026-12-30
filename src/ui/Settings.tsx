import { useState } from 'react';
import { X } from 'lucide-react';
import { GameSettings, QualityPreset } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (partial: Partial<GameSettings>) => void;
  onResetAll: () => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: Array<{ value: QualityPreset; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export function SettingsModal({
  settings,
  onChange,
  onResetAll,
  onClose,
}: SettingsModalProps) {
  const [confirmWipe, setConfirmWipe] = useState(false);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 animate-fade-in">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col border border-[#c8a265]/35 bg-[#0c0d11]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-display text-lg tracking-[0.14em] text-[#efe9dd] uppercase">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="flex h-9 w-9 items-center justify-center border border-white/14 text-[#cfc7b8] hover:border-[#c8a265]/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="hotel-scroll flex flex-col gap-5 overflow-y-auto p-5">
          {/* Audio section */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#c8a265] uppercase">
              Audio
            </h3>

            <label className="flex items-center justify-between text-xs text-[#d6cec0]">
              <span>Mute All Audio</span>
              <input
                type="checkbox"
                checked={settings.muted}
                onChange={(e) => onChange({ muted: e.target.checked })}
                className="h-4 w-4 accent-[#c8a265]"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-[#c7bfb0]">
                <span>Master Volume</span>
                <span className="font-mono-tabular">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => onChange({ masterVolume: parseFloat(e.target.value) })}
                className="hotel-slider"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-[#c7bfb0]">
                <span>Ambience</span>
                <span className="font-mono-tabular">{Math.round(settings.ambienceVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.ambienceVolume}
                onChange={(e) => onChange({ ambienceVolume: parseFloat(e.target.value) })}
                className="hotel-slider"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-[#c7bfb0]">
                <span>Sound Effects</span>
                <span className="font-mono-tabular">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onChange({ sfxVolume: parseFloat(e.target.value) })}
                className="hotel-slider"
              />
            </div>
          </div>

          <hr className="border-white/10" />

          {/* Controls & Gameplay */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#c8a265] uppercase">
              Controls & Display
            </h3>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-[#c7bfb0]">
                <span>Look Sensitivity</span>
                <span className="font-mono-tabular">{settings.lookSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.0}
                step={0.1}
                value={settings.lookSensitivity}
                onChange={(e) => onChange({ lookSensitivity: parseFloat(e.target.value) })}
                className="hotel-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-[#d6cec0]">
              <span>Invert Vertical Look</span>
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(e) => onChange({ invertY: e.target.checked })}
                className="h-4 w-4 accent-[#c8a265]"
              />
            </label>

            <label className="flex items-center justify-between text-xs text-[#d6cec0]">
              <span>Show Inspection Hints</span>
              <input
                type="checkbox"
                checked={settings.showGuideHints}
                onChange={(e) => onChange({ showGuideHints: e.target.checked })}
                className="h-4 w-4 accent-[#c8a265]"
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-xs text-[#c7bfb0]">Graphics Quality</span>
              <div className="grid grid-cols-4 gap-1.5">
                {QUALITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChange({ quality: opt.value })}
                    className={`min-h-[38px] border text-xs font-medium uppercase tracking-wider transition-colors ${
                      settings.quality === opt.value
                        ? 'border-[#c8a265] bg-[#c8a265]/22 text-[#f5ede0]'
                        : 'border-white/14 bg-[#14161b] text-[#9e9688] hover:text-[#e6dfd3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <hr className="border-white/10" />

          {/* Save Management */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[#9e9688]">Erase saved run, endings & log</span>
            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="min-h-[36px] border border-[#c92a35]/50 px-3 text-[11px] font-medium tracking-wider text-[#f09ca2] uppercase hover:bg-[#c92a35]/18"
              >
                Reset Data
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="min-h-[36px] border border-white/14 px-2.5 text-[11px] text-[#cfc7b8] uppercase"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmWipe(false);
                    onClose();
                  }}
                  className="min-h-[36px] border border-[#c92a35] bg-[#c92a35]/30 px-2.5 text-[11px] font-semibold text-white uppercase"
                >
                  Confirm
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#c8a265]/55 bg-[#c8a265]/15 px-5 text-xs font-semibold tracking-[0.14em] text-[#efe9dd] uppercase hover:bg-[#c8a265]/28"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
