import { ActiveHorrorEvent, HorrorEventType } from '../types/game';

const IMPOSSIBLE_FLOORS = ['13', '0', '-4', 'B7', '???', '666', '404', 'ERR', '00'];

const WHISPER_SUBTITLES = [
  'You are not on the lobby floor.',
  'Stop letting them ride.',
  'Look at the mirror behind you.',
  'Room 408 never checked out.',
  'Count how many stepped inside.',
];

/**
 * Controlled supernatural horror event scheduler.
 * Events respond to current day, danger level, and passenger anomaly state
 * rather than firing blindly.
 */
export class HorrorEventSystem {
  private activeEvent: ActiveHorrorEvent | null = null;
  private cooldown = 5.5;
  private lastEvent: HorrorEventType | null = null;

  public reset(): void {
    this.activeEvent = null;
    this.cooldown = 5.0;
    this.lastEvent = null;
  }

  public getActiveEvent(): ActiveHorrorEvent | null {
    return this.activeEvent;
  }

  public triggerSpecific(type: HorrorEventType, nowMs: number, duration = 2400): ActiveHorrorEvent {
    const evt: ActiveHorrorEvent = {
      type,
      startedAt: nowMs,
      duration,
      displayText: this.buildDisplayText(type),
    };
    this.activeEvent = evt;
    this.lastEvent = type;
    this.cooldown = 8.0;
    return evt;
  }

  public maybeTrigger(
    dt: number,
    nowMs: number,
    day: number,
    eventChance: number,
    hasAbnormal: boolean,
    dangerNorm: number
  ): ActiveHorrorEvent | null {
    if (this.activeEvent) {
      if (nowMs - this.activeEvent.startedAt >= this.activeEvent.duration) {
        this.activeEvent = null;
      } else {
        return null;
      }
    }

    if (day < 2 && dangerNorm < 0.35) return null;

    this.cooldown -= dt;
    if (this.cooldown > 0) return null;
    this.cooldown = Math.max(4.5, 11.0 - day * 0.7 - dangerNorm * 2.5);

    const adjustedChance = eventChance * (hasAbnormal ? 1.25 : 0.75) + dangerNorm * 0.22;
    if (Math.random() > adjustedChance) return null;

    const pool: HorrorEventType[] = ['flicker', 'whisper', 'door_bang'];
    if (day >= 3) {
      pool.push('impossible_floor', 'painting_shift', 'corridor_silhouette');
    }
    if (day >= 4 || dangerNorm > 0.45) {
      pool.push('red_outage', 'mirror_glitch');
    }
    if (hasAbnormal && day >= 4) {
      pool.push('expression_shift');
    }

    const filtered = pool.filter((t) => t !== this.lastEvent);
    const chosen = filtered[Math.floor(Math.random() * filtered.length)] ?? 'flicker';
    const duration = chosen === 'impossible_floor' ? 4200 : chosen === 'corridor_silhouette' ? 3600 : 2400;
    return this.triggerSpecific(chosen, nowMs, duration);
  }

  public update(nowMs: number): boolean {
    if (this.activeEvent && nowMs - this.activeEvent.startedAt >= this.activeEvent.duration) {
      this.activeEvent = null;
      return true;
    }
    return false;
  }

  private buildDisplayText(type: HorrorEventType): string | undefined {
    if (type === 'impossible_floor') {
      return IMPOSSIBLE_FLOORS[Math.floor(Math.random() * IMPOSSIBLE_FLOORS.length)];
    }
    if (type === 'whisper') {
      return WHISPER_SUBTITLES[Math.floor(Math.random() * WHISPER_SUBTITLES.length)];
    }
    return undefined;
  }
}
