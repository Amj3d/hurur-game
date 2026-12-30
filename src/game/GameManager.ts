import {
  ActiveHorrorEvent,
  AnomalyType,
  EndingId,
  GameScreen,
  GameSettings,
  GameSnapshot,
  RoundPhase,
  SaveData,
  SpawnedPassenger,
  StopEvaluation,
} from '../types/game';
import { pickAnomalyType } from './AnomalySystem';
import { getDayConfig, resolveEnding } from './GameProgression';
import { HorrorEventSystem } from './HorrorEventSystem';
import { ANOMALY_DEFINITIONS, PASSENGER_ROSTER } from './PassengerData';
import { loadSave, persistSave, resetRunKeepSettings, wipeAllData } from './Storage';

type SnapshotListener = (snap: GameSnapshot) => void;

export interface GameSceneHooks {
  onFloorChanged: (floor: number, display: string, direction: 'UP' | 'DOWN' | 'IDLE', glitch: boolean) => void;
  onDoorsChange: (open: boolean) => void;
  onSpawnPassengers: (passengers: SpawnedPassenger[]) => void;
  onClearPassengers: () => void;
  onPassengerReaction: (reaction: SpawnedPassenger['reaction']) => void;
  onHorrorEvent: (event: ActiveHorrorEvent | null) => void;
  onSound: (sound: 'bell' | 'doorOpen' | 'doorClose' | 'click' | 'correct' | 'footsteps' | 'whisper' | 'scare' | 'wrongHuman' | 'anomalyReveal' | 'doorBang' | 'flicker') => void;
  onSetMoving: (moving: boolean) => void;
  onTriggerExpressionShift: () => void;
  onTriggerMirrorGlitch: () => void;
}

const MAX_LIVES = 3;

export class GameManager {
  private save: SaveData;
  private screen: GameScreen = 'menu';
  private phase: RoundPhase = 'idle';
  private phaseTimer = 0;

  private day = 1;
  private stopIndex = 0;
  private floor = 1;
  private displayFloor = '1';
  private direction: 'UP' | 'DOWN' | 'IDLE' = 'IDLE';

  private score = 0;
  private lives = MAX_LIVES;
  private mistakes = 0;
  private danger = 0;
  private streak = 0;
  private bestStreak = 0;
  private correctDecisions = 0;
  private anomaliesCaught = 0;
  private anomaliesMissed = 0;
  private falseRejects = 0;

  private dayMistakes = 0;
  private dayScoreGained = 0;
  private dayAnomaliesCaught = 0;

  private passengers: SpawnedPassenger[] = [];
  private lastEvaluation: StopEvaluation | null = null;
  private ending: EndingId | null = null;
  private recentAnomalies: AnomalyType[] = [];
  private recentProfileIds: string[] = [];

  private inspecting = false;
  private mirrorGlance = false;
  private scareTrigger = 0;
  private subtitleText: string | null = null;
  private subtitleTimer = 0;
  private stopObserveElapsed = 0;
  private disappearEventDone = false;

  private readonly horror = new HorrorEventSystem();
  private listeners = new Set<SnapshotListener>();
  private hooks: GameSceneHooks | null = null;

  constructor() {
    this.save = loadSave();
    this.bestStreak = this.save.bestStreak;
  }

  public attachHooks(hooks: GameSceneHooks): void {
    this.hooks = hooks;
  }

