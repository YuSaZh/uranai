"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Filter,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type {
  DeckPoolConfig,
  Locale,
  MinorSuitKey,
  SuitType,
} from "@/types/tarot";
import { useUranai } from "@/context/UranaiProvider";
import { TAROT_CARDS } from "@/data/tarot-cards";
import {
  DECK_POOL_PRESETS,
  DEFAULT_DECK_POOL,
  MINOR_SUIT_KEYS,
  THEMATIC_POOL_TEMPLATES,
  type ThematicPoolTemplate,
  getPoolCards,
  isCardIncludedByGroups,
  normalizeDeckPool,
} from "@/lib/deck-pool";
import {
  getCardDisplayName,
  localizeCard,
  localizeDeckPoolPreset,
  localizeSuitShort,
  tr,
} from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";

export interface DeckPoolModalProps {
  open: boolean;
  value: DeckPoolConfig;
  minRequiredCards?: number;
  spreadLabel?: string;
  soundEnabled: boolean;
  onApply: (next: DeckPoolConfig) => void;
  onClose: () => void;
}

type CardFilterTab = "all" | SuitType;

function getLocalizedThematicTemplate(
  tpl: ThematicPoolTemplate,
  locale: Locale
): { name: string; desc: string } {
  switch (tpl.id) {
    case "love-cups-36":
      return {
        name: tr(
          locale,
          "情感专测（大牌+圣杯）",
          "Love Focus (Major + Cups)",
          "恋愛特化（大アルカナ＋カップ）"
        ),
        desc: tr(
          locale,
          "22 大阿卡纳 + 14 圣杯牌，聚焦感情共振与情绪流动",
          "22 Major Arcana + 14 Cups focused on love, bonds & emotional flow",
          "大アルカナ22枚＋カップ14枚。愛情や心の響き合いに焦点"
        ),
      };
    case "career-wealth-50":
      return {
        name: tr(
          locale,
          "事业财富（大牌+权杖+星币）",
          "Career & Wealth (Major + Wands/Pentacles)",
          "仕事・金運（大アルカナ＋ワンド・ペンタクル）"
        ),
        desc: tr(
          locale,
          "22 大阿卡纳 + 权杖与星币 28 张，聚焦行动力与现实收获",
          "22 Major Arcana + 28 Wands & Pentacles for drive & material results",
          "大アルカナ22枚＋ワンド＆ペンタクル28枚。行動力と実りに焦点"
        ),
      };
    case "clarity-swords-36":
      return {
        name: tr(
          locale,
          "思辨抉择（大牌+宝剑）",
          "Clarity & Choices (Major + Swords)",
          "決断・思考（大アルカナ＋ソード）"
        ),
        desc: tr(
          locale,
          "22 大阿卡纳 + 14 宝剑牌，专注清晰判断与局势破冰",
          "22 Major Arcana + 14 Swords for clear judgment & breakthroughs",
          "大アルカナ22枚＋ソード14枚。明晰な判断と突破口に焦点"
        ),
      };
    default:
      return { name: tpl.nameZh, desc: tpl.desc };
  }
}

function getMinorSuitSubLabel(suitKey: MinorSuitKey, locale: Locale): string {
  switch (suitKey) {
    case "wands":
      return tr(locale, "火 · Wands", "Fire · Action", "火 · 行動と情熱");
    case "cups":
      return tr(locale, "水 · Cups", "Water · Emotion", "水 · 感情と直感");
    case "swords":
      return tr(locale, "风 · Swords", "Air · Mind", "風 · 思考と決断");
    case "pentacles":
      return tr(locale, "土 · Pentacles", "Earth · Matter", "地 · 物質と仕事");
  }
}

