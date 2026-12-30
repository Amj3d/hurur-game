import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioManager } from './game/AudioManager';
import { GameManager } from './game/GameManager';
import { ElevatorScene } from './scenes/ElevatorScene';
import { MainMenu } from './scenes/MainMenu';
import { Credits } from './ui/Credits';
import { DaySummary } from './ui/DaySummary';
import { GameButtons } from './ui/GameButtons';
import { GameHUD } from './ui/GameHUD';
import { GameOver } from './ui/GameOver';
import { HowToPlay } from './ui/HowToPlay';
import { OperatorGuide } from './ui/OperatorGuide';
import { PauseMenu } from './ui/PauseMenu';
import { SettingsModal } from './ui/Settings';
import { GameSettings, GameSnapshot } from './types/game';

export default function App() {
  const manager = useMemo(() => new GameManager(), []);
  const audio = useMemo(() => new AudioManager(), []);
  const moveInputRef = useRef({ x: 0, y: 0 });

  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => manager.getSnapshot());
  const [settings, setSettings] = useState<GameSettings>(() => manager.getSettings());
  const [modal, setModal] = useState<'none' | 'settings' | 'howto' | 'credits' | 'guide'>('none');
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [shaking, setShaking] = useState(false);

  // Mobile virtual joystick drag tracking
  const joyRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setIsTouchDevice(
      window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window
    );
    audio.applySettings(manager.getSettings());

    const unsubscribe = manager.subscribe((next) => {
      setSnapshot(next);
      setSettings(manager.getSettings());
    });

    return () => {
      unsubscribe();
      audio.dispose();
    };
  }, [manager, audio]);

  // Trigger brief screen shake on jump-scare breach
  useEffect(() => {
    if (snapshot.scareTrigger <= 0) return;
    setShaking(true);
    const id = window.setTimeout(() => setShaking(false), 380);
    return () => window.clearTimeout(id);
  }, [snapshot.scareTrigger]);

  // Prevent mobile page bounce/zoom only while actively playing
  useEffect(() => {
    if (snapshot.screen === 'playing') {
      document.body.classList.add('game-active-lock');
    } else {
      document.body.classList.remove('game-active-lock');
    }
    return () => document.body.classList.remove('game-active-lock');
  }, [snapshot.screen]);

  const handleSettingsChange = (partial: Partial<GameSettings>) => {
    audio.unlock();
    manager.updateSettings(partial);
    const updated = manager.getSettings();
    setSettings(updated);
    audio.applySettings(updated);
  };

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 14;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    moveInputRef.current.x = dx / maxR;
    moveInputRef.current.y = dy / maxR;
  };

  const handleJoyEnd = () => {
    setJoyKnob({ x: 0, y: 0 });
    moveInputRef.current.x = 0;
    moveInputRef.current.y = 0;
  };

  const showDangerVignette =
    snapshot.screen === 'playing' &&
    (snapshot.danger >= 50 || snapshot.activeEvent?.type === 'red_outage');

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#07080a] ${
        shaking ? 'scare-shake' : ''
      }`}
    >
      {/* Persistent full-bleed 3D elevator scene */}
      <ElevatorScene
        manager={manager}
        audio={audio}
        settings={settings}
        moveInputRef={moveInputRef}
      />

      {/* Atmospheric vignette overlay */}
      <div className="cinema-vignette pointer-events-none absolute inset-0 z-10" />

      {/* Danger crimson vignette overlay */}
      {showDangerVignette && (
        <div
          className="danger-vignette pointer-events-none absolute inset-0 z-10 transition-opacity duration-500"
          style={{
            opacity:
              snapshot.activeEvent?.type === 'red_outage'
                ? 0.85
                : Math.min(0.65, (snapshot.danger - 40) / 80),
          }}
        />
      )}

      {/* Main Menu */}
      {snapshot.screen === 'menu' && (
        <MainMenu
          canContinue={snapshot.canContinue}
          currentDay={snapshot.day}
          bestScore={snapshot.bestScore}
          unlockedEndingsCount={snapshot.unlockedEndings.length}
          onNewGame={() => {
            audio.unlock();
            audio.playButtonClick();
            setModal('none');
            manager.startNewGame();
          }}
          onContinue={() => {
            audio.unlock();
            audio.playButtonClick();
            setModal('none');
            manager.continueGame();
          }}
          onOpenSettings={() => {
            audio.unlock();
            setModal('settings');
          }}
          onOpenHowToPlay={() => {
            audio.unlock();
            setModal('howto');
          }}
          onOpenCredits={() => {
            audio.unlock();
            setModal('credits');
          }}
        />
      )}

      {/* Active Gameplay HUD & Controls */}
      {snapshot.screen === 'playing' && (
        <>
          <GameHUD
            snapshot={snapshot}
            muted={settings.muted}
            showGuideHints={settings.showGuideHints}
            onToggleMute={() => handleSettingsChange({ muted: !settings.muted })}
            onOpenGuide={() => setModal('guide')}
            onPause={() => manager.togglePause()}
          />

          {/* Compact Mobile Virtual Movement Pad (shown on touch devices only) */}
          {isTouchDevice && (
            <div
              ref={joyRef}
              onTouchStart={(e) => {
                if (e.touches[0]) handleJoyMove(e.touches[0].clientX, e.touches[0].clientY);
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) handleJoyMove(e.touches[0].clientX, e.touches[0].clientY);
              }}
              onTouchEnd={handleJoyEnd}
              onTouchCancel={handleJoyEnd}
              className="pointer-events-auto absolute bottom-36 left-4 z-20 flex h-20 w-20 items-center justify-center rounded-full border border-[#c8a265]/30 bg-[#0a0b0e]/55"
              aria-label="Move inside elevator"
            >
              <div
                className="h-8 w-8 rounded-full border border-[#c8a265]/65 bg-[#c8a265]/28"
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>
          )}

          <GameButtons
            snapshot={snapshot}
            onAllow={() => manager.submitDecision('allow')}
            onDeny={() => manager.submitDecision('deny')}
            onToggleInspect={() => {
              audio.unlock();
              manager.setInspecting(!snapshot.inspecting);
            }}
            onToggleMirror={() => {
              audio.unlock();
              manager.toggleMirrorGlance();
            }}
          />
        </>
      )}

      {/* Pause Overlay */}
      {snapshot.screen === 'paused' && (
        <PauseMenu
          day={snapshot.day}
          floor={snapshot.displayFloor}
          onResume={() => manager.togglePause()}
          onOpenSettings={() => setModal('settings')}
          onOpenHowToPlay={() => setModal('howto')}
          onRestart={() => {
            audio.unlock();
            manager.startNewGame();
          }}
          onMainMenu={() => manager.returnToMenu()}
        />
      )}

      {/* Inter-day Briefing Screen */}
      {snapshot.screen === 'day_complete' && (
        <DaySummary
          snapshot={snapshot}
          onStartNextDay={() => {
            audio.unlock();
            audio.playButtonClick();
            manager.startNextDay();
          }}
          onMainMenu={() => manager.returnToMenu()}
        />
      )}

      {/* Ending / Game Over Screen */}
      {(snapshot.screen === 'gameover' || snapshot.screen === 'victory') && (
        <GameOver
          snapshot={snapshot}
          onRestart={() => {
            audio.unlock();
            audio.playButtonClick();
            manager.startNewGame();
          }}
          onMainMenu={() => manager.returnToMenu()}
        />
      )}

      {/* Utility Modals */}
      {modal === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onResetAll={() => {
            manager.resetAllData();
            audio.applySettings(manager.getSettings());
          }}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'howto' && <HowToPlay onClose={() => setModal('none')} />}
      {modal === 'credits' && <Credits onClose={() => setModal('none')} />}
      {modal === 'guide' && (
        <OperatorGuide
          discovered={snapshot.discoveredAnomalies}
          onClose={() => setModal('none')}
        />
      )}
    </div>
  );
}