  public detachHooks(): void {
    this.hooks = null;
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSettings(): GameSettings {
    return { ...this.save.settings };
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.save = {
      ...this.save,
      settings: { ...this.save.settings, ...partial },
    };
    persistSave(this.save);
    this.emit();
  }

  public resetAllData(): void {
    this.save = wipeAllData();
    this.bestStreak = 0;
    this.screen = 'menu';
    this.phase = 'idle';
    this.emit();
  }

  public startNewGame(): void {
    this.save = resetRunKeepSettings(this.save);
    this.day = 1;
    this.score = 0;
    this.lives = MAX_LIVES;
    this.mistakes = 0;
    this.danger = 0;
    this.streak = 0;
    this.correctDecisions = 0;
    this.anomaliesCaught = 0;
    this.anomaliesMissed = 0;
    this.falseRejects = 0;
    this.ending = null;
    this.recentAnomalies = [];
    this.recentProfileIds = [];
    this.save.hasActiveRun = true;
    this.save.currentDay = 1;
    persistSave(this.save);
    this.beginDay(1);
  }

  public continueGame(): void {
    if (!this.save.hasActiveRun) {
      this.startNewGame();
      return;
    }
    this.day = Math.max(1, Math.min(7, this.save.currentDay));
    this.score = this.save.score;
    this.lives = Math.max(1, this.save.lives);
    this.mistakes = this.save.mistakes;
    this.danger = this.save.danger;
    this.streak = this.save.streak;
    this.correctDecisions = this.save.correctDecisions;
    this.anomaliesCaught = this.save.anomaliesCaught;
    this.anomaliesMissed = this.save.anomaliesMissed;
    this.falseRejects = this.save.falseRejects;
    this.ending = null;
    this.beginDay(this.day);
  }

  public startNextDay(): void {
    if (this.day >= 7) {
      this.finishGame(true);
      return;
    }
    this.day += 1;
    this.save.currentDay = this.day;
    this.save.hasActiveRun = true;
    persistSave(this.save);
    this.beginDay(this.day);
  }

  private beginDay(dayNumber: number): void {
    this.day = dayNumber;
    this.stopIndex = 0;
    this.dayMistakes = 0;
    this.dayScoreGained = 0;
    this.dayAnomaliesCaught = 0;
    this.lastEvaluation = null;
    this.inspecting = false;
    this.mirrorGlance = false;
    this.subtitleText = null;
    this.horror.reset();
    this.hooks?.onHorrorEvent(null);
    this.hooks?.onClearPassengers();
    this.hooks?.onDoorsChange(false);

    this.screen = 'playing';
    this.startNextStop();
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.hooks?.onSetMoving(false);
      this.emit();
    } else if (this.screen === 'paused') {
      this.screen = 'playing';
      if (this.phase === 'moving') {
        this.hooks?.onSetMoving(true);
      }
      this.emit();
    }
  }

  public returnToMenu(): void {
    this.screen = 'menu';
    this.phase = 'idle';
    this.inspecting = false;
    this.mirrorGlance = false;
    this.subtitleText = null;
    this.horror.reset();
    this.hooks?.onSetMoving(false);
    this.hooks?.onDoorsChange(false);
    this.hooks?.onClearPassengers();
    this.hooks?.onHorrorEvent(null);
    this.hooks?.onFloorChanged(1, '1', 'IDLE', false);
    this.emit();
  }

  public setInspecting(active: boolean): void {
    if (this.inspecting === active) return;
    this.inspecting = active;
    this.emit();
  }

  public setMirrorGlance(active: boolean): void {
    if (this.mirrorGlance === active) return;
    this.mirrorGlance = active;
    this.emit();
  }

  public toggleMirrorGlance(): void {
    this.setMirrorGlance(!this.mirrorGlance);
  }

  public notifyExpressionShifted(): void {
    this.hooks?.onSound('anomalyReveal');
    this.setSubtitle('Something in their expression just changed.', 2600);
  }

