export type Locale = "zh" | "en" | "ja";
export type ArcanaType = "major" | "minor";
export type SuitType = "major" | "wands" | "cups" | "swords" | "pentacles";
export type BuiltInDeckId = "rider-waite" | "mucha-hamster";
export type CustomDeckId = `custom-deck-${string}`;
export type DeckId = BuiltInDeckId | CustomDeckId;

export type BuiltInThemeId =
  | "celestial-velvet"
  | "emerald-salon"
  | "astral-nebula"
  | "parchment-linen"
  | "lunar-ink";
export type CustomThemeId = `custom-cloth-${string}`;
export type ThemeId = BuiltInThemeId | CustomThemeId;
export type ReadingCategoryId =
  | "love"
  | "career"
  | "wealth"
  | "study"
  | "decision"
  | "general";
export type SpreadId =
  | "single"
  | "time-flow"
  | "action-insight"
  | "cross-five"
  | "love-mirror"
  | "celtic-cross";

export interface TarotCard {
  id: string;
  index: number;
  slug: string;
  arcana: ArcanaType;
  suit: SuitType;
  number: number;
  romanNumeral?: string;
  nameZh: string;
  nameEn: string;
  element: string;
  astrology: string;
  keywordsUpright: string[];
  keywordsReversed: string[];
  meaningUpright: string;
  meaningReversed: string;
  loveUpright: string;
  loveReversed: string;
  careerUpright: string;
  careerReversed: string;
  wealthUpright: string;
  wealthReversed: string;
  adviceUpright: string;
  adviceReversed: string;
  affirmation: string;
}

export interface SpreadSlot {
  index: number;
  labelZh: string;
  labelEn: string;
  description: string;
  x: number;
  y: number;
  rotation?: number;
}

export interface SpreadDefinition {
  id: SpreadId;
  nameZh: string;
  nameEn: string;
  cardCount: number;
  difficulty: "入门" | "进阶" | "深度";
  summary: string;
  recommendedFor: ReadingCategoryId[];
  slots: SpreadSlot[];
}

export interface ReadingCategory {
  id: ReadingCategoryId;
  nameZh: string;
  nameEn: string;
  icon: string;
  sampleQuestions: string[];
}

export interface ThemePreset {
  id: ThemeId;
  nameZh: string;
  nameEn: string;
  clothNameZh: string;
  tagline: string;
  isLight: boolean;
  swatches: [string, string, string, string];
  cssVars: Record<string, string>;
  particleColor: string;
  particleSecondary: string;
  particleStyle: "stardust" | "firefly" | "aurora" | "linen-motes" | "ink-mist";
  cardEdgeColor: string;
  foilGradient: string;
  isCustom?: boolean;
  customBackgroundImage?: string;
  customOverlayOpacity?: number;
}

export interface DeckDefinition {
  id: DeckId;
  nameZh: string;
  nameEn: string;
  nameJa?: string;
  subtitle: string;
  description: string;
  totalCards: number;
  basePath: string;
  backImage?: string;
  availableSlugs?: string[];
  badge: string;
  frameStyle: "classic-gold" | "art-nouveau";
  aspectClass: string;
  isCustom?: boolean;
  fallbackDeckId?: BuiltInDeckId;
  aspectRatio?: number;
  createdAt?: string;
}

export interface DrawnCard {
  cardId: string;
  slotIndex: number;
  reversed: boolean;
  revealed: boolean;
}

export interface ReadingRecord {
  id: string;
  mode: "daily" | "spread";
  dateKey?: string;
  category: ReadingCategoryId;
  question: string;
  spreadId: SpreadId;
  deckId: DeckId;
  themeId: ThemeId;
  cards: DrawnCard[];
  aiInterpretation?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AiConfig {
  mode: "server" | "custom";
  baseUrl: string;
  apiKey: string;
  model: string;
}

export type ClothMaterialId =
  | "velvet"
  | "linen"
  | "silk"
  | "suede"
  | "constellation";

export type ClothMotifId =
  | "astrolabe"
  | "lunar-phases"
  | "mucha-botanical"
  | "celtic-knot"
  | "minimal";

export type ClothLightingId =
  | "candlelight"
  | "moonlight"
  | "spotlight"
  | "ambient";

export interface ClothDetailSettings {
  material: ClothMaterialId;
  textureIntensity: number;
  foldDepth: number;
  motif: ClothMotifId;
  motifOpacity: number;
  lighting: ClothLightingId;
  vignetteStrength: number;
  goldTrim: boolean;
  interactiveSheen: boolean;
  particleDensity: number;
}

export type DeckPoolPresetId =
  | "full-78"
  | "major-22"
  | "minor-56"
  | "pips-40"
  | "major-court-38"
  | "court-16"
  | "custom";

export type MinorSuitKey = "wands" | "cups" | "swords" | "pentacles";

export interface DeckPoolConfig {
  presetId: DeckPoolPresetId;
  includeMajor: boolean;
  includeMinorPips: boolean;
  includeCourt: boolean;
  suits: Record<MinorSuitKey, boolean>;
  excludedCardIds: string[];
}

export interface UserPreferences {
  locale?: Locale;
  themeId: ThemeId;
  deckId: DeckId;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  gyroEnabled: boolean;
  allowReversed: boolean;
  clothDetail: ClothDetailSettings;
  deckPool: DeckPoolConfig;
}
