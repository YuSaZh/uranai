import type {
  ClothLightingId,
  ClothMaterialId,
  ClothMotifId,
  DeckDefinition,
  DeckPoolConfig,
  Locale,
  ReadingCategory,
  SpreadDefinition,
  SuitType,
  TarotCard,
  ThemePreset,
} from "@/types/tarot";
import { TAROT_CARDS_EN } from "@/data/tarot-cards-en";
import { TAROT_CARDS_JA } from "@/data/tarot-cards-ja";
import {
  CATEGORY_TRANSLATIONS,
  CLOTH_LIGHTING_TRANSLATIONS,
  CLOTH_MATERIAL_TRANSLATIONS,
  CLOTH_MOTIF_TRANSLATIONS,
  DECK_POOL_PRESET_TRANSLATIONS,
  DECK_TRANSLATIONS,
  SPREAD_TRANSLATIONS,
  THEME_TRANSLATIONS,
} from "@/data/locales-meta";
import { getPoolCardIds } from "@/lib/deck-pool";

export type { Locale, TarotCardLocaleOverlay } from "./types";

export const SUPPORTED_LOCALES: readonly Locale[] = ["zh", "en", "ja"];

export const LOCALE_META: Record<
  Locale,
  { shortLabel: string; nativeLabel: string; htmlLang: string }
> = {
  zh: { shortLabel: "中", nativeLabel: "简体中文", htmlLang: "zh-CN" },
  en: { shortLabel: "EN", nativeLabel: "English", htmlLang: "en" },
  ja: { shortLabel: "日", nativeLabel: "日本語", htmlLang: "ja" },
};

export function normalizeLocale(input: unknown): Locale | undefined {
  if (typeof input !== "string") return undefined;
  const raw = input.trim().toLowerCase();
  if (!raw) return undefined;
  if (raw === "zh" || raw.startsWith("zh-") || raw.startsWith("zh_")) {
    return "zh";
  }
  if (
    raw === "ja" ||
    raw === "jp" ||
    raw.startsWith("ja-") ||
    raw.startsWith("ja_")
  ) {
    return "ja";
  }
  if (raw === "en" || raw.startsWith("en-") || raw.startsWith("en_")) {
    return "en";
  }
  return undefined;
}

export function getQueryLocale(): Locale | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    return normalizeLocale(params.get("lang"));
  } catch {
    return undefined;
  }
}

export function detectBrowserLocale(): Locale {
  if (typeof window === "undefined") {
    return "zh";
  }

  const queryLang = getQueryLocale();
  if (queryLang) {
    return queryLang;
  }

  const candidates: string[] = [];
  if (typeof navigator !== "undefined") {
    if (Array.isArray(navigator.languages)) {
      for (const lang of navigator.languages) {
        if (typeof lang === "string" && lang.trim()) {
          candidates.push(lang.trim().toLowerCase());
        }
      }
    }
    if (typeof navigator.language === "string" && navigator.language.trim()) {
      candidates.push(navigator.language.trim().toLowerCase());
    }
  }

  for (const lang of candidates) {
    if (lang.startsWith("ja")) return "ja";
    if (lang.startsWith("zh")) return "zh";
    if (lang.startsWith("en")) return "en";
  }

  return candidates.length > 0 ? "en" : "zh";
}

export function tr(
  locale: Locale,
  zh: string,
  en: string,
  ja: string
): string {
  if (locale === "en") return en;
  if (locale === "ja") return ja;
  return zh;
}

export function localizeCard(card: TarotCard, locale: Locale): TarotCard {
  if (locale === "zh") return card;
  const overlay =
    locale === "en" ? TAROT_CARDS_EN[card.id] : TAROT_CARDS_JA[card.id];
  if (!overlay) return card;

  return {
    ...card,
    nameZh: overlay.name,
    element: overlay.element,
    astrology: overlay.astrology,
    keywordsUpright: overlay.keywordsUpright,
    keywordsReversed: overlay.keywordsReversed,
    meaningUpright: overlay.meaningUpright,
    meaningReversed: overlay.meaningReversed,
    loveUpright: overlay.loveUpright,
    loveReversed: overlay.loveReversed,
    careerUpright: overlay.careerUpright,
    careerReversed: overlay.careerReversed,
    wealthUpright: overlay.wealthUpright,
    wealthReversed: overlay.wealthReversed,
    adviceUpright: overlay.adviceUpright,
    adviceReversed: overlay.adviceReversed,
    affirmation: overlay.affirmation,
  };
}

export function getCardDisplayName(card: TarotCard, locale: Locale): string {
  if (locale === "en") {
    return TAROT_CARDS_EN[card.id]?.name ?? card.nameEn;
  }
  if (locale === "ja") {
    return TAROT_CARDS_JA[card.id]?.name ?? card.nameZh;
  }
  return card.nameZh;
}

export function getCardSecondaryName(card: TarotCard, locale: Locale): string {
  if (locale !== "en") {
    return card.nameEn;
  }
  if (card.arcana === "major") {
    return "Major Arcana";
  }
  return `Minor Arcana · ${localizeSuitShort(card.suit, "en")}`;
}

export function localizeSpread(
  spread: SpreadDefinition,
  locale: Locale
): SpreadDefinition {
  if (locale === "zh") return spread;
  const meta = SPREAD_TRANSLATIONS[locale][spread.id];
  if (!meta) return spread;

  return {
    ...spread,
    nameZh: meta.name,
    summary: meta.summary,
    slots: spread.slots.map((slot) => {
      const slotMeta = meta.slots[slot.index];
      if (!slotMeta) return slot;
      return {
        ...slot,
        labelZh: slotMeta.label,
        description: slotMeta.description,
      };
    }),
  };
}

