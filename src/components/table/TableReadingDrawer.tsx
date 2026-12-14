"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Briefcase,
  Coins,
  Compass,
  Eye,
  FlipVertical2,
  Heart,
  Layers,
  Quote,
  RotateCw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import type {
  DeckId,
  ReadingCategoryId,
  TarotCard,
  ThemeId,
} from "@/types/tarot";
import { useUranai } from "@/context/UranaiProvider";
import { getCardById } from "@/data/tarot-cards";
import {
  READING_CATEGORIES,
  getCategoryById,
  getSpreadById,
} from "@/data/spreads";
import { getThemeById } from "@/data/themes";
import { getCardImagePath, getDeckById } from "@/data/decks";
import { soundEngine } from "@/lib/sound";
import {
  getCardDisplayName,
  getCardSecondaryName,
  localizeCard,
  localizeCategory,
  localizeDeck,
  localizeSpread,
  localizeTheme,
  tr,
  type Locale,
} from "@/lib/i18n";
import {
  AiInterpretationPanel,
  type AiReadingCardInput,
} from "@/components/reading/AiInterpretationPanel";
import type { TablePlacedCard, TableSpreadId } from "./types";

export interface TableReadingDrawerProps {
  open: boolean;
  onClose: () => void;
  placedCards: TablePlacedCard[];
  spreadId: TableSpreadId;
  category: ReadingCategoryId;
  onCategoryChange: (c: ReadingCategoryId) => void;
  question: string;
  onQuestionChange: (q: string) => void;
  deckId: DeckId;
  themeId: ThemeId;
  soundEnabled: boolean;
  querentFacing: boolean;
  onToggleQuerentFacing: () => void;
  onInspectCard: (card: TarotCard, reversed: boolean) => void;
  onRevealAll: () => void;
  savedRecordId: string | null;
  aiInterpretation: string;
  onAiComplete: (text: string) => void;
  onSaveHistory: () => void;
}

function getDomainInsight(
  card: TarotCard,
  reversed: boolean,
  category: ReadingCategoryId,
  locale: Locale
): { label: string; text: string; Icon: typeof Sparkles } {
  switch (category) {
    case "love":
      return {
        label: tr(locale, "情感羁绊详释", "Love & Relationships", "恋愛・人間関係の解釈"),
        text: reversed ? card.loveReversed : card.loveUpright,
        Icon: Heart,
      };
    case "career":
      return {
        label: tr(locale, "事业前程详释", "Career & Calling", "仕事・キャリアの解釈"),
        text: reversed ? card.careerReversed : card.careerUpright,
        Icon: Briefcase,
      };
    case "study":
      return {
        label: tr(
          locale,
          "学业进阶与成长指引",
          "Study & Growth Guidance",
          "学び・成長のガイダンス"
        ),
        text: reversed ? card.careerReversed : card.careerUpright,
        Icon: BookOpen,
      };
    case "wealth":
      return {
        label: tr(locale, "财富丰盛详释", "Wealth & Abundance", "金運・豊かさの解釈"),
        text: reversed ? card.wealthReversed : card.wealthUpright,
        Icon: Coins,
      };
    case "decision":
      return {
        label: tr(locale, "抉择破局视角", "Decision & Breakthrough", "決断・突破の視点"),
        text: reversed ? card.adviceReversed : card.adviceUpright,
        Icon: Compass,
      };
    default:
      return {
        label: tr(locale, "综合运势启示", "Holistic Oracle Insight", "総合運の啓示"),
        text: reversed ? card.adviceReversed : card.adviceUpright,
        Icon: Sparkles,
      };
  }
}

const EMPTY_PLACED_CARDS: TablePlacedCard[] = [];
const EMPTY_AI_CARDS: AiReadingCardInput[] = [];

interface TableReadingDrawerContentProps extends TableReadingDrawerProps {
  panelRotated: boolean;
  onTogglePanelRotated: () => void;
}

