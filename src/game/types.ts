export type Lane = -1 | 0 | 1;

export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type TimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';

export type PowerUpType = 'magnet' | 'jetpack' | 'sneakers' | 'multiplier' | 'shield';

export type BoosterType = 'shield_start' | 'speed_headstart' | 'vote_frenzy';

export type LanguageCode = 'en' | 'hi' | 'ta' | 'mr';

export type ObstacleType =
  | 'barrier_low'
  | 'barrier_high'
  | 'crate_stack'
  | 'roadblock'
  | 'train_static'
  | 'train_moving'
  | 'train_ramp'
  | 'tunnel_pillar'
  | 'moving_cart';

export type AccessoryType =
  | 'bald_kundal'
  | 'glasses_beard'
  | 'short_beard'
  | 'golden_swoosh';

export interface CharacterSkin {
  id: string;
  name: string;
  cost: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinTone: string;
  hairColor: string;
  shoeColor: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  bio: string;
  cost: number;
  accessory: AccessoryType;
  backpackStyle: 'yogi_robe' | 'kurta_vest' | 'casual_tee' | 'power_suit';
  skins: CharacterSkin[];
}

export interface PowerUpConfig {
  type: PowerUpType;
  name: string;
  description: string;
  color: string;
  baseDuration: number;
  perLevelBonus: number;
  maxLevel: number;
  upgradeCosts: number[];
}

export interface BoosterConfig {
  type: BoosterType;
  name: string;
  description: string;
  cost: number;
  color: string;
}

export type MissionMetric =
  | 'distance'
  | 'votes'
  | 'runs'
  | 'jumps'
  | 'slides'
  | 'powerups'
  | 'score'
  | 'trains_dodged';

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  rewardVotes: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric: 'totalDistance' | 'totalVotes' | 'highScore' | 'runsCompleted' | 'charactersUnlocked';
  target: number;
  rewardVotes: number;
}

export interface DailyRewardDay {
  day: number;
  label: string;
  votes: number;
  mysteryBox?: boolean;
}

export interface VotePackDef {
  id: string;
  title: string;
  subtitle: string;
  votes: number;
  badge?: string;
  cooldownSec: number;
}

export type QualityMode = 'balanced' | 'high' | 'gta6';

export interface SettingsData {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  vibrationEnabled: boolean;
  volume: number; // 0..1
  timeOfDay: TimeOfDayMode;
  quality: QualityMode;
  language: LanguageCode;
}

export interface SaveData {
  votes: number;
  highScore: number;
  bestDistance: number;
  totalDistance: number;
  totalVotes: number;
  runsCompleted: number;
  selectedCharacterId: string;
  selectedSkinByChar: Record<string, string>;
  unlockedCharacters: string[];
  unlockedSkins: string[]; // `${charId}:${skinId}`
  powerUpLevels: Record<PowerUpType, number>;
  boosterInventory: Record<BoosterType, number>;
  missionProgress: Record<string, number>;
  completedMissions: string[];
  claimedMissions: string[];
  claimedAchievements: string[];
  lastDailyClaimDate: string | null; // YYYY-MM-DD
  dailyStreak: number; // 0..7
  lastFreeVoteClaimAt: number; // epoch ms
  mysteryBoxesOpened: number;
  settings: SettingsData;
}

export interface RunStats {
  score: number;
  distance: number;
  votesCollected: number;
  jumps: number;
  slides: number;
  powerUpsCollected: number;
  trainsDodged: number;
  multiplier: number;
  revivedUsed: boolean;
}

export interface ActivePowerUpsState {
  magnet: number;
  jetpack: number;
  sneakers: number;
  multiplier: number;
  shield: number;
}

export interface HUDState {
  score: number;
  highScore: number;
  distance: number;
  votes: number;
  multiplier: number;
  speed: number;
  activePowerUps: ActivePowerUpsState;
  powerUpMaxDurations: Record<PowerUpType, number>;
  activeMission: MissionDef | null;
  activeMissionProgress: number;
  timeOfDayLabel: string;
}

export interface RunnerPhysicsState {
  lane: Lane;
  x: number;
  y: number;
  vy: number;
  isGrounded: boolean;
  slideTimer: number;
  jumpBufferTimer: number;
  coyoteTimer: number;
  invulnerableTimer: number;
  onTrainRoof: boolean;
  roofHeight: number;
}

export interface ObstacleBox {
  id: number;
  type: ObstacleType;
  lane: Lane;
  z: number;
  width: number;
  height: number;
  depth: number;
  baseY: number;
  speedOffset: number;
  swayPhase?: number;
  swayAmplitude?: number;
  jumpable: boolean;
  slideUnder: boolean;
  rideTop: boolean;
  hasRamp?: boolean;
  passed?: boolean;
}

export interface VoteItem {
  id: number;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface PowerUpItem {
  id: number;
  type: PowerUpType;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface TrackSegmentBlueprint {
  obstacles: Omit<ObstacleBox, 'id'>[];
  votes: Omit<VoteItem, 'id'>[];
  powerUps: Omit<PowerUpItem, 'id'>[];
  hasTunnel: boolean;
  hasStation: boolean;
  hasBridge: boolean;
}
