export type GameScreen =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'day_complete'
  | 'gameover'
  | 'victory';

export type RoundPhase =
  | 'idle'
  | 'moving'
  | 'arriving'
  | 'doors_opening'
  | 'inspecting'
  | 'evaluating'
  | 'doors_closing';

export type QualityPreset = 'auto' | 'high' | 'medium' | 'low';

export type AnomalyType =
  | 'fixed_smile'
  | 'eye_dart'
  | 'no_blink'
  | 'neck_tilt'
  | 'long_proportions'
  | 'missing_shadow'
  | 'wrong_reflection'
  | 'missing_reflection'
  | 'expression_shift'
  | 'frozen_mannequin'
  | 'wrong_face_detail'
  | 'double_presence';

export type EndingId = 'dawn' | 'survivor' | 'corrupted' | 'trapped';

export interface AnomalyDefinition {
  id: AnomalyType;
  title: string;
  clue: string;
  difficulty: 1 | 2 | 3;
}

export type PropType =
  | 'briefcase'
  | 'suitcase'
  | 'umbrella'
  | 'bouquet'
  | 'clipboard'
  | 'satchel'
  | 'camera'
  | 'none';

export type HairStyle = 'slicked' | 'bob' | 'bun' | 'parted' | 'hat' | 'balding';

export interface PassengerProfile {
  id: string;
  name: string;
  role: string;
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  coatColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  accentColor: string;
  eyeColor: string;
  hasGlasses: boolean;
  heightScale: number;
  shoulderScale: number;
  prop: PropType;
  note: string;
}

export interface SpawnedPassenger {
  instanceId: string;
  profile: PassengerProfile;
  isAbnormal: boolean;
  anomalyType: AnomalyType | null;
  secondaryAnomaly: AnomalyType | null;
  slotIndex: number;
  slotX: number;
  slotZ: number;
  expressionShifted: boolean;
  reaction: 'none' | 'enter' | 'reject_normal' | 'reject_abnormal' | 'lunge' | 'vanish';
}

export interface StopEvaluation {
  decision: 'allow' | 'deny';
  wasCorrect: boolean;
  hadAnomaly: boolean;
  anomalyTypes: AnomalyType[];
  passengerNames: string[];
  scoreDelta: number;
  dangerDelta: number;
  lifeLost: boolean;
  headline: string;
  detail: string;
}

export interface DayConfig {
  day: number;
  title: string;
  briefing: string;
  stopsCount: number;
  anomalyChance: number;
  maxDifficulty: 1 | 2 | 3;
  maxPassengers: 1 | 2;
  eventChance: number;
  floors: number[];
  ambientMood: 'warm' | 'stale' | 'cold' | 'emergency';
  hintText: string;
}

export type HorrorEventType =
  | 'flicker'
  | 'red_outage'
  | 'impossible_floor'
  | 'painting_shift'
  | 'corridor_silhouette'
  | 'passenger_disappear'
  | 'mirror_glitch'
  | 'expression_shift'
  | 'whisper'
  | 'door_bang';

export interface ActiveHorrorEvent {
  type: HorrorEventType;
  displayText?: string;
  startedAt: number;
  duration: number;
}

export interface GameSettings {
  masterVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  muted: boolean;
  lookSensitivity: number;
  invertY: boolean;
  quality: QualityPreset;
  showGuideHints: boolean;
}

export interface SaveData {
  hasActiveRun: boolean;
  currentDay: number;
  score: number;
  bestScore: number;
  lives: number;
  mistakes: number;
  danger: number;
  streak: number;
  bestStreak: number;
  correctDecisions: number;
  anomaliesCaught: number;
  anomaliesMissed: number;
  falseRejects: number;
  discoveredAnomalies: AnomalyType[];
  unlockedEndings: EndingId[];
  settings: GameSettings;
}

export interface GameSnapshot {
  screen: GameScreen;
  phase: RoundPhase;
  day: number;
  dayTitle: string;
  dayBriefing: string;
  dayHint: string;
  stopIndex: number;
  stopsTotal: number;
  floor: number;
  displayFloor: string;
  direction: 'UP' | 'DOWN' | 'IDLE';
  score: number;
  bestScore: number;
  lives: number;
  maxLives: number;
  mistakes: number;
  danger: number;
  streak: number;
  bestStreak: number;
  correctDecisions: number;
  anomaliesCaught: number;
  anomaliesMissed: number;
  falseRejects: number;
  passengers: SpawnedPassenger[];
  lastEvaluation: StopEvaluation | null;
  discoveredAnomalies: AnomalyType[];
  unlockedEndings: EndingId[];
  ending: EndingId | null;
  canContinue: boolean;
  inspecting: boolean;
  mirrorGlance: boolean;
  activeEvent: ActiveHorrorEvent | null;
  ambientMood: 'warm' | 'stale' | 'cold' | 'emergency';
  scareTrigger: number;
  subtitleText: string | null;
  dayMistakes: number;
  dayScoreGained: number;
  dayAnomaliesCaught: number;
}