export function localizeCategory(
  category: ReadingCategory,
  locale: Locale
): ReadingCategory {
  if (locale === "zh") return category;
  const meta = CATEGORY_TRANSLATIONS[locale][category.id];
  if (!meta) return category;

  return {
    ...category,
    nameZh: meta.name,
    sampleQuestions: meta.sampleQuestions,
  };
}

export function localizeTheme(
  theme: ThemePreset,
  locale: Locale
): ThemePreset {
  if (locale === "zh") return theme;
  const meta = THEME_TRANSLATIONS[locale][theme.id];
  if (!meta) return theme;

  return {
    ...theme,
    nameZh: meta.name,
    clothNameZh: meta.clothName,
    tagline: meta.tagline,
  };
}

export function localizeDeck(
  deck: DeckDefinition,
  locale: Locale
): DeckDefinition {
  if (locale === "zh") return deck;
  const meta = DECK_TRANSLATIONS[locale][deck.id];
  if (!meta) return deck;

  return {
    ...deck,
    nameZh: meta.name,
    subtitle: meta.subtitle,
    description: meta.description,
    badge: meta.badge,
  };
}

const SUIT_LABELS: Record<SuitType, Record<Locale, string>> = {
  major: { zh: "大阿卡纳", en: "Major Arcana", ja: "大アルカナ" },
  wands: { zh: "权杖", en: "Wands", ja: "ワンド" },
  cups: { zh: "圣杯", en: "Cups", ja: "カップ" },
  swords: { zh: "宝剑", en: "Swords", ja: "ソード" },
  pentacles: { zh: "星币", en: "Pentacles", ja: "ペンタクル" },
};

const SUIT_SHORT_LABELS: Record<SuitType, Record<Locale, string>> = {
  major: { zh: "大阿卡纳", en: "Major", ja: "大アルカナ" },
  wands: { zh: "权杖", en: "Wands", ja: "ワンド" },
  cups: { zh: "圣杯", en: "Cups", ja: "カップ" },
  swords: { zh: "宝剑", en: "Swords", ja: "ソード" },
  pentacles: { zh: "星币", en: "Pentacles", ja: "ペンタクル" },
};

export function localizeSuit(suit: SuitType, locale: Locale): string {
  return SUIT_LABELS[suit]?.[locale] ?? suit;
}

export function localizeSuitShort(suit: SuitType, locale: Locale): string {
  return SUIT_SHORT_LABELS[suit]?.[locale] ?? suit;
}

const DIFFICULTY_LABELS: Record<
  SpreadDefinition["difficulty"],
  Record<Locale, string>
> = {
  入门: { zh: "入门", en: "Beginner", ja: "入門" },
  进阶: { zh: "进阶", en: "Intermediate", ja: "中級" },
  深度: { zh: "深度", en: "Deep Dive", ja: "上級" },
};

export function localizeDifficulty(
  difficulty: SpreadDefinition["difficulty"],
  locale: Locale
): string {
  return DIFFICULTY_LABELS[difficulty]?.[locale] ?? difficulty;
}

export function localizeDeckPoolPreset(
  presetId: string,
  locale: Locale
): { name: string; badge: string; desc: string } {
  const entry =
    DECK_POOL_PRESET_TRANSLATIONS[presetId] ??
    DECK_POOL_PRESET_TRANSLATIONS.custom;
  const localized = entry[locale] ?? entry.zh;
  return {
    name: localized.name,
    badge: localized.badge,
    desc: localized.desc,
  };
}

export function localizeClothMaterial(
  id: ClothMaterialId,
  locale: Locale
): { name: string; desc: string } {
  return (
    CLOTH_MATERIAL_TRANSLATIONS[locale]?.[id] ??
    CLOTH_MATERIAL_TRANSLATIONS.zh[id]
  );
}

export function localizeClothMotif(
  id: ClothMotifId,
  locale: Locale
): { name: string; desc: string } {
  return (
    CLOTH_MOTIF_TRANSLATIONS[locale]?.[id] ?? CLOTH_MOTIF_TRANSLATIONS.zh[id]
  );
}

export function localizeClothLighting(
  id: ClothLightingId,
  locale: Locale
): { name: string; desc: string } {
  return (
    CLOTH_LIGHTING_TRANSLATIONS[locale]?.[id] ??
    CLOTH_LIGHTING_TRANSLATIONS.zh[id]
  );
}

export function formatLocalizedDate(date: Date, locale: Locale): string {
  try {
    if (locale === "en") {
      return new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(date);
    }
    if (locale === "ja") {
      return new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "short",
      }).format(date);
    }
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "long",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatLocalizedDateTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    if (locale === "en") {
      return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    }
    if (locale === "ja") {
      return new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(date);
    }
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return iso;
  }
}

export function getDeckPoolSummary(
  pool: DeckPoolConfig,
  locale: Locale
): { label: string; shortLabel: string } {
  const count = getPoolCardIds(pool).length;
  if (pool.presetId !== "custom") {
    const entry = DECK_POOL_PRESET_TRANSLATIONS[pool.presetId]?.[locale];
    if (entry) {
      const shortLabel =
        locale === "en"
          ? `${entry.shortLabel} · ${count}`
          : locale === "ja"
            ? `${entry.shortLabel} · ${count}枚`
            : `${entry.shortLabel} · ${count}张`;
      return {
        label: entry.name,
        shortLabel,
      };
    }
  }

  if (locale === "en") {
    return {
      label: `Custom Pool (${count} cards)`,
      shortLabel: `Custom · ${count}`,
    };
  }
  if (locale === "ja") {
    return {
      label: `カスタムデッキ（${count}枚）`,
      shortLabel: `カスタム · ${count}枚`,
    };
  }
  return {
    label: `自定义牌池（${count} 张）`,
    shortLabel: `自定义 · ${count}张`,
  };
}