  public submitDecision(decision: 'allow' | 'deny'): void {
    if (this.screen !== 'playing' || this.phase !== 'inspecting') return;

    this.hooks?.onSound('click');
    this.inspecting = false;
    this.mirrorGlance = false;

    const abnormalPassengers = this.passengers.filter((p) => p.isAbnormal);
    const hadAnomaly = abnormalPassengers.length > 0;
    const anomalyTypes = Array.from(
      new Set(abnormalPassengers.map((p) => p.anomalyType).filter(Boolean) as AnomalyType[])
    );

    const wasCorrect = (decision === 'allow' && !hadAnomaly) || (decision === 'deny' && hadAnomaly);

    let scoreDelta = 0;
    let dangerDelta = 0;
    let lifeLost = false;
    let headline = '';
    let detail = '';

    if (wasCorrect) {
      this.streak += 1;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      this.correctDecisions += 1;

      const speedBonus = this.stopObserveElapsed < 9 ? 40 : 15;
      scoreDelta = 150 + this.streak * 25 + speedBonus + (hadAnomaly ? 60 : 0);
      this.score += scoreDelta;
      this.dayScoreGained += scoreDelta;
      dangerDelta = -8;
      this.danger = Math.max(0, this.danger + dangerDelta);

      if (decision === 'allow') {
        headline = 'Guest Cleared';
        detail = 'All passengers appeared human and stepped inside safely.';
        this.hooks?.onSound('correct');
        this.hooks?.onPassengerReaction('enter');
      } else {
        this.anomaliesCaught += 1;
        this.dayAnomaliesCaught += 1;
        const firstType = anomalyTypes[0];
        const def = firstType ? ANOMALY_DEFINITIONS[firstType] : null;
        headline = 'Entity Rejected';
        detail = def
          ? `Identified anomaly: ${def.title}.`
          : 'You refused entry to an abnormal entity.';
        this.recordDiscoveredAnomalies(anomalyTypes);
        this.hooks?.onSound('anomalyReveal');
        this.hooks?.onPassengerReaction('reject_abnormal');
      }
    } else {
      this.streak = 0;
      this.mistakes += 1;
      this.dayMistakes += 1;
      lifeLost = true;
      this.lives = Math.max(0, this.lives - 1);
      dangerDelta = hadAnomaly ? 28 : 18;
      this.danger = Math.min(100, this.danger + dangerDelta);

      if (decision === 'allow' && hadAnomaly) {
        this.anomaliesMissed += 1;
        const firstType = anomalyTypes[0];
        const def = firstType ? ANOMALY_DEFINITIONS[firstType] : null;
        headline = 'Breach: Entity Boarded';
        detail = def
          ? `Missed anomaly: ${def.title}. ${def.clue}`
          : 'An abnormal passenger entered the elevator.';
        this.recordDiscoveredAnomalies(anomalyTypes);
        this.scareTrigger += 1;
        this.hooks?.onSound('scare');
        this.hooks?.onPassengerReaction('lunge');
        this.horror.triggerSpecific('red_outage', performance.now(), 2100);
        this.hooks?.onHorrorEvent(this.horror.getActiveEvent());
      } else {
        this.falseRejects += 1;
        headline = 'Wrongful Rejection';
        detail = 'That passenger was human. Never turn away normal hotel guests.';
        this.hooks?.onSound('wrongHuman');
        this.hooks?.onPassengerReaction('reject_normal');
      }
    }

    this.lastEvaluation = {
      decision,
      wasCorrect,
      hadAnomaly,
      anomalyTypes,
      passengerNames: this.passengers.map((p) => p.profile.name),
      scoreDelta,
      dangerDelta,
      lifeLost,
      headline,
      detail,
    };

    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
    }