function TableReadingDrawerContent({
  open,
  onClose,
  placedCards,
  spreadId,
  category,
  onCategoryChange,
  question,
  onQuestionChange,
  deckId,
  themeId,
  soundEnabled,
  querentFacing,
  onToggleQuerentFacing,
  onInspectCard,
  onRevealAll,
  savedRecordId,
  aiInterpretation,
  onAiComplete,
  onSaveHistory,
  panelRotated,
  onTogglePanelRotated,
}: TableReadingDrawerContentProps) {
  const { aiConfig, locale } = useUranai();
  const theme = useMemo(
    () => localizeTheme(getThemeById(themeId), locale),
    [themeId, locale]
  );
  const deck = useMemo(
    () => localizeDeck(getDeckById(deckId), locale),
    [deckId, locale]
  );
  const localizedCategories = useMemo(
    () => READING_CATEGORIES.map((c) => localizeCategory(c, locale)),
    [locale]
  );
  const activeCategory = useMemo(
    () => localizeCategory(getCategoryById(category), locale),
    [category, locale]
  );
  const activeSpread = useMemo(
    () =>
      spreadId === "free"
        ? null
        : localizeSpread(getSpreadById(spreadId), locale),
    [spreadId, locale]
  );

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [thumbErrorSlug, setThumbErrorSlug] = useState<string | null>(null);

  const effectivePanelRotated = querentFacing && panelRotated;

  // Escape key closes drawer
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const sortedCards = useMemo(() => {
    if (!open) return EMPTY_PLACED_CARDS;
    return [...placedCards].sort((a, b) => a.slotIndex - b.slotIndex);
  }, [open, placedCards]);

  const revealedCards = useMemo(() => {
    if (!open) return EMPTY_PLACED_CARDS;
    return sortedCards.filter((c) => c.revealed);
  }, [open, sortedCards]);

  const unrevealedCount = sortedCards.length - revealedCards.length;

  // Keep selectedUid valid whenever cards change
  useEffect(() => {
    if (!open) return;
    if (sortedCards.length === 0) {
      setSelectedUid(null);
      return;
    }
    const stillExists = sortedCards.some((c) => c.uid === selectedUid);
    if (!stillExists) {
      const firstRevealed = sortedCards.find((c) => c.revealed);
      setSelectedUid((firstRevealed ?? sortedCards[0]).uid);
    }
  }, [open, selectedUid, sortedCards]);

  const selectedEntry = useMemo(() => {
    if (!open || !sortedCards.length) return null;
    const found = sortedCards.find((c) => c.uid === selectedUid) ?? sortedCards[0];
    const indexInSorted = sortedCards.findIndex((c) => c.uid === found.uid);
    const rawCard = getCardById(found.cardId);
    if (!rawCard) return null;
    const card = localizeCard(rawCard, locale);
    const slot = activeSpread?.slots[found.slotIndex];
    return {
      placed: found,
      rawCard,
      card,
      slotLabel: slot
        ? `${slot.index + 1}. ${slot.labelZh}`
        : tr(
            locale,
            `第 ${indexInSorted + 1} 张`,
            `Card #${indexInSorted + 1}`,
            `${indexInSorted + 1} 枚目`
          ),
      slotDescription:
        slot?.description ??
        tr(
          locale,
          "桌面自由排布位置",
          "Free tabletop placement",
          "テーブル上の自由配置"
        ),
    };
  }, [activeSpread?.slots, locale, open, selectedUid, sortedCards]);

  const selectedThumbPath = selectedEntry
    ? getCardImagePath(deckId, selectedEntry.card.slug)
    : null;

  useEffect(() => {
    setThumbErrorSlug(null);
  }, [deckId, selectedEntry?.card.slug]);

  const effectiveQuestion = useMemo(() => {
    const trimmed = question.trim();
    if (trimmed) return trimmed;
    return (
      activeCategory.sampleQuestions[0] ??
      tr(
        locale,
        "此刻最值得觉察的指引是什么？",
        "What guidance matters most for me right now?",
        "今もっとも意識すべき導きは何でしょうか？"
      )
    );
  }, [activeCategory.sampleQuestions, locale, question]);

  const spreadDisplayName = useMemo(() => {
    if (activeSpread) {
      return tr(
        locale,
        `${activeSpread.nameZh}（桌面实抽 ${revealedCards.length}/${activeSpread.cardCount} 张）`,
        `${activeSpread.nameZh} (Tabletop ${revealedCards.length}/${activeSpread.cardCount})`,
        `${activeSpread.nameZh}（テーブル展開 ${revealedCards.length}/${activeSpread.cardCount} 枚）`
      );
    }
    return tr(
      locale,
      `桌面自由排布（${revealedCards.length} 张）`,
      `Free Tabletop Layout (${revealedCards.length} ${revealedCards.length === 1 ? "card" : "cards"})`,
      `テーブル自由配置（${revealedCards.length} 枚）`
    );
  }, [activeSpread, locale, revealedCards.length]);

  const aiCardsPayload = useMemo<AiReadingCardInput[]>(() => {
    if (!open || revealedCards.length === 0) return EMPTY_AI_CARDS;
    return revealedCards.flatMap((placed, idx): AiReadingCardInput[] => {
      const rawCard = getCardById(placed.cardId);
      if (!rawCard) return [];
      const card = localizeCard(rawCard, locale);
      const slot = activeSpread?.slots[placed.slotIndex];
      return [
        {
          slotLabel: slot
            ? `${slot.index + 1}. ${slot.labelZh}`
            : tr(locale, `第 ${idx + 1} 张`, `Card #${idx + 1}`, `${idx + 1} 枚目`),
          slotDescription:
            slot?.description ??
            tr(
              locale,
              "桌面自由排布位置",
              "Free tabletop placement",
              "テーブル上の自由配置"
            ),
          nameZh: getCardDisplayName(card, locale),
          nameEn: rawCard.nameEn,
          reversed: placed.reversed,
          keywords: placed.reversed
            ? card.keywordsReversed
            : card.keywordsUpright,
          meaning: placed.reversed ? card.meaningReversed : card.meaningUpright,
        },
      ];
    });
  }, [activeSpread?.slots, locale, open, revealedCards]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={tr(
        locale,
        "桌面牌阵解牌与 AI 推演",
        "Tabletop Reading & AI Interpretation",
        "テーブル鑑定と AI リーディング"
      )}
    >
      {/* Dimmed Velvet Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-sm"
      />

      {/* Responsive Sanctuary Drawer (Right side on iPad/Desktop, Bottom sheet on Mobile) */}
      <motion.aside
        initial={{ opacity: 0, y: 40, x: 0 }}
        animate={{
          opacity: 1,
          y: 0,
          x: 0,
          rotate: effectivePanelRotated ? 180 : 0,
        }}
        exit={{ opacity: 0, y: 36 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        style={{ transformOrigin: "center center" }}
        className="uranai-glass-strong relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[var(--border-accent)] shadow-2xl md:h-full md:max-h-[100dvh] md:max-w-md md:rounded-none md:border-t-0 md:border-l"
      >
            {/* Mobile Sheet Grab Indicator */}
            <div className="flex justify-center pt-2.5 pb-1 md:hidden">
              <div className="h-1 w-10 rounded-full bg-[var(--text-muted)]/40" />
            </div>

            {/* ===============================================================
                Drawer Header (safe-area aware)
               =============================================================== */}
            <header className="shrink-0 border-b border-[var(--border-subtle)] px-4 pt-2 pb-3 sm:px-5 md:pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <h2 className="font-display truncate text-base font-semibold tracking-wide text-[var(--text-primary)]">
                      {activeSpread
                        ? activeSpread.nameZh
                        : tr(locale, "自由排布", "Free Layout", "フリー配置")}{" "}
                      · {tr(locale, "解牌室", "Reading Studio", "リーディング室")}
                    </h2>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span>{deck.nameZh}</span>
                    <span>·</span>
                    <span>
                      {tr(locale, "已翻开 ", "Revealed ", "オープン ")}
                      <strong className="font-semibold text-[var(--accent-strong)]">
                        {revealedCards.length}
                      </strong>{" "}
                      / {sortedCards.length}
                      {tr(locale, " 张", "", " 枚")}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {/* Subtle Tabletop Facing Toggle when not rotated */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playHoverTick(soundEnabled);
                      onToggleQuerentFacing();
                    }}
                    title={tr(
                      locale,
                      "切换桌面卡牌对坐 180° 朝向",
                      "Toggle 180° querent-facing card rotation",
                      "テーブルカードの対面 180° 反転を切替"
                    )}
                    aria-label={tr(
                      locale,
                      "切换桌面卡牌对坐朝向",
                      "Toggle querent-facing rotation",
                      "対面 180° 反転を切替"
                    )}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-95 ${
                      querentFacing
                        ? "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <FlipVertical2 className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={tr(
                      locale,
                      "关闭解牌面板",
                      "Close reading drawer",
                      "リーディングパネルを閉じる"
                    )}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)] active:scale-95"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 1-Tap 180° Querent-Facing Panel Rotation Pill */}
              {querentFacing ? (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)]/70 px-3 py-2">
                  <span className="text-[11px] text-[var(--text-primary)]">
                    {effectivePanelRotated
                      ? tr(
                          locale,
                          "当前为对坐 180° 阅读视角",
                          "Panel rotated 180° for querent view",
                          "対面 180° 表示で表示中"
                        )
                      : tr(
                          locale,
                          "对坐模式已开启 · 可旋转面板供桌对面阅读",
                          "Querent mode on · Rotate panel for across-table reading",
                          "対面モード有効 · 対面の相手向けにパネル回転可能"
                        )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playHoverTick(soundEnabled);
                      onTogglePanelRotated();
                    }}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-contrast)] transition hover:brightness-110 active:scale-95"
                  >
                    <RotateCw className="h-3 w-3" />
                    {effectivePanelRotated
                      ? tr(locale, "恢复正向", "Reset Angle", "元の向きへ")
                      : tr(locale, "180° 对坐旋转面板", "Rotate Panel 180°", "パネルを 180° 回転")}
                  </button>
                </div>
              ) : null}
            </header>

            {/* ===============================================================
                Scrollable Content Area
               =============================================================== */}
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
              {/* 1. Category Pills & Question Input */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
                    {tr(locale, "占卜主题与提问", "Topic & Question", "テーマと質問")}
                  </span>
                  <span className="text-[11px] text-[var(--accent-strong)]">
                    {activeCategory.icon} {activeCategory.nameZh}
                  </span>
                </div>

                {/* Compact 6-Category Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {localizedCategories.map((cat) => {
                    const isSelected = cat.id === category;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playHoverTick(soundEnabled);
                          onCategoryChange(cat.id);
                        }}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 ${
                          isSelected
                            ? "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-[0_0_12px_var(--cloth-glow)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 text-[var(--text-secondary)] hover:border-[var(--border-accent)]/60 hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.nameZh}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Question Textarea */}
                <div className="relative">
                  <textarea
                    rows={2}
                    value={question}
                    onChange={(e) => onQuestionChange(e.target.value)}
                    placeholder={
                      activeCategory.sampleQuestions[0] ??
                      tr(
                        locale,
                        "写下你此刻想请塔罗照见的问题…",
                        "Write the question you’d like the tarot to illuminate…",
                        "タロットに尋ねたい質問を入力してください…"
                      )
                    }
                    className="w-full resize-none rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/60 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 focus:border-[var(--border-accent)] focus:outline-none"
                  />
                  {question.trim() ? (
                    <button
                      type="button"
                      onClick={() => onQuestionChange("")}
                      aria-label={tr(locale, "清空提问", "Clear question", "質問をクリア")}
                      className="absolute top-2 right-2 rounded-full p-1 text-[var(--text-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                {/* Quick sample question chips when input is empty */}
                {!question.trim() ? (
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                    {activeCategory.sampleQuestions.slice(0, 3).map((sample) => {
                      const maxLen = locale === "en" ? 36 : 22;
                      return (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => {
                            soundEngine.playHoverTick(soundEnabled);
                            onQuestionChange(sample);
                          }}
                          className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 px-2.5 py-1 text-[11px] text-[var(--text-muted)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                        >
                          ✦ {sample.length > maxLen ? `${sample.slice(0, maxLen)}…` : sample}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </section>

              {/* 2. Unrevealed Cards Banner */}
              {unrevealedCount > 0 ? (
                <section className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)]/70 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--accent-strong)]">
                      {tr(
                        locale,
                        `尚有 ${unrevealedCount} 张暗牌静待揭晓`,
                        `${unrevealedCount} face-down ${unrevealedCount === 1 ? "card" : "cards"} awaiting reveal`,
                        `伏せられたカードが残り ${unrevealedCount} 枚あります`
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {tr(
                        locale,
                        "轻触桌面卡牌逐一翻开，或在此一键全翻",
                        "Tap cards on the cloth one by one, or reveal all at once",
                        "クロス上のカードをタップしてめくるか、一括で開いてください"
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onRevealAll}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] shadow-[0_4px_16px_var(--cloth-glow)] transition hover:brightness-110 active:scale-95"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    {tr(locale, "一键全翻", "Flip All", "すべて開く")}
                  </button>
                </section>
              ) : null}

              {/* 3. Empty Table Prompt OR Card-by-Card Traditional Meanings */}
              {sortedCards.length === 0 ? (
                <section className="rounded-2xl border border-dashed border-[var(--border-accent)]/60 bg-[var(--bg-base)]/40 px-4 py-8 text-center">
                  <Layers className="mx-auto h-7 w-7 text-[var(--accent)] opacity-75" />
                  <p className="font-display mt-3 text-sm font-semibold text-[var(--text-primary)]">
                    {tr(
                      locale,
                      "桌面尚无抽出的塔罗牌",
                      "No cards placed on the cloth yet",
                      "テーブルにまだカードがありません"
                    )}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    {tr(
                      locale,
                      "返回桌布进行揉洗、向右拂动丝带摊牌并抽取卡牌后，这里将即时呈现传统牌义与 AI 深度推演。",
                      "Return to the tabletop to wash, fan the ribbon, and draw cards. Traditional meanings and AI synthesis will appear here immediately.",
                      "テーブルに戻ってウォッシュやリボン展開からカードを引くと、ここに伝統的なカード解釈と AI 総合リーディングが表示されます。"
                    )}
                  </p>
                </section>
              ) : (
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
                      {tr(locale, "单牌传统释义", "Traditional Card Meanings", "カード別・伝統解釈")}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {tr(
                        locale,
                        `共 ${sortedCards.length} 张牌`,
                        `${sortedCards.length} ${sortedCards.length === 1 ? "card" : "cards"}`,
                        `計 ${sortedCards.length} 枚`
                      )}
                    </span>
                  </div>

                  {/* Interactive Slot/Card Selector Pills */}
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                    {sortedCards.map((placed, idx) => {
                      const rawCard = getCardById(placed.cardId);
                      const localizedCard = rawCard
                        ? localizeCard(rawCard, locale)
                        : null;
                      const slot = activeSpread?.slots[placed.slotIndex];
                      const active = selectedEntry?.placed.uid === placed.uid;
                      return (
                        <button
                          key={placed.uid}
                          type="button"
                          onClick={() => {
                            soundEngine.playHoverTick(soundEnabled);
                            setSelectedUid(placed.uid);
                          }}
                          className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-left transition active:scale-95 ${
                            active
                              ? "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-[0_0_14px_var(--cloth-glow)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 text-[var(--text-secondary)] hover:border-[var(--border-accent)]/60 hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <span className="text-[10px] opacity-75">
                            {slot ? `${slot.index + 1}.` : `#${idx + 1}`}
                          </span>
                          <span className="text-xs font-medium">
                            {placed.revealed && localizedCard
                              ? getCardDisplayName(localizedCard, locale)
                              : slot?.labelZh ??
                                tr(locale, "未翻开", "Face Down", "未オープン")}
                          </span>
                          {placed.revealed ? (
                            <span
                              className={`rounded-full px-1.5 py-0.2 text-[9px] font-semibold ${
                                placed.reversed
                                  ? theme.isLight
                                    ? "bg-amber-700/15 text-amber-800"
                                    : "bg-amber-500/20 text-amber-200"
                                  : theme.isLight
                                    ? "bg-emerald-700/15 text-emerald-800"
                                    : "bg-emerald-500/20 text-emerald-200"
                              }`}
                            >
                              {placed.reversed
                                ? tr(locale, "逆", "Rev", "逆")
                                : tr(locale, "正", "Up", "正")}
                            </span>
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]/60" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Card Meaning Panel */}
                  {selectedEntry ? (
                    selectedEntry.placed.revealed ? (
                      (() => {
                        const { placed, rawCard, card, slotLabel, slotDescription } =
                          selectedEntry;
                        const isRev = placed.reversed;
                        const cardDisplayName = getCardDisplayName(card, locale);
                        const cardSecondaryName = getCardSecondaryName(card, locale);
                        const keywords = isRev
                          ? card.keywordsReversed
                          : card.keywordsUpright;
                        const meaning = isRev
                          ? card.meaningReversed
                          : card.meaningUpright;
                        const advice = isRev
                          ? card.adviceReversed
                          : card.adviceUpright;
                        const domain = getDomainInsight(card, isRev, category, locale);
                        const DomainIcon = domain.Icon;

                        return (
                          <div className="space-y-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/55 p-4">
                            {/* Card Header + Mini Artwork + 360° Inspect CTA */}
                            <div className="flex items-start gap-3">
                              {selectedThumbPath &&
                              thumbErrorSlug !== card.slug ? (
                                <button
                                  type="button"
                                  onClick={() => onInspectCard(rawCard, isRev)}
                                  className={`relative w-14 shrink-0 overflow-hidden rounded-lg border border-[var(--border-accent)]/70 shadow-md transition hover:scale-105 active:scale-95 ${deck.aspectClass}`}
                                  title={tr(
                                    locale,
                                    "360° 赏析卡面",
                                    "360° Card Inspector",
                                    "360° カード鑑賞"
                                  )}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={selectedThumbPath}
                                    alt={cardDisplayName}
                                    onError={() => setThumbErrorSlug(card.slug)}
                                    className="h-full w-full object-cover transition-transform"
                                    style={{
                                      transform: isRev
                                        ? "rotate(180deg)"
                                        : undefined,
                                    }}
                                  />
                                </button>
                              ) : null}

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate text-[11px] font-medium text-[var(--accent)]">
                                    {slotLabel}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onInspectCard(rawCard, isRev)}
                                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95"
                                  >
                                    <Eye className="h-3 w-3" />
                                    {tr(locale, "360° 赏析", "360° View", "360° 鑑賞")}
                                  </button>
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                                    {cardDisplayName}
                                  </h3>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                      isRev
                                        ? theme.isLight
                                          ? "border-amber-700/35 bg-amber-600/12 text-amber-800"
                                          : "border-rose-400/45 bg-rose-500/15 text-rose-300"
                                        : "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                                    }`}
                                  >
                                    {isRev
                                      ? tr(
                                          locale,
                                          "逆位 · Reversed",
                                          "Reversed",
                                          "逆位置 · Reversed"
                                        )
                                      : tr(
                                          locale,
                                          "正位 · Upright",
                                          "Upright",
                                          "正位置 · Upright"
                                        )}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                  {cardSecondaryName} ·{" "}
                                  {tr(locale, `${card.element}元素`, card.element, card.element)}{" "}
                                  · {card.astrology}
                                </p>
                              </div>
                            </div>

                            {activeSpread ? (
                              <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                                <strong className="text-[var(--accent-strong)]">
                                  {tr(locale, "牌位含义：", "Position Meaning: ", "位置の意味：")}
                                </strong>
                                {slotDescription}
                              </p>
                            ) : null}

                            {/* Keywords */}
                            <div className="flex flex-wrap gap-1.5">
                              {keywords.map((kw) => (
                                <span
                                  key={kw}
                                  className="rounded-full border border-[var(--border-accent)]/70 bg-[var(--accent-soft)]/70 px-2.5 py-0.5 text-[11px] text-[var(--accent-strong)]"
                                >
                                  {kw}
                                </span>
                              ))}
                            </div>

                            {/* Authentic Base Meaning */}
                            <p className="text-xs leading-[1.82] text-[var(--text-primary)]/95 sm:text-[13px]">
                              {meaning}
                            </p>

                            {/* Category-Matched Insight */}
                            <div className="rounded-xl border border-[var(--border-accent)]/75 bg-[var(--accent-soft)]/55 p-3">
                              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-strong)]">
                                <DomainIcon className="h-3.5 w-3.5" />
                                {domain.label}
                              </div>
                              <p className="text-xs leading-relaxed text-[var(--text-primary)]/90">
                                {domain.text}
                              </p>
                            </div>

                            {/* Advice & Affirmation */}
                            <div className="grid grid-cols-1 gap-2.5">
                              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 p-3">
                                <div className="text-[11px] font-semibold tracking-wider text-[var(--accent)]">
                                  {tr(
                                    locale,
                                    "✦ 行动指引",
                                    "✦ Action Guidance",
                                    "✦ アクションガイド"
                                  )}
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                                  {advice}
                                </p>
                              </div>

                              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 p-3">
                                <div className="flex items-center gap-1 text-[11px] font-semibold tracking-wider text-[var(--accent)]">
                                  <Quote className="h-3 w-3" />
                                  {tr(locale, "心灵肯定语", "Affirmation", "アファメーション")}
                                </div>
                                <p className="font-display mt-1 text-xs leading-relaxed text-[var(--text-primary)] italic">
                                  {locale === "en"
                                    ? `“${card.affirmation}”`
                                    : `「${card.affirmation}」`}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/45 px-4 py-6 text-center">
                        <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                          {selectedEntry.slotLabel} ·{" "}
                          {tr(locale, "尚未翻开", "Face Down", "まだめくられていません")}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {tr(
                            locale,
                            "点击桌面上的这张牌将其翻开，或点击上方「一键全翻」揭晓全部牌面。",
                            "Tap this card on the tabletop to reveal it, or press “Flip All” above to reveal every card.",
                            "テーブル上のこのカードをタップしてめくるか、上の「すべて開く」を押してください。"
                          )}
                        </p>
                      </div>
                    )
                  ) : null}
                </section>
              )}

              {/* 4. Full AI Comprehensive Interpretation */}
              <AiInterpretationPanel
                mode="spread"
                question={effectiveQuestion}
                category={activeCategory.nameZh}
                spreadName={spreadDisplayName}
                cards={aiCardsPayload}
                initialInterpretation={aiInterpretation}
                customAi={aiConfig}
                disabled={revealedCards.length === 0}
                disabledHint={
                  sortedCards.length === 0
                    ? tr(
                        locale,
                        "请先从桌布牌扇抽出并翻开塔罗牌，即可开启 AI 深度推理解读",
                        "Draw and flip at least one card from the ribbon to unlock AI synthesis",
                        "テーブルのリボンからカードを引いて開くと、AI 総合リーディングを開始できます"
                      )
                    : tr(
                        locale,
                        "请先翻开桌面上的塔罗牌（或点击上方「一键全翻」），即可开启 AI 综合推理解读",
                        "Flip your cards on the tabletop (or press “Flip All” above) to unlock AI synthesis",
                        "テーブル上のカードをめくる（または「すべて開く」を押す）と、AI 総合リーディングを開始できます"
                      )
                }
                onInterpretationComplete={onAiComplete}
              />
            </div>

            {/* ===============================================================
                Sticky Footer — Save to Reading History (safe-area aware)
               =============================================================== */}
            <footer className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-5">
              {savedRecordId ? (
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                      theme.isLight
                        ? "border-emerald-700/35 bg-emerald-600/12 text-emerald-800"
                        : "border-emerald-400/40 bg-emerald-500/12 text-emerald-300"
                    }`}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    {tr(locale, "✦ 已存入历史记录", "✦ Saved to History", "✦ 履歴に保存済み")}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playHoverTick(soundEnabled);
                      onSaveHistory();
                    }}
                    className="whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95"
                  >
                    {tr(locale, "更新记录", "Update Record", "記録を更新")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playChime(soundEnabled);
                    onSaveHistory();
                  }}
                  disabled={placedCards.length === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold tracking-wide text-[var(--accent-contrast)] shadow-[0_6px_22px_var(--cloth-glow)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <BookmarkPlus className="h-4 w-4" />
                  {tr(locale, "保存到历史记录", "Save to History", "履歴に保存")}
                </button>
              )}
            </footer>
      </motion.aside>
    </div>
  );
}

function areTableReadingDrawerPropsEqual(
  prev: TableReadingDrawerProps,
  next: TableReadingDrawerProps
): boolean {
  // While closed before and after, completely ignore tabletop state churn
  if (!prev.open && !next.open) {
    return true;
  }
  return (
    prev.open === next.open &&
    prev.onClose === next.onClose &&
    prev.placedCards === next.placedCards &&
    prev.spreadId === next.spreadId &&
    prev.category === next.category &&
    prev.onCategoryChange === next.onCategoryChange &&
    prev.question === next.question &&
    prev.onQuestionChange === next.onQuestionChange &&
    prev.deckId === next.deckId &&
    prev.themeId === next.themeId &&
    prev.soundEnabled === next.soundEnabled &&
    prev.querentFacing === next.querentFacing &&
    prev.onToggleQuerentFacing === next.onToggleQuerentFacing &&
    prev.onInspectCard === next.onInspectCard &&
    prev.onRevealAll === next.onRevealAll &&
    prev.savedRecordId === next.savedRecordId &&
    prev.aiInterpretation === next.aiInterpretation &&
    prev.onAiComplete === next.onAiComplete &&
    prev.onSaveHistory === next.onSaveHistory
  );
}

export const TableReadingDrawer = React.memo(function TableReadingDrawer(
  props: TableReadingDrawerProps
) {
  const [mounted, setMounted] = useState(false);
  const [keepMounted, setKeepMounted] = useState(props.open);
  const [panelRotated, setPanelRotated] = useState(false);
  const openRef = useRef(props.open);
  openRef.current = props.open;

  if (props.open && !keepMounted) {
    setKeepMounted(true);
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!props.querentFacing && panelRotated) {
      setPanelRotated(false);
    }
  }, [props.querentFacing, panelRotated]);

  const handleTogglePanelRotated = useCallback(() => {
    setPanelRotated((r) => !r);
  }, []);

  const handleExitComplete = useCallback(() => {
    if (!openRef.current) {
      setKeepMounted(false);
    }
  }, []);

  if (!mounted || typeof document === "undefined" || (!props.open && !keepMounted)) {
    return null;
  }

  return createPortal(
    <AnimatePresence onExitComplete={handleExitComplete}>
      {props.open ? (
        <TableReadingDrawerContent
          key="table-reading-drawer-content"
          {...props}
          panelRotated={panelRotated}
          onTogglePanelRotated={handleTogglePanelRotated}
        />
      ) : null}
    </AnimatePresence>,
    document.body
  );
}, areTableReadingDrawerPropsEqual);
