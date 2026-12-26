export type Language = 'ar' | 'en';

export type PageRoute =
  | 'home'
  | 'spin'
  | 'wheels'
  | 'create'
  | 'images'
  | 'challenge'
  | 'customize'
  | 'history'
  | 'settings';

export type ThemeId =
  | 'luxury-gold'
  | 'neon'
  | 'rainbow'
  | 'galaxy'
  | 'cyberpunk'
  | 'ocean'
  | 'fire'
  | 'dark-red'
  | 'minimal'
  | 'dark-premium'
  | 'colorful-3d';

export type ImageArrangeMode = 'preserve' | 'smart' | 'shuffle';

export type PointerStyle = 'classic-gold' | 'diamond' | 'needle' | 'crown';

export type HubStyle = 'metallic-3d' | 'obsidian-gold' | 'glass-ring' | 'bright-classic';

export type BackgroundStyle = 'particles' | 'aurora' | 'mesh' | 'grid' | 'minimal';

export type DelimiterMode = 'auto' | 'newline' | 'comma' | 'semicolon' | 'pipe' | 'tab';

export interface WheelSlice {
  id: string;
  label: string;
  description?: string;
  weight: number;
  color?: string;
  image?: string;
  imageScale?: number;
  imageOffsetX?: number;
  imageOffsetY?: number;
  showLabelWithImage?: boolean;
  eliminated?: boolean;
}

export interface WheelSettings {
  themeId: ThemeId;
  pointerStyle: PointerStyle;
  hubStyle: HubStyle;
  backgroundStyle: BackgroundStyle;
  centerLabel: string;
  centerImage?: string;
  fontSizeScale: number; // 0.7 to 1.4
  wheelSizeScale: number; // 0.75 to 1.15
  spinDurationSec: number; // 2 to 10
  spinRevolutions: number; // 3 to 14
  glowIntensity: number; // 0 to 1
  soundEnabled: boolean;
  soundVolume: number; // 0 to 1
  vibrationEnabled: boolean;
  confettiEnabled: boolean;
  countdownSeconds: 0 | 3 | 5;
  weightedMode: boolean;
  imageOnlyMode: boolean;
  showPegs: boolean;
  showBevel: boolean;
  autoEliminate: boolean;
  autoAdvanceChallenge: boolean;
  targetWinnersCount: number;
}

export interface WinnerRecord {
  id: string;
  wheelId: string;
  wheelName: string;
  sliceId: string;
  label: string;
  image?: string;
  color: string;
  roundNumber: number;
  timestamp: number;
  eliminated: boolean;
  isChallengeWinner?: boolean;
}

export interface WheelData {
  id: string;
  name: string;
  description?: string;
  slices: WheelSlice[];
  settings: WheelSettings;
  history: WinnerRecord[];
  roundCounter: number;
  favorite?: boolean;
  isSaved?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  language: Language;
  globalSoundEnabled: boolean;
  globalVolume: number;
  reducedMotion: boolean;
  autoSave: boolean;
}

export interface ThemePalette {
  id: ThemeId;
  nameAr: string;
  nameEn: string;
  accent: string;
  accentSecondary: string;
  bgBase: string;
  bgGlowA: string;
  bgGlowB: string;
  bezelOuter: string;
  bezelInner: string;
  pegColor: string;
  pegGlow: string;
  pointerColor: string;
  sliceColors: string[];
  sliceTextColor: string;
  hubBg: string;
  hubBorder: string;
  hubText: string;
}

export interface ParseResult {
  items: string[];
  duplicates: { value: string; count: number }[];
  detectedDelimiter: DelimiterMode;
  rawCount: number;
  cleanedCount: number;
}
