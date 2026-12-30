import { DayConfig, EndingId } from '../types/game';

export const DAY_CONFIGS: DayConfig[] = [
  {
    day: 1,
    title: 'Night One: Orientation',
    briefing: 'Standard late-shift service. Watch every passenger’s face, posture, and smile before letting them step inside.',
    stopsCount: 4,
    anomalyChance: 0.5,
    maxDifficulty: 1,
    maxPassengers: 1,
    eventChance: 0.08,
    floors: [1, 2, 3, 4, 5],
    ambientMood: 'warm',
    hintText: 'Inspect eyes, smile, neck angle, and height. Press E to zoom closer.',
  },
  {
    day: 2,
    title: 'Night Two: Reflections',
    briefing: 'Guests reported shapes inside the side mirror. Watch for blinking, missing shadows, and wrong reflections.',
    stopsCount: 5,
    anomalyChance: 0.56,
    maxDifficulty: 2,
    maxPassengers: 1,
    eventChance: 0.25,
    floors: [2, 4, 5, 6, 7],
    ambientMood: 'warm',
    hintText: 'Press M or look right to inspect the brass mirror.',
  },
  {
    day: 3,
    title: 'Night Three: Crowded Floors',
    briefing: 'Two passengers may now wait together. If even one shows an anomaly, deny entry to the entire stop.',
    stopsCount: 5,
    anomalyChance: 0.62,
    maxDifficulty: 2,
    maxPassengers: 2,
    eventChance: 0.35,
    floors: [1, 3, 6, 8, 9],
    ambientMood: 'stale',
    hintText: 'Check both passengers carefully — one mimic taints the group.',
  },
  {
    day: 4,
    title: 'Night Four: Faulty Wiring',
    briefing: 'Lighting relays are failing across the upper shaft. Supernatural disturbances may alter faces or corridor paintings.',
    stopsCount: 6,
    anomalyChance: 0.66,
    maxDifficulty: 3,
    maxPassengers: 2,
    eventChance: 0.5,
    floors: [4, 7, 9, 10, 11],
    ambientMood: 'stale',
    hintText: 'Hold briefly before deciding — some smiles appear late.',
  },
  {
    day: 5,
    title: 'Night Five: Imitations',
    briefing: 'The hotel remembers who checked out. Look for mannequin stillness, absent reflections, and trailing shadows.',
    stopsCount: 6,
    anomalyChance: 0.72,
    maxDifficulty: 3,
    maxPassengers: 2,
    eventChance: 0.62,
    floors: [3, 6, 10, 11, 12],
    ambientMood: 'cold',
    hintText: 'Check the carpet beneath their shoes and the deep hallway behind them.',
  },
  {
    day: 6,
    title: 'Night Six: The Thirteenth Floor',
    briefing: 'The floor indicator no longer obeys the cable shaft. Trust only what you can verify with your own eyes.',
    stopsCount: 7,
    anomalyChance: 0.76,
    maxDifficulty: 3,
    maxPassengers: 2,
    eventChance: 0.74,
    floors: [5, 8, 12, 13, 14],
    ambientMood: 'cold',
    hintText: 'Every anomaly leaves at least one physical tell.',
  },
  {
    day: 7,
    title: 'Night Seven: Last Shift',
    briefing: 'Sunrise arrives after this final shift. Survive every stop to reach the lobby floor — or remain inside forever.',
    stopsCount: 8,
    anomalyChance: 0.8,
    maxDifficulty: 3,
    maxPassengers: 2,
    eventChance: 0.85,
    floors: [1, 4, 8, 12, 13, 15],
    ambientMood: 'emergency',
    hintText: 'Final shift. Take your time and inspect every detail.',
  },
];

export function getDayConfig(day: number): DayConfig {
  const clamped = Math.max(1, Math.min(DAY_CONFIGS.length, day));
  return DAY_CONFIGS[clamped - 1];
}

export interface EndingInfo {
  id: EndingId;
  title: string;
  subtitle: string;
  description: string;
}

export const ENDINGS: Record<EndingId, EndingInfo> = {
  dawn: {
    id: 'dawn',
    title: 'Dawn on the Lobby Floor',
    subtitle: 'True Ending',
    description:
      'The brass doors slide open onto crisp morning light. The registry sits closed on the front desk. Not a single mimic escaped the shaft on your watch.',
  },
  survivor: {
    id: 'survivor',
    title: 'Morning Shift Complete',
    subtitle: 'Survivor Ending',
    description:
      'You survived all seven nights inside the Grand Meridian. A few unanswered footsteps echo behind the lobby doors, but you step outside breathing.',
  },
  corrupted: {
    id: 'corrupted',
    title: 'One of the Guests',
    subtitle: 'Corrupted Ending',
    description:
      'You reached the seventh morning, yet too many wrong passengers rode with you. When you pass the lobby mirror, your own reflection keeps smiling after you look away.',
  },
  trapped: {
    id: 'trapped',
    title: 'Out of Service',
    subtitle: 'Trapped Ending',
    description:
      'The overhead light dies and the emergency bar locks solid red. The elevator stops between floors. Outside, the brass bell rings once more for the next operator.',
  },
};

export function resolveEnding(
  victory: boolean,
  mistakes: number,
  anomaliesMissed: number
): EndingId {
  if (!victory) return 'trapped';
  if (mistakes <= 1 && anomaliesMissed === 0) return 'dawn';
  if (anomaliesMissed >= 3 || mistakes >= 4) return 'corrupted';
  return 'survivor';
}