    this.persistProgress();
    this.phase = 'evaluating';
    this.phaseTimer = wasCorrect ? 1.8 : 2.35;
    this.emit();
  }

  private startNextStop(): void {
    const cfg = getDayConfig(this.day);
    const nextFloor = cfg.floors[Math.floor(Math.random() * cfg.floors.length)];
    this.direction = nextFloor > this.floor ? 'UP' : nextFloor < this.floor ? 'DOWN' : 'UP';
    this.floor = nextFloor;
    this.displayFloor = String(this.floor);
    this.lastEvaluation = null;
    this.stopObserveElapsed = 0;
    this.disappearEventDone = false;

    this.hooks?.onFloorChanged(this.floor, this.displayFloor, this.direction, false);
    this.hooks?.onSetMoving(true);

    this.phase = 'moving';
    this.phaseTimer = this.stopIndex === 0 ? 1.45 : 2.0;
    this.emit();
  }

  private spawnStopPassengers(): void {
    const cfg = getDayConfig(this.day);
    const count: 1 | 2 =
      cfg.maxPassengers === 2 && Math.random() < 0.42 + (this.day - 3) * 0.08 ? 2 : 1;

    const availableProfiles = PASSENGER_ROSTER.filter(
      (p) => !this.recentProfileIds.includes(p.id)
    );
    const pool = availableProfiles.length >= count ? availableProfiles : PASSENGER_ROSTER;

    const chosenProfiles = [...pool]
      .sort(() => Math.random() - 0.5)
      .slice(0, count);

    chosenProfiles.forEach((p) => {
      this.recentProfileIds.push(p.id);
      if (this.recentProfileIds.length > 5) this.recentProfileIds.shift();
    });

    const isStopAbnormal = Math.random() < cfg.anomalyChance;
    const abnormalIdx = isStopAbnormal ? Math.floor(Math.random() * count) : -1;

    this.passengers = chosenProfiles.map((profile, idx) => {
      const isAbnormal = idx === abnormalIdx;
      const anomalyType = isAbnormal
        ? pickAnomalyType(cfg.maxDifficulty, this.recentAnomalies)
        : null;
      if (anomalyType) {
        this.recentAnomalies.push(anomalyType);
        if (this.recentAnomalies.length > 4) this.recentAnomalies.shift();
      }

      const slotX = count === 1 ? 0 : idx === 0 ? -0.44 : 0.44;
      const slotZ = count === 1 ? -2.35 : -2.42;

      return {
        instanceId: `${Date.now()}_${idx}_${profile.id}`,
        profile,
        isAbnormal,
        anomalyType,
        secondaryAnomaly: null,
        slotIndex: idx,
        slotX,
        slotZ,
        expressionShifted: false,
        reaction: 'none',
      };
    });

    this.hooks?.onSpawnPassengers(this.passengers);

    // Trigger trailing shadow if any spawned passenger carries double_presence
    if (this.passengers.some((p) => p.anomalyType === 'double_presence')) {
      this.horror.triggerSpecific('corridor_silhouette', performance.now(), 99999);
      this.hooks?.onHorrorEvent(this.horror.getActiveEvent());
    }
  }

  public update(dt: number, nowMs: number): void {
    if (this.screen !== 'playing') return;

    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.subtitleText = null;
        this.emit();
      }
    }

    const expired = this.horror.update(nowMs);
    if (expired) {
      this.displayFloor = String(this.floor);
      this.hooks?.onFloorChanged(this.floor, this.displayFloor, this.direction, false);
      this.hooks?.onHorrorEvent(null);
      this.emit();
    }

    this.phaseTimer -= dt;

    if (this.phase === 'moving') {
      if (this.phaseTimer <= 0) {
        this.direction = 'IDLE';
        this.hooks?.onSetMoving(false);
        this.hooks?.onSound('bell');
        this.hooks?.onFloorChanged(this.floor, String(this.floor), 'IDLE', false);
        this.spawnStopPassengers();
        this.phase = 'arriving';
        this.phaseTimer = 0.55;
        this.emit();
      }
      return;
    }

    if (this.phase === 'arriving') {
      if (this.phaseTimer <= 0) {
        this.hooks?.onSound('footsteps');
        this.hooks?.onSound('doorOpen');
        this.hooks?.onDoorsChange(true);
        this.phase = 'doors_opening';
        this.phaseTimer = 1.05;
        this.emit();
      }
      return;
    }

    if (this.phase === 'doors_opening') {
      if (this.phaseTimer <= 0) {
        this.phase = 'inspecting';
        this.stopObserveElapsed = 0;
        this.emit();
      }
      return;
    }

    if (this.phase === 'inspecting') {
      this.stopObserveElapsed += dt;
      const cfg = getDayConfig(this.day);
      const hasAbnormal = this.passengers.some((p) => p.isAbnormal);
      const evt = this.horror.maybeTrigger(
        dt,
        nowMs,
        this.day,
        cfg.eventChance,
        hasAbnormal,
        this.danger / 100
      );
      if (evt) {
        this.handleTriggeredEvent(evt);
      }
      return;
    }

    if (this.phase === 'evaluating') {
      if (this.phaseTimer <= 0) {
        // Occasional supernatural vanish just before doors shut on abnormal days
        if (
          !this.disappearEventDone &&
          this.day >= 3 &&
          this.lastEvaluation?.decision === 'deny' &&
          this.lastEvaluation.hadAnomaly &&
          Math.random() < 0.45
        ) {
          this.disappearEventDone = true;
          this.hooks?.onPassengerReaction('vanish');
          this.hooks?.onSound('flicker');
        }
        this.hooks?.onSound('doorClose');
        this.hooks?.onDoorsChange(false);
        this.phase = 'doors_closing';
        this.phaseTimer = 1.15;
        this.emit();
      }
      return;
    }

    if (this.phase === 'doors_closing') {
      if (this.phaseTimer <= 0) {
        this.hooks?.onClearPassengers();
        this.horror.reset();
        this.hooks?.onHorrorEvent(null);

        if (this.lives <= 0) {
          this.finishGame(false);
          return;
        }

        const cfg = getDayConfig(this.day);
        this.stopIndex += 1;
        if (this.stopIndex >= cfg.stopsCount) {
          if (this.day >= 7) {
            this.finishGame(true);
          } else {
            this.screen = 'day_complete';
            this.save.currentDay = this.day + 1;
            this.save.hasActiveRun = true;
            this.persistProgress();
            this.emit();
          }
        } else {
          this.startNextStop();
        }
      }
    }
  }

  private handleTriggeredEvent(evt: ActiveHorrorEvent): void {
    this.hooks?.onHorrorEvent(evt);
    if (evt.type === 'flicker') {
      this.hooks?.onSound('flicker');
    } else if (evt.type === 'red_outage') {
      this.hooks?.onSound('anomalyReveal');
    } else if (evt.type === 'impossible_floor' && evt.displayText) {
      this.displayFloor = evt.displayText;
      this.hooks?.onFloorChanged(this.floor, evt.displayText, 'IDLE', true);
      this.hooks?.onSound('flicker');
    } else if (evt.type === 'whisper' && evt.displayText) {
      this.hooks?.onSound('whisper');
      this.setSubtitle(evt.displayText, 2400);
    } else if (evt.type === 'door_bang') {
      this.hooks?.onSound('doorBang');
    } else if (evt.type === 'expression_shift') {
      this.hooks?.onTriggerExpressionShift();
      this.hooks?.onSound('anomalyReveal');
    } else if (evt.type === 'mirror_glitch') {
      this.hooks?.onTriggerMirrorGlitch();
      this.hooks?.onSound('whisper');
    }
    this.emit();
  }

  private setSubtitle(text: string, durationMs: number): void {
    this.subtitleText = text;
    this.subtitleTimer = durationMs / 1000;
    this.emit();
  }

  private recordDiscoveredAnomalies(types: AnomalyType[]): void {
    const set = new Set(this.save.discoveredAnomalies);
    types.forEach((t) => set.add(t));
    this.save.discoveredAnomalies = Array.from(set);
  }

  private finishGame(victory: boolean): void {
    const ending = resolveEnding(victory, this.mistakes, this.anomaliesMissed);
    this.ending = ending;
    this.screen = victory ? 'victory' : 'gameover';
    this.phase = 'idle';
    this.hooks?.onSetMoving(false);

    if (!this.save.unlockedEndings.includes(ending)) {
      this.save.unlockedEndings = [...this.save.unlockedEndings, ending];
    }
    this.save.hasActiveRun = false;
    this.save.currentDay = 1;
    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
    }
    this.save.bestStreak = Math.max(this.save.bestStreak, this.bestStreak);
    persistSave(this.save);
    this.emit();
  }

  private persistProgress(): void {
    this.save.score = this.score;
    this.save.lives = this.lives;
    this.save.mistakes = this.mistakes;
    this.save.danger = this.danger;
    this.save.streak = this.streak;
    this.save.bestStreak = Math.max(this.save.bestStreak, this.bestStreak);
    this.save.correctDecisions = this.correctDecisions;
    this.save.anomaliesCaught = this.anomaliesCaught;
    this.save.anomaliesMissed = this.anomaliesMissed;
    this.save.falseRejects = this.falseRejects;
    persistSave(this.save);
  }

  public getSnapshot(): GameSnapshot {
    const displayDay =
      this.screen === 'menu' && this.save.hasActiveRun
        ? Math.max(1, Math.min(7, this.save.currentDay))
        : this.day;
    const cfg = getDayConfig(displayDay);
    return {
      screen: this.screen,
      phase: this.phase,
      day: displayDay,
      dayTitle: cfg.title,
      dayBriefing: cfg.briefing,
      dayHint: cfg.hintText,
      stopIndex: Math.min(this.stopIndex + 1, cfg.stopsCount),
      stopsTotal: cfg.stopsCount,
      floor: this.floor,
      displayFloor: this.displayFloor,
      direction: this.direction,
      score: this.score,
      bestScore: Math.max(this.save.bestScore, this.score),
      lives: this.lives,
      maxLives: MAX_LIVES,
      mistakes: this.mistakes,
      danger: this.danger,
      streak: this.streak,
      bestStreak: Math.max(this.save.bestStreak, this.bestStreak),
      correctDecisions: this.correctDecisions,
      anomaliesCaught: this.anomaliesCaught,
      anomaliesMissed: this.anomaliesMissed,
      falseRejects: this.falseRejects,
      passengers: this.passengers,
      lastEvaluation: this.lastEvaluation,
      discoveredAnomalies: this.save.discoveredAnomalies,
      unlockedEndings: this.save.unlockedEndings,
      ending: this.ending,
      canContinue: this.save.hasActiveRun,
      inspecting: this.inspecting,
      mirrorGlance: this.mirrorGlance,
      activeEvent: this.horror.getActiveEvent(),
      ambientMood: cfg.ambientMood,
      scareTrigger: this.scareTrigger,
      subtitleText: this.subtitleText,
      dayMistakes: this.dayMistakes,
      dayScoreGained: this.dayScoreGained,
      dayAnomaliesCaught: this.dayAnomaliesCaught,
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }
}