export function DeckPoolModal({
  open,
  value,
  minRequiredCards = 1,
  spreadLabel,
  soundEnabled,
  onApply,
  onClose,
}: DeckPoolModalProps) {
  const { locale } = useUranai();
  const [mounted, setMounted] = useState(false);
  const [draft, setDraft] = useState<DeckPoolConfig>(value);
  const [showCardPicker, setShowCardPicker] = useState(false);
  const [filterTab, setFilterTab] = useState<CardFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filterTabs = useMemo<Array<{ id: CardFilterTab; label: string }>>(
    () => [
      { id: "all", label: tr(locale, "全部", "All", "すべて") },
      { id: "major", label: localizeSuitShort("major", locale) },
      { id: "wands", label: localizeSuitShort("wands", locale) },
      { id: "cups", label: localizeSuitShort("cups", locale) },
      { id: "swords", label: localizeSuitShort("swords", locale) },
      { id: "pentacles", label: localizeSuitShort("pentacles", locale) },
    ],
    [locale]
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setDraft(value);
      setSearchQuery("");
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const activeCards = useMemo(() => getPoolCards(draft, TAROT_CARDS), [draft]);
  const activeCount = activeCards.length;
  const excludedSet = useMemo(
    () => new Set(draft.excludedCardIds),
    [draft.excludedCardIds]
  );

  // Cards enabled by current group toggles (eligible for individual exclude/include)
  const groupEligibleCards = useMemo(
    () => TAROT_CARDS.filter((card) => isCardIncludedByGroups(card, draft)),
    [draft]
  );

  const activeExcludedInGroupCount = useMemo(
    () => groupEligibleCards.filter((c) => excludedSet.has(c.id)).length,
    [excludedSet, groupEligibleCards]
  );

  const localizedGroupEligibleCards = useMemo(
    () =>
      groupEligibleCards.map((raw) => ({
        raw,
        localized: localizeCard(raw, locale),
        displayName: getCardDisplayName(raw, locale),
      })),
    [groupEligibleCards, locale]
  );

  const filteredPickerCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return localizedGroupEligibleCards.filter(({ raw, localized, displayName }) => {
      if (filterTab !== "all" && raw.suit !== filterTab) return false;
      if (!q) return true;
      return (
        raw.nameZh.toLowerCase().includes(q) ||
        raw.nameEn.toLowerCase().includes(q) ||
        localized.nameZh.toLowerCase().includes(q) ||
        displayName.toLowerCase().includes(q) ||
        (raw.romanNumeral?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [filterTab, localizedGroupEligibleCards, searchQuery]);

  const anyMinorRankOn = draft.includeMinorPips || draft.includeCourt;
  const anySuitOn = MINOR_SUIT_KEYS.some((k) => draft.suits[k]);
  const belowMinSpread = activeCount > 0 && activeCount < minRequiredCards;

  const updateDraft = (
    updater: (prev: DeckPoolConfig) => Omit<DeckPoolConfig, "presetId">
  ) => {
    setDraft((prev) => normalizeDeckPool(updater(prev)));
  };

  const handleToggleMajor = () => {
    soundEngine.playHoverTick(soundEnabled);
    updateDraft((prev) => ({
      ...prev,
      includeMajor: !prev.includeMajor,
    }));
  };

  const handleToggleMinorRank = (rank: "pips" | "court") => {
    soundEngine.playHoverTick(soundEnabled);
    updateDraft((prev) => {
      const nextPips =
        rank === "pips" ? !prev.includeMinorPips : prev.includeMinorPips;
      const nextCourt =
        rank === "court" ? !prev.includeCourt : prev.includeCourt;
      const hasAnySuit = MINOR_SUIT_KEYS.some((k) => prev.suits[k]);
      const nextSuits =
        (nextPips || nextCourt) && !hasAnySuit
          ? { wands: true, cups: true, swords: true, pentacles: true }
          : prev.suits;
      return {
        ...prev,
        includeMinorPips: nextPips,
        includeCourt: nextCourt,
        suits: nextSuits,
      };
    });
  };

  const handleToggleSuit = (suit: MinorSuitKey) => {
    soundEngine.playHoverTick(soundEnabled);
    updateDraft((prev) => {
      const nextSuitVal = !prev.suits[suit];
      const nextSuits = { ...prev.suits, [suit]: nextSuitVal };
      const needRankAutoEnable =
        nextSuitVal && !prev.includeMinorPips && !prev.includeCourt;
      return {
        ...prev,
        includeMinorPips: needRankAutoEnable ? true : prev.includeMinorPips,
        includeCourt: needRankAutoEnable ? true : prev.includeCourt,
        suits: nextSuits,
      };
    });
  };

  const handleToggleCardExclusion = (cardId: string) => {
    soundEngine.playHoverTick(soundEnabled);
    updateDraft((prev) => {
      const exists = prev.excludedCardIds.includes(cardId);
      return {
        ...prev,
        excludedCardIds: exists
          ? prev.excludedCardIds.filter((id) => id !== cardId)
          : [...prev.excludedCardIds, cardId],
      };
    });
  };

  const handleApply = () => {
    if (activeCount < 1) return;
    soundEngine.playChime(soundEnabled);
    onApply(draft);
    onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[115] flex items-end justify-center sm:items-center sm:p-5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/62 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={tr(
              locale,
              "洗牌牌池与占卜规则设置",
              "Deck Pool & Divination Rules",
              "使用デッキ範囲と占いルール"
            )}
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="uranai-glass-strong relative z-10 flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_24px_68px_rgba(0,0,0,0.68)] sm:rounded-3xl sm:p-6"
          >
            {/* Mobile grab bar */}
            <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-[var(--border-accent)] opacity-60 sm:hidden" />

            {/* Modal Header */}
            <div className="mb-3.5 flex shrink-0 items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Filter className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                      {tr(
                        locale,
                        "洗牌牌池与占卜规则",
                        "Deck Pool & Divination Rules",
                        "デッキ範囲と占いルール"
                      )}
                    </h2>
                    <span
                      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        activeCount === 0 || belowMinSpread
                          ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                          : "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      }`}
                    >
                      {tr(
                        locale,
                        `已纳入 ${activeCount} / 78 张`,
                        `${activeCount} / 78 Cards`,
                        `${activeCount} / 78枚 使用中`
                      )}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {tr(
                      locale,
                      "按不同占卜流派自由设定参与洗牌、揉搓与摊牌的牌组范围",
                      "Customize which arcana, suits, or individual cards enter your shuffle & draw",
                      "占術や好みに合わせて、シャッフルに使うアルカナ・スート・個別カードを自由に設定"
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={tr(
                  locale,
                  "关闭牌池规则弹窗",
                  "Close deck pool settings",
                  "デッキ範囲設定を閉じる"
                )}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div
              className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5"
              style={{ touchAction: "pan-y" }}
            >
              {/* Section 1: 6 Traditional Divination Rule Presets */}
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)]">
                    {tr(
                      locale,
                      "经典占卜流派规则",
                      "Traditional Reading Presets",
                      "定番のデッキプリセット"
                    )}
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {tr(
                      locale,
                      "一键切换常用牌数",
                      "One-tap deck configurations",
                      "よく使う構成をワンタップ切替"
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {DECK_POOL_PRESETS.map((preset) => {
                    const active = draft.presetId === preset.id;
                    const locPreset = localizeDeckPoolPreset(preset.id, locale);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playHoverTick(soundEnabled);
                          setDraft(preset.config);
                        }}
                        className={`flex flex-col rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_20px_var(--cloth-glow)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-accent)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {locPreset.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-black/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-strong)]">
                              {tr(
                                locale,
                                `${preset.cardCount} 张`,
                                `${preset.cardCount} cards`,
                                `${preset.cardCount}枚`
                              )}
                            </span>
                            {active ? (
                              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)]">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <span className="mt-1 text-[10px] font-medium text-[var(--accent)]">
                          {locPreset.badge}
                        </span>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                          {locPreset.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Section 1.5: Quick Thematic Combinations */}
              <section className="space-y-1.5">
                <span className="block text-xs font-semibold tracking-wide text-[var(--text-primary)]">
                  {tr(
                    locale,
                    "专题快速组合",
                    "Thematic Quick Combos",
                    "テーマ別クイック構成"
                  )}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {THEMATIC_POOL_TEMPLATES.map((tpl) => {
                    const locTpl = getLocalizedThematicTemplate(tpl, locale);
                    const isMatch =
                      draft.includeMajor === tpl.config.includeMajor &&
                      draft.includeMinorPips === tpl.config.includeMinorPips &&
                      draft.includeCourt === tpl.config.includeCourt &&
                      draft.excludedCardIds.length === 0 &&
                      MINOR_SUIT_KEYS.every(
                        (k) => draft.suits[k] === tpl.config.suits[k]
                      );
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        title={locTpl.desc}
                        onClick={() => {
                          soundEngine.playHoverTick(soundEnabled);
                          setDraft(tpl.config);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition active:scale-95 ${
                          isMatch
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-secondary)] hover:border-[var(--border-accent)]"
                        }`}
                      >
                        <Sparkles className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                        <span>{locTpl.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Section 2: Granular Group Toggles */}
              <section className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)]">
                    {tr(
                      locale,
                      "自定义分组勾选（决定哪些牌加入洗牌）",
                      "Custom Group Selection",
                      "カスタムグループ選択"
                    )}
                  </h3>
                  <span className="text-[10px] text-[var(--text-muted)]">
                    {tr(
                      locale,
                      "可自由搭配大牌、牌阶与花色",
                      "Mix Major Arcana, ranks & suits",
                      "アルカナ・階級・スートを自由に組合せ"
                    )}
                  </span>
                </div>

                {/* Arcana & Rank Row */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={handleToggleMajor}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                      draft.includeMajor
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)]"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">
                        {localizeSuitShort("major", locale)}
                      </div>
                      <div className="text-[10px] opacity-80">
                        {tr(locale, "0–XXI · 22 张", "0–XXI · 22 cards", "0–XXI · 22枚")}
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        draft.includeMajor
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      {draft.includeMajor ? <Check className="h-3 w-3" /> : null}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleMinorRank("pips")}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                      draft.includeMinorPips
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)]"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">
                        {tr(
                          locale,
                          "小牌 · 数字牌",
                          "Minor · Pip Cards",
                          "小アルカナ・数札"
                        )}
                      </div>
                      <div className="text-[10px] opacity-80">
                        {tr(
                          locale,
                          "Ace–10 · 每花色 10 张",
                          "Ace–10 · 10 per suit",
                          "Ace–10 · 各スート10枚"
                        )}
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        draft.includeMinorPips
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      {draft.includeMinorPips ? <Check className="h-3 w-3" /> : null}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleMinorRank("court")}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                      draft.includeCourt
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)]"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">
                        {tr(
                          locale,
                          "小牌 · 宫廷牌",
                          "Minor · Court Cards",
                          "小アルカナ・コート"
                        )}
                      </div>
                      <div className="text-[10px] opacity-80">
                        {tr(
                          locale,
                          "侍从~国王 · 每花色 4 张",
                          "Page–King · 4 per suit",
                          "ペイジ〜キング · 各4枚"
                        )}
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        draft.includeCourt
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      {draft.includeCourt ? <Check className="h-3 w-3" /> : null}
                    </span>
                  </button>
                </div>

                {/* 4 Minor Suits Row */}
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {tr(
                        locale,
                        "小阿卡纳四元素花色",
                        "Minor Arcana Elemental Suits",
                        "小アルカナ 4スート"
                      )}
                    </span>
                    {!anyMinorRankOn && anySuitOn ? (
                      <span className="text-[10px] text-amber-300/90">
                        {tr(
                          locale,
                          "请至少勾选「数字牌」或「宫廷牌」",
                          "Enable at least Pip Cards or Court Cards",
                          "「数札」または「コート」を有効にしてください"
                        )}
                      </span>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {MINOR_SUIT_KEYS.map((suitKey) => {
                      const active = draft.suits[suitKey] && anyMinorRankOn;
                      const suitCount =
                        (draft.includeMinorPips ? 10 : 0) +
                        (draft.includeCourt ? 4 : 0);
                      return (
                        <button
                          key={suitKey}
                          type="button"
                          onClick={() => handleToggleSuit(suitKey)}
                          className={`flex flex-col rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.98] ${
                            active
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-semibold">
                              {localizeSuitShort(suitKey, locale)}
                            </span>
                            <span className="shrink-0 whitespace-nowrap rounded-full bg-black/20 px-1.5 py-0.5 text-[9px]">
                              {active
                                ? tr(locale, `${suitCount}张`, `${suitCount}`, `${suitCount}枚`)
                                : tr(locale, "未选", "Off", "除外")}
                            </span>
                          </div>
                          <span className="mt-0.5 truncate text-[10px] opacity-80">
                            {getMinorSuitSubLabel(suitKey, locale)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Section 3: Collapsible Individual Card Exclusion / Inclusion Picker */}
              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playHoverTick(soundEnabled);
                    setShowCardPicker((v) => !v);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {tr(
                        locale,
                        "按单张牌精细剔除 / 纳入（如先抽出指示牌不参与洗牌）",
                        "Exclude / Include Individual Cards (e.g. Significator)",
                        "個別カードの除外・組み入れ（象徴カードを外す等）"
                      )}
                    </span>
                    {activeExcludedInGroupCount > 0 ? (
                      <span className="whitespace-nowrap rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                        {tr(
                          locale,
                          `已剔除 ${activeExcludedInGroupCount} 张`,
                          `${activeExcludedInGroupCount} excluded`,
                          `${activeExcludedInGroupCount}枚 除外中`
                        )}
                      </span>
                    ) : null}
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                      showCardPicker ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showCardPicker ? (
                  <div className="space-y-2.5 border-t border-[var(--border-subtle)] px-3.5 pt-3 pb-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative min-w-[160px] flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={tr(
                            locale,
                            "搜索牌名（如 愚人、恋人、权杖三）…",
                            "Search cards (e.g. Fool, Lovers, 3 of Wands)…",
                            "カード名で検索（例：愚者、恋人、ワンドの3）…"
                          )}
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/60 py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                      {activeExcludedInGroupCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playHoverTick(soundEnabled);
                            updateDraft((prev) => ({
                              ...prev,
                              excludedCardIds: [],
                            }));
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent-strong)] transition hover:brightness-110"
                        >
                          <RotateCcw className="h-3 w-3" />
                          {tr(locale, "全部重新纳入", "Include All", "すべて戻す")}
                        </button>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {filterTabs.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFilterTab(tab.id)}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                            filterTab === tab.id
                              ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                              : "bg-[var(--bg-base)]/55 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {filteredPickerCards.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                        {tr(
                          locale,
                          "当前分组或筛选条件下没有可选牌面。",
                          "No cards match the current groups or filter.",
                          "現在の条件に一致するカードがありません。"
                        )}
                      </p>
                    ) : (
                      <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                        {filteredPickerCards.map(({ raw, displayName }) => {
                          const isExcluded = excludedSet.has(raw.id);
                          return (
                            <button
                              key={raw.id}
                              type="button"
                              onClick={() => handleToggleCardExclusion(raw.id)}
                              className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition ${
                                isExcluded
                                  ? "border-rose-400/35 bg-rose-500/10 text-[var(--text-muted)] line-through opacity-75"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-base)]/55 text-[var(--text-primary)] hover:border-[var(--border-accent)]"
                              }`}
                            >
                              <span className="truncate">
                                {raw.romanNumeral ? `${raw.romanNumeral} ` : ""}
                                {displayName}
                              </span>
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  isExcluded ? "bg-rose-400/70" : "bg-emerald-400"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}
              </section>
            </div>

            {/* Warning Banner if below active spread requirement */}
            {activeCount === 0 || belowMinSpread ? (
              <div className="mt-3 flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs text-amber-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    {activeCount === 0
                      ? tr(
                          locale,
                          "至少需要保留 1 张牌才能洗牌占卜。",
                          "Keep at least 1 card in the deck pool to draw.",
                          "占うには最低1枚のカードを残してください。"
                        )
                      : tr(
                          locale,
                          `当前「${spreadLabel ?? "所选牌阵"}」需要 ${minRequiredCards} 张牌，已选牌池仅 ${activeCount} 张。`,
                          `The selected spread${spreadLabel ? ` (${spreadLabel})` : ""} requires ${minRequiredCards} cards, but only ${activeCount} are active.`,
                          `現在の「${spreadLabel ?? "選択スプレッド"}」には${minRequiredCards}枚必要ですが、現在は${activeCount}枚のみです。`
                        )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playHoverTick(soundEnabled);
                    setDraft(DEFAULT_DECK_POOL);
                  }}
                  className="shrink-0 whitespace-nowrap rounded-full border border-amber-300/50 bg-amber-400/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/30"
                >
                  {tr(locale, "恢复 78 张", "Restore 78", "78枚に戻す")}
                </button>
              </div>
            ) : null}

            {/* Footer */}
            <div className="mt-3.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playHoverTick(soundEnabled);
                  setDraft(DEFAULT_DECK_POOL);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)] active:scale-95"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {tr(locale, "重置 78 张全副", "Reset to 78", "全78枚にリセット")}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="whitespace-nowrap rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                >
                  {tr(locale, "取消", "Cancel", "キャンセル")}
                </button>
                <button
                  type="button"
                  disabled={activeCount < 1}
                  onClick={handleApply}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] shadow-[0_6px_22px_var(--cloth-glow)] transition hover:brightness-110 active:scale-95 disabled:opacity-40"
                >
                  <Check className="h-3.5 w-3.5" />
                  {tr(
                    locale,
                    `应用规则（${activeCount} 张洗牌）`,
                    `Apply (${activeCount} Cards)`,
                    `適用する（${activeCount}枚）`
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
