"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  LocateFixed,
  Plus,
  RotateCw,
  X,
} from "lucide-react";
import type {
  DeckDefinition,
  SpreadDefinition,
  SpreadSlot,
  SuitType,
  TarotCard,
} from "@/types/tarot";
import type { AssistSelectedCard } from "@/components/assist/types";
import { useUranai } from "@/context/UranaiProvider";
import { getCardImagePath, getCardThumbPath } from "@/data/decks";
import { getCardById } from "@/data/tarot-cards";
import {
  getCardDisplayName,
  localizeSpread,
  tr,
  type Locale,
} from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";

export interface AssistSpreadPreviewMapProps {
  spread: SpreadDefinition;
  selectedCards: AssistSelectedCard[];
  deck: DeckDefinition;
  soundEnabled: boolean;
  onSwapCards: (indexA: number, indexB: number) => void;
  onToggleReversed: (uid: string) => void;
  onQuickLookup: (
    card: TarotCard,
    reversed: boolean,
    selectedUid?: string,
    slotLabel?: string
  ) => void;
  onFocusCard?: (uid: string) => void;
  onPickMoreCards?: () => void;
}

interface SpreadLayoutPreset {
  stageHeightClass: string;
  cardWidthClass: string;
  isTiny: boolean;
  hideBelowLabelOnMobile: boolean;
  mapCoord: (slot: SpreadSlot) => { xPct: number; yPct: number };
}

interface SelectionState {
  spreadId: SpreadDefinition["id"];
  index: number;
  uid?: string;
}

interface SwapFeedbackState {
  spreadId: SpreadDefinition["id"];
  pair: [number, number];
  message: string;
}

const SUIT_SYMBOLS: Record<SuitType, string> = {
  major: "✦",
  wands: "🜂",
  cups: "🜄",
  swords: "🜁",
  pentacles: "🜃",
};

function clampPercent(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getSpreadLayoutPreset(spread: SpreadDefinition): SpreadLayoutPreset {
  switch (spread.id) {
    case "single":
      return {
        stageHeightClass: "h-[164px] sm:h-[192px]",
        cardWidthClass: "w-[66px] sm:w-[78px]",
        isTiny: false,
        hideBelowLabelOnMobile: false,
        mapCoord: () => ({ xPct: 50, yPct: 45 }),
      };

    case "time-flow":
      return {
        stageHeightClass: "h-[176px] sm:h-[208px]",
        cardWidthClass: "w-[62px] sm:w-[76px]",
        isTiny: false,
        hideBelowLabelOnMobile: false,
        mapCoord: (slot) => ({
          xPct: clampPercent(18 + ((slot.x - 22) / 56) * 64, 17, 83),
          yPct: clampPercent(slot.y - 5, 36, 52),
        }),
      };

    case "action-insight":
      return {
        stageHeightClass: "h-[176px] sm:h-[208px]",
        cardWidthClass: "w-[62px] sm:w-[76px]",
        isTiny: false,
        hideBelowLabelOnMobile: false,
        mapCoord: (slot) => ({
          xPct: clampPercent(18 + ((slot.x - 22) / 56) * 64, 17, 83),
          yPct: 45,
        }),
      };

    case "cross-five":
      return {
        stageHeightClass: "h-[304px] sm:h-[368px]",
        cardWidthClass: "w-[46px] sm:w-[58px]",
        isTiny: false,
        hideBelowLabelOnMobile: false,
        mapCoord: (slot) => ({
          xPct: clampPercent(20 + ((slot.x - 22) / 56) * 60, 18, 82),
          yPct: clampPercent(15.5 + ((slot.y - 20) / 60) * 65.5, 15, 82),
        }),
      };

    case "love-mirror":
      return {
        stageHeightClass: "h-[296px] sm:h-[352px]",
        cardWidthClass: "w-[46px] sm:w-[58px]",
        isTiny: false,
        hideBelowLabelOnMobile: false,
        mapCoord: (slot) => ({
          xPct: clampPercent(20 + ((slot.x - 24) / 52) * 60, 18, 82),
          yPct: clampPercent(48 + (slot.y - 50) * 1.12, 16, 81),
        }),
      };

    case "celtic-cross":
      return {
        stageHeightClass: "h-[336px] sm:h-[420px]",
        cardWidthClass: "w-[37px] sm:w-[48px]",
        isTiny: true,
        hideBelowLabelOnMobile: true,
        mapCoord: (slot) => ({
          xPct: clampPercent(12 + ((slot.x - 13) / 69) * 73.5, 11, 88),
          yPct: clampPercent(12.5 + ((slot.y - 16) / 68) * 72.5, 12.5, 87),
        }),
      };

    default:
      return {
        stageHeightClass: "h-[288px] sm:h-[344px]",
        cardWidthClass: "w-[46px] sm:w-[58px]",
        isTiny: spread.cardCount >= 8,
        hideBelowLabelOnMobile: spread.cardCount >= 8,
        mapCoord: (slot) => ({
          xPct: clampPercent(14 + (slot.x / 100) * 72, 12, 88),
          yPct: clampPercent(15 + (slot.y / 100) * 68, 14, 86),
        }),
      };
  }
}

function getDisplaySlotLabel(
  spread: SpreadDefinition,
  index: number,
  locale: Locale
): string {
  const slot = spread.slots[index];
  if (slot) {
    return `${slot.index + 1}. ${slot.labelZh}`;
  }
  const bonusIndex = index - spread.slots.length + 1;
  return tr(
    locale,
    `补牌 #${bonusIndex}`,
    `Bonus #${bonusIndex}`,
    `補足 #${bonusIndex}`
  );
}

interface MiniCardThumbProps {
  card: TarotCard;
  displayName: string;
  deck: DeckDefinition;
  reversed: boolean;
  isTiny: boolean;
}

const MiniCardThumb = React.memo(function MiniCardThumb({
  card,
  displayName,
  deck,
  reversed,
  isTiny,
}: MiniCardThumbProps) {
  const thumbPath = getCardThumbPath(deck.id, card.slug);
  const fullPath = getCardImagePath(deck.id, card.slug);
  const [stage, setStage] = useState<"thumb" | "full" | "crest">(
    thumbPath ? "thumb" : fullPath ? "full" : "crest"
  );

  const activeSrc =
    stage === "thumb" ? thumbPath : stage === "full" ? fullPath : null;

  const handleError = useCallback(() => {
    if (stage === "thumb" && fullPath && fullPath !== thumbPath) {
      setStage("full");
    } else {
      setStage("crest");
    }
  }, [fullPath, stage, thumbPath]);

  if (activeSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={activeSrc}
        src={activeSrc}
        alt={displayName}
        decoding="async"
        draggable={false}
        onError={handleError}
        className={`h-full w-full object-cover select-none ${
          reversed ? "rotate-180" : ""
        }`}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#241c14] via-[#17120e] to-[#0f0c0a] p-1 text-center ${
        reversed ? "rotate-180" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className={`${isTiny ? "text-[10px]" : "text-xs"} text-[#f0d27a]`}
      >
        {SUIT_SYMBOLS[card.suit]}
      </span>
      <span
        className={`font-display mt-0.5 line-clamp-2 leading-tight font-semibold text-[#f7ebd2] ${
          isTiny ? "text-[7px]" : "text-[9px]"
        }`}
      >
        {displayName}
      </span>
    </div>
  );
});

interface MiniSpreadSlotTileProps {
  slot: SpreadSlot;
  locale: Locale;
  xPct: number;
  yPct: number;
  cardWidthClass: string;
  isTiny: boolean;
  hideBelowLabelOnMobile: boolean;
  deck: DeckDefinition;
  entry?: AssistSelectedCard;
  card?: TarotCard;
  isSelected: boolean;
  isSwapTarget: boolean;
  isJustSwapped: boolean;
  onSlotClick: (slotIndex: number) => void;
}

const MiniSpreadSlotTile = React.memo(function MiniSpreadSlotTile({
  slot,
  locale,
  xPct,
  yPct,
  cardWidthClass,
  isTiny,
  hideBelowLabelOnMobile,
  deck,
  entry,
  card,
  isSelected,
  isSwapTarget,
  isJustSwapped,
  onSlotClick,
}: MiniSpreadSlotTileProps) {
  const isFilled = Boolean(entry && card);
  const displayName = card ? getCardDisplayName(card, locale) : "";
  const rotation = slot.rotation ?? 0;

  const zIndexClass = isSelected
    ? "z-30"
    : isJustSwapped
      ? "z-[25]"
      : rotation !== 0
        ? "z-20"
        : "z-10";

  const buttonTransform =
    rotation !== 0 && isSelected
      ? `rotate(${rotation}deg) scale(1.06)`
      : rotation !== 0
        ? `rotate(${rotation}deg)`
        : isSelected
          ? "scale(1.06)"
          : undefined;

  const orientationLabel = entry?.reversed
    ? tr(locale, "逆位", "Reversed", "逆位置")
    : tr(locale, "正位", "Upright", "正位置");

  const ariaLabel =
    isFilled && entry && card
      ? tr(
          locale,
          `牌位 ${slot.index + 1} ${slot.labelZh}：${displayName}（${orientationLabel}）${
            isSwapTarget ? "，点击与此牌互换位置" : ""
          }`,
          `Slot ${slot.index + 1} ${slot.labelZh}: ${displayName} (${orientationLabel})${
            isSwapTarget ? ", tap to swap positions" : ""
          }`,
          `スロット${slot.index + 1} ${slot.labelZh}：${displayName}（${orientationLabel}）${
            isSwapTarget ? "、タップして配置を入れ替え" : ""
          }`
        )
      : tr(
          locale,
          `空牌位 ${slot.index + 1} ${slot.labelZh}，点击查看牌位说明`,
          `Empty slot ${slot.index + 1} ${slot.labelZh}, tap to view slot description`,
          `空きスロット${slot.index + 1} ${slot.labelZh}、タップして意味を表示`
        );

  const cardFrameStateClass = isFilled
    ? isJustSwapped
      ? "border-emerald-400 ring-2 ring-emerald-400 [[data-light=true]_&]:border-emerald-600 [[data-light=true]_&]:ring-emerald-600"
      : isSelected
        ? "border-[var(--accent)] ring-2 ring-[var(--accent)]"
        : isSwapTarget
          ? "border-[var(--accent)]/80 ring-1 ring-[var(--accent)]/55 hover:border-[var(--accent)]"
          : "border-[var(--border-accent)]/75 hover:border-[var(--accent)]"
    : isSelected
      ? "border border-solid border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]"
      : "border border-dashed border-[var(--border-accent)]/55 bg-[var(--bg-base)]/45 hover:border-[var(--accent)]/85 hover:bg-[var(--accent-soft)]/50";

  return (
    <div
      className={`absolute ${zIndexClass}`}
      style={{
        left: `${xPct}%`,
        top: `${yPct}%`,
        transform: "translate(-50%, -50%)",
      }}
    >
      <button
        type="button"
        onClick={() => onSlotClick(slot.index)}
        aria-pressed={isSelected}
        aria-label={ariaLabel}
        title={
          isFilled && entry && card
            ? tr(
                locale,
                `${slot.index + 1}. ${slot.labelZh} · ${displayName}（${orientationLabel}）`,
                `${slot.index + 1}. ${slot.labelZh} · ${displayName} (${orientationLabel})`,
                `${slot.index + 1}. ${slot.labelZh}・${displayName}（${orientationLabel}）`
              )
            : tr(
                locale,
                `${slot.index + 1}. ${slot.labelZh}（待录入）`,
                `${slot.index + 1}. ${slot.labelZh} (Empty)`,
                `${slot.index + 1}. ${slot.labelZh}（未登録）`
              )
        }
        style={buttonTransform ? { transform: buttonTransform } : undefined}
        className={`relative block overflow-hidden rounded-lg border transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${cardWidthClass} ${deck.aspectClass} ${
          isFilled ? "bg-[#100e18]" : ""
        } ${cardFrameStateClass}`}
      >
        {isFilled && entry && card ? (
          <>
            <MiniCardThumb
              key={`${deck.id}-${card.id}`}
              card={card}
              displayName={displayName}
              deck={deck}
              reversed={entry.reversed}
              isTiny={isTiny}
            />

            {/* Top-left slot index pill */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 left-0.5 inline-flex items-center justify-center rounded font-semibold leading-none ${
                isTiny
                  ? "min-w-[13px] px-0.5 py-[1px] text-[8px]"
                  : "min-w-[15px] px-1 py-[1px] text-[9px]"
              } ${
                isSelected
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "border border-white/15 bg-black/80 text-[#f5efe2]"
              }`}
            >
              {slot.index + 1}
            </span>

            {/* Top-right reversed badge */}
            {entry.reversed ? (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0.5 right-0.5 rounded border border-rose-400/45 bg-rose-950/90 font-semibold leading-none text-rose-200 ${
                  isTiny ? "px-0.5 py-[1px] text-[7px]" : "px-1 py-[1px] text-[8px]"
                }`}
              >
                {tr(locale, "逆", "R", "逆")}
              </span>
            ) : null}

            {/* Bottom 1-line card name caption */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/78 text-center font-medium leading-tight text-white ${
                isTiny
                  ? "px-0.5 py-[1px] text-[7px] sm:px-1 sm:text-[9px]"
                  : "px-1 py-0.5 text-[9px] sm:text-[10px]"
              }`}
            >
              {displayName}
            </span>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 p-1 text-center">
            <span
              className={`font-display inline-flex items-center justify-center rounded-full border border-[var(--border-accent)]/50 bg-[var(--accent-soft)] font-semibold leading-none text-[var(--accent-strong)] ${
                isTiny
                  ? "h-3.5 w-3.5 text-[8px] sm:h-4 sm:w-4 sm:text-[9px]"
                  : "h-4 w-4 text-[9px] sm:h-5 sm:w-5 sm:text-[10px]"
              }`}
            >
              {slot.index + 1}
            </span>
            <span
              className={`line-clamp-2 leading-tight text-[var(--text-secondary)] ${
                isTiny
                  ? "text-[7px] sm:text-[8px]"
                  : "text-[9px] sm:text-[10px]"
              }`}
            >
              {slot.labelZh}
            </span>
          </div>
        )}
      </button>

      {/* Compact 1-line slot label pill below filled non-crossing cards */}
      {isFilled && rotation === 0 ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-full left-1/2 mt-0.5 -translate-x-1/2 rounded px-1 py-[1px] whitespace-nowrap leading-none ${
            hideBelowLabelOnMobile ? "hidden sm:block" : "block"
          } ${
            isTiny ? "text-[8px] sm:text-[9px]" : "text-[9px] sm:text-[10px]"
          } ${
            isSelected
              ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-strong)]"
              : "bg-[var(--bg-base)]/80 text-[var(--text-secondary)]"
          }`}
        >
          {slot.labelZh}
        </span>
      ) : null}
    </div>
  );
});

export const AssistSpreadPreviewMap = React.memo(
  function AssistSpreadPreviewMap({
    spread,
    selectedCards,
    deck,
    soundEnabled,
    onSwapCards,
    onToggleReversed,
    onQuickLookup,
    onFocusCard,
    onPickMoreCards,
  }: AssistSpreadPreviewMapProps) {
    const { locale } = useUranai();
    const localizedSpread = useMemo(
      () => localizeSpread(spread, locale),
      [spread, locale]
    );
    const [collapsed, setCollapsed] = useState(false);
    const [selection, setSelection] = useState<SelectionState | null>(null);
    const [swapFeedback, setSwapFeedback] = useState<SwapFeedbackState | null>(
      null
    );
    const swapTimerRef = useRef<number | null>(null);

    useEffect(() => {
      return () => {
        if (swapTimerRef.current !== null) {
          window.clearTimeout(swapTimerRef.current);
          swapTimerRef.current = null;
        }
      };
    }, []);

    const layout = useMemo(
      () => getSpreadLayoutPreset(localizedSpread),
      [localizedSpread]
    );

    const mappedSlots = useMemo(
      () =>
        localizedSpread.slots.map((slot) => ({
          slot,
          ...layout.mapCoord(slot),
        })),
      [layout, localizedSpread.slots]
    );

    const resolvedCards = useMemo(
      () => selectedCards.map((entry) => getCardById(entry.cardId)),
      [selectedCards]
    );

    const filledMainCount = Math.min(
      selectedCards.length,
      localizedSpread.cardCount
    );
    const isComplete = filledMainCount >= localizedSpread.cardCount;

    const showSlotChipStrip = useMemo(
      () =>
        localizedSpread.cardCount >= 6 ||
        localizedSpread.slots.some((slot) => Boolean(slot.rotation)),
      [localizedSpread.cardCount, localizedSpread.slots]
    );

    const extraCards = useMemo(() => {
      if (selectedCards.length <= localizedSpread.cardCount) return [];
      const list: Array<{
        index: number;
        entry: AssistSelectedCard;
        card: TarotCard;
      }> = [];
      for (let i = localizedSpread.cardCount; i < selectedCards.length; i++) {
        const entry = selectedCards[i];
        const card = resolvedCards[i];
        if (entry && card) {
          list.push({ index: i, entry, card });
        }
      }
      return list;
    }, [resolvedCards, selectedCards, localizedSpread.cardCount]);

    // Derive validated selection without extra effect renders
    const selectedSlotIndex = useMemo(() => {
      if (!selection || selection.spreadId !== localizedSpread.id) {
        return null;
      }
      if (selection.uid !== undefined) {
        const entry = selectedCards[selection.index];
        return entry && entry.uid === selection.uid ? selection.index : null;
      }
      // Empty main slot selection
      return selection.index >= selectedCards.length &&
        selection.index < localizedSpread.slots.length
        ? selection.index
        : null;
    }, [
      selectedCards,
      selection,
      localizedSpread.id,
      localizedSpread.slots.length,
    ]);

    const activeSwapFeedback =
      swapFeedback && swapFeedback.spreadId === localizedSpread.id
        ? swapFeedback
        : null;

    const hasFilledSelection =
      selectedSlotIndex !== null && selectedSlotIndex < selectedCards.length;

    const clearSwapFeedback = useCallback(() => {
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }
      setSwapFeedback(null);
    }, []);

    const handleSlotClick = useCallback(
      (idx: number) => {
        const clickedEntry = selectedCards[idx];
        const clickedCard = resolvedCards[idx];
        const isClickedFilled = Boolean(clickedEntry && clickedCard);

        // Clicking an empty slot outside filled cards inspects that empty slot
        if (!isClickedFilled) {
          clearSwapFeedback();
          soundEngine.playHoverTick(soundEnabled);
          if (selectedSlotIndex === idx) {
            setSelection(null);
          } else if (idx < localizedSpread.slots.length) {
            setSelection({ spreadId: localizedSpread.id, index: idx });
          }
          return;
        }

        // Clicking the currently selected filled slot deselects it
        if (selectedSlotIndex === idx) {
          clearSwapFeedback();
          soundEngine.playHoverTick(soundEnabled);
          setSelection(null);
          return;
        }

        // If another filled slot is currently selected, perform 2-tap swap
        if (
          selectedSlotIndex !== null &&
          selectedSlotIndex < selectedCards.length &&
          selectedSlotIndex !== idx
        ) {
          const fromIdx = selectedSlotIndex;
          const labelA = getDisplaySlotLabel(localizedSpread, fromIdx, locale);
          const labelB = getDisplaySlotLabel(localizedSpread, idx, locale);

          onSwapCards(fromIdx, idx);
          setSelection(null);

          if (swapTimerRef.current !== null) {
            window.clearTimeout(swapTimerRef.current);
          }
          setSwapFeedback({
            spreadId: localizedSpread.id,
            pair: [fromIdx, idx],
            message: tr(
              locale,
              `已互换「${labelA}」与「${labelB}」`,
              `Swapped "${labelA}" and "${labelB}"`,
              `「${labelA}」と「${labelB}」を入れ替えました`
            ),
          });
          swapTimerRef.current = window.setTimeout(() => {
            setSwapFeedback(null);
            swapTimerRef.current = null;
          }, 1400);
          return;
        }

        // Otherwise select this filled slot
        clearSwapFeedback();
        soundEngine.playHoverTick(soundEnabled);
        setSelection({
          spreadId: localizedSpread.id,
          index: idx,
          uid: clickedEntry.uid,
        });
      },
      [
        clearSwapFeedback,
        locale,
        localizedSpread,
        onSwapCards,
        resolvedCards,
        selectedCards,
        selectedSlotIndex,
        soundEnabled,
      ]
    );

    const handleToggleCollapse = useCallback(() => {
      soundEngine.playHoverTick(soundEnabled);
      setCollapsed((prev) => !prev);
    }, [soundEnabled]);

    const handleClearSelection = useCallback(() => {
      soundEngine.playHoverTick(soundEnabled);
      setSelection(null);
    }, [soundEnabled]);

    const selectedFilledInfo = useMemo(() => {
      if (selectedSlotIndex === null || selectedSlotIndex >= selectedCards.length) {
        return null;
      }
      const entry = selectedCards[selectedSlotIndex];
      const card = resolvedCards[selectedSlotIndex];
      if (!entry || !card) return null;
      return {
        index: selectedSlotIndex,
        entry,
        card,
        displayName: getCardDisplayName(card, locale),
        slotLabel: getDisplaySlotLabel(localizedSpread, selectedSlotIndex, locale),
      };
    }, [locale, localizedSpread, resolvedCards, selectedCards, selectedSlotIndex]);

    const selectedEmptySlot = useMemo(() => {
      if (selectedSlotIndex === null || selectedSlotIndex < selectedCards.length) {
        return null;
      }
      return localizedSpread.slots[selectedSlotIndex] ?? null;
    }, [localizedSpread.slots, selectedCards.length, selectedSlotIndex]);

    const swappedSet = useMemo(() => {
      if (!activeSwapFeedback) return null;
      return new Set<number>(activeSwapFeedback.pair);
    }, [activeSwapFeedback]);

    return (
      <div className="rounded-2xl border border-[var(--border-accent)]/55 bg-[var(--bg-base)]/55 p-3 sm:p-3.5">
        {/* Compact Header Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <LayoutGrid
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
            />
            <span className="font-display truncate text-xs font-semibold tracking-wide text-[var(--text-primary)] sm:text-[13px]">
              {tr(
                locale,
                `牌阵位置预览 · ${localizedSpread.nameZh}`,
                `Spread Map · ${localizedSpread.nameZh}`,
                `スプレッド配置図・${localizedSpread.nameZh}`
              )}
            </span>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] leading-none font-semibold ${
                isComplete
                  ? "border-emerald-400/45 bg-emerald-500/12 text-emerald-300 [[data-light=true]_&]:border-emerald-700/35 [[data-light=true]_&]:bg-emerald-600/12 [[data-light=true]_&]:text-emerald-800"
                  : "border-[var(--border-accent)]/45 bg-[var(--accent-soft)] text-[var(--accent-strong)]"
              }`}
            >
              {filledMainCount}/{localizedSpread.cardCount}
            </span>
          </div>

          <button
            type="button"
            aria-expanded={!collapsed}
            onClick={handleToggleCollapse}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
          >
            <span>
              {collapsed
                ? tr(locale, "展开", "Show", "展開")
                : tr(locale, "收起", "Hide", "折りたたむ")}
            </span>
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {!collapsed ? (
          <>
            {/* Tabletop 2D Spatial Preview Stage */}
            <div
              role="region"
              aria-label={tr(
                locale,
                `${localizedSpread.nameZh} 牌阵位置图`,
                `${localizedSpread.nameZh} spread map`,
                `${localizedSpread.nameZh} スプレッド配置図`
              )}
              className={`relative mt-2.5 w-full overflow-hidden rounded-xl border border-[var(--border-accent)]/35 bg-[var(--bg-surface)]/65 ${layout.stageHeightClass}`}
            >
              {/* Faint inner altar hairline frame & crosslines (pure flat CSS) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-lg border border-[var(--border-accent)]/18"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-[var(--border-accent)]/14"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-[var(--border-accent)]/14"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--border-accent)]/16 sm:h-32 sm:w-32"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 text-[8px] text-[var(--accent)] opacity-35"
              >
                ✦
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-2.5 text-[8px] text-[var(--accent)] opacity-35"
              >
                ✦
              </span>

              {/* Positioned Spread Slots */}
              {mappedSlots.map(({ slot, xPct, yPct }) => {
                const entry = selectedCards[slot.index];
                const card = resolvedCards[slot.index];
                const isFilled = Boolean(entry && card);
                const isSelected = selectedSlotIndex === slot.index;
                const isSwapTarget =
                  hasFilledSelection && isFilled && !isSelected;
                const isJustSwapped = swappedSet?.has(slot.index) ?? false;

                return (
                  <MiniSpreadSlotTile
                    key={`${localizedSpread.id}-${slot.index}`}
                    slot={slot}
                    locale={locale}
                    xPct={xPct}
                    yPct={yPct}
                    cardWidthClass={layout.cardWidthClass}
                    isTiny={layout.isTiny}
                    hideBelowLabelOnMobile={layout.hideBelowLabelOnMobile}
                    deck={deck}
                    entry={entry}
                    card={card}
                    isSelected={isSelected}
                    isSwapTarget={isSwapTarget}
                    isJustSwapped={isJustSwapped}
                    onSlotClick={handleSlotClick}
                  />
                );
              })}
            </div>

            {/* Numbered Slot Quick-Select Strip for 6+ / overlapping spreads */}
            {showSlotChipStrip ? (
              <div
                aria-label={tr(
                  locale,
                  "牌位快捷点选条",
                  "Quick slot selector",
                  "スロット選択バー"
                )}
                className="mt-2 flex flex-wrap items-center gap-1.5"
              >
                {localizedSpread.slots.map((slot) => {
                  const entry = selectedCards[slot.index];
                  const card = resolvedCards[slot.index];
                  const isFilled = Boolean(entry && card);
                  const isSelected = selectedSlotIndex === slot.index;
                  const isSwapTarget =
                    hasFilledSelection && isFilled && !isSelected;
                  const isJustSwapped = swappedSet?.has(slot.index) ?? false;
                  const cardName = card ? getCardDisplayName(card, locale) : "";

                  const chipStateClass = isJustSwapped
                    ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-300 [[data-light=true]_&]:border-emerald-700/45 [[data-light=true]_&]:bg-emerald-600/12 [[data-light=true]_&]:text-emerald-800"
                    : isSelected
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : isSwapTarget
                        ? "border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--text-primary)] hover:border-[var(--accent)]"
                        : isFilled
                          ? "border-[var(--border-accent)]/45 bg-[var(--bg-surface)]/85 text-[var(--text-primary)] hover:border-[var(--accent)]/80"
                          : "border-dashed border-[var(--border-subtle)] bg-[var(--bg-base)]/40 text-[var(--text-muted)] hover:border-[var(--border-accent)]/70 hover:text-[var(--text-secondary)]";

                  return (
                    <button
                      key={`chip-${localizedSpread.id}-${slot.index}`}
                      type="button"
                      onClick={() => handleSlotClick(slot.index)}
                      aria-pressed={isSelected}
                      title={
                        isFilled && entry && card
                          ? tr(
                              locale,
                              `${slot.index + 1}. ${slot.labelZh}：${cardName}（${
                                entry.reversed ? "逆位" : "正位"
                              }）`,
                              `${slot.index + 1}. ${slot.labelZh}: ${cardName} (${
                                entry.reversed ? "Reversed" : "Upright"
                              })`,
                              `${slot.index + 1}. ${slot.labelZh}：${cardName}（${
                                entry.reversed ? "逆位置" : "正位置"
                              }）`
                            )
                          : tr(
                              locale,
                              `${slot.index + 1}. ${slot.labelZh}（待录入）`,
                              `${slot.index + 1}. ${slot.labelZh} (Empty)`,
                              `${slot.index + 1}. ${slot.labelZh}（未登録）`
                            )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] leading-none font-medium transition-colors sm:text-[11px] ${chipStateClass}`}
                    >
                      <span
                        className={`font-display font-semibold ${
                          isSelected
                            ? "text-[var(--accent-contrast)]"
                            : isFilled
                              ? "text-[var(--accent-strong)]"
                              : "text-[var(--text-muted)]"
                        }`}
                      >
                        {slot.index + 1}
                      </span>
                      <span>{slot.labelZh}</span>
                      {isFilled && entry?.reversed ? (
                        <span
                          className={`rounded px-0.5 text-[8px] leading-tight font-semibold ${
                            isSelected
                              ? "bg-black/20 text-[var(--accent-contrast)]"
                              : "bg-rose-500/20 text-rose-300 [[data-light=true]_&]:bg-rose-600/15 [[data-light=true]_&]:text-rose-700"
                          }`}
                        >
                          {tr(locale, "逆", "R", "逆")}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Extra Cards Strip when selectedCards exceeds spread.cardCount */}
            {extraCards.length > 0 ? (
              <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 px-2.5 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-medium text-[var(--text-secondary)] sm:text-[11px]">
                    {tr(
                      locale,
                      "补牌区（可点选互换进牌阵）",
                      "Bonus Cards (tap to swap into spread)",
                      "補足カード（タップでスプレッドと入替）"
                    )}
                  </span>
                  {extraCards.map(({ index, entry, card }) => {
                    const isSelected = selectedSlotIndex === index;
                    const isSwapTarget = hasFilledSelection && !isSelected;
                    const isJustSwapped = swappedSet?.has(index) ?? false;
                    const cardName = getCardDisplayName(card, locale);

                    const extraStateClass = isJustSwapped
                      ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-300 [[data-light=true]_&]:border-emerald-700/45 [[data-light=true]_&]:bg-emerald-600/12 [[data-light=true]_&]:text-emerald-800"
                      : isSelected
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                        : isSwapTarget
                          ? "border-[var(--accent)]/65 bg-[var(--accent-soft)] text-[var(--text-primary)] hover:border-[var(--accent)]"
                          : "border-[var(--border-accent)]/45 bg-[var(--bg-base)]/65 text-[var(--text-primary)] hover:border-[var(--accent)]/80";

                    return (
                      <button
                        key={entry.uid}
                        type="button"
                        onClick={() => handleSlotClick(index)}
                        aria-pressed={isSelected}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors ${extraStateClass}`}
                      >
                        <span
                          className={
                            isSelected
                              ? "opacity-90"
                              : "font-semibold text-[var(--accent)]"
                          }
                        >
                          #{index + 1}
                        </span>
                        <span>{cardName}</span>
                        {entry.reversed ? (
                          <span
                            className={`text-[9px] font-semibold ${
                              isSelected
                                ? "opacity-90"
                                : "text-rose-300 [[data-light=true]_&]:text-rose-700"
                            }`}
                          >
                            {tr(locale, "逆", "R", "逆")}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Contextual Action / Hint Bar */}
            {activeSwapFeedback ? (
              <div
                role="status"
                aria-live="polite"
                className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/12 px-2.5 py-2 text-[11px] font-medium text-emerald-300 sm:text-xs [[data-light=true]_&]:border-emerald-700/35 [[data-light=true]_&]:bg-emerald-600/12 [[data-light=true]_&]:text-emerald-800"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{activeSwapFeedback.message}</span>
              </div>
            ) : selectedFilledInfo ? (
              <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[var(--border-accent)]/60 bg-[var(--accent-soft)]/55 px-2.5 py-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 text-[11px] leading-snug text-[var(--text-primary)] sm:text-xs">
                  <span className="font-semibold text-[var(--accent-strong)]">
                    [{selectedFilledInfo.slotLabel}]
                  </span>{" "}
                  <span className="font-medium">
                    {tr(
                      locale,
                      `${selectedFilledInfo.displayName}（${
                        selectedFilledInfo.entry.reversed ? "逆位" : "正位"
                      }）`,
                      `${selectedFilledInfo.displayName} (${
                        selectedFilledInfo.entry.reversed ? "Reversed" : "Upright"
                      })`,
                      `${selectedFilledInfo.displayName}（${
                        selectedFilledInfo.entry.reversed ? "逆位置" : "正位置"
                      }）`
                    )}
                  </span>
                  {selectedCards.length >= 2 ? (
                    <span className="text-[var(--text-secondary)]">
                      {tr(
                        locale,
                        " · 点击另一牌位互换",
                        " · tap another slot to swap",
                        " ・別のスロットをタップして入替"
                      )}
                    </span>
                  ) : null}
                </p>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleReversed(selectedFilledInfo.entry.uid)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-accent)]/50 bg-[var(--bg-surface)]/85 px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-strong)]"
                  >
                    <RotateCw className="h-3 w-3" />
                    <span>{tr(locale, "翻正/逆", "Flip", "正逆反転")}</span>
                  </button>

                  {onFocusCard ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playHoverTick(soundEnabled);
                        onFocusCard(selectedFilledInfo.entry.uid);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                    >
                      <LocateFixed className="h-3 w-3" />
                      <span>{tr(locale, "定位", "Locate", "移動")}</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playHoverTick(soundEnabled);
                      onQuickLookup(
                        selectedFilledInfo.card,
                        selectedFilledInfo.entry.reversed,
                        selectedFilledInfo.entry.uid,
                        selectedFilledInfo.slotLabel
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>{tr(locale, "速查", "Lookup", "辞典")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)]/60 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3 w-3" />
                    <span>{tr(locale, "取消", "Cancel", "キャンセル")}</span>
                  </button>
                </div>
              </div>
            ) : selectedEmptySlot ? (
              <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[var(--border-accent)]/45 bg-[var(--bg-surface)]/80 px-2.5 py-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 text-[11px] leading-relaxed text-[var(--text-secondary)] sm:text-xs">
                  <span className="font-semibold text-[var(--accent-strong)]">
                    [{selectedEmptySlot.index + 1}. {selectedEmptySlot.labelZh}]
                  </span>{" "}
                  {tr(
                    locale,
                    `待录入 · ${selectedEmptySlot.description}`,
                    `Empty · ${selectedEmptySlot.description}`,
                    `未登録・${selectedEmptySlot.description}`
                  )}
                </p>

                <div className="flex shrink-0 items-center gap-1.5">
                  {onPickMoreCards ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playHoverTick(soundEnabled);
                        onPickMoreCards();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{tr(locale, "去选牌", "Pick Card", "カードを選ぶ")}</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)]/60 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3 w-3" />
                    <span>{tr(locale, "关闭", "Close", "閉じる")}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                {selectedCards.length >= 2 ? (
                  <>
                    <ArrowLeftRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                    />
                    <span>
                      {tr(
                        locale,
                        "点击任意牌位后，再点另一牌位即可直接互换位置",
                        "Tap any slot, then tap another slot to swap their positions.",
                        "任意のスロットをタップし、別のスロットをタップすると配置を入れ替えられます。"
                      )}
                    </span>
                  </>
                ) : selectedCards.length === 1 ? (
                  <span>
                    {tr(
                      locale,
                      "点击牌面可快速翻正/逆或速查；继续录入更多牌后可点选互换位置",
                      "Tap the card to flip or look up; add more cards to swap positions.",
                      "カードをタップで正逆反転や辞典表示。さらにカードを追加すると入替できます。"
                    )}
                  </span>
                ) : (
                  <span>
                    {tr(
                      locale,
                      "点击上方任意虚线牌位可查看牌位含义，选入实体牌后将按此位置排布",
                      "Tap any dashed slot above to view its meaning; logged cards fill slots in order.",
                      "上の点線スロットをタップすると意味を確認できます。カードを選ぶと順に配置されます。"
                    )}
                  </span>
                )}
              </div>
            )}
          </>
        ) : null}
      </div>
    );
  }
);

AssistSpreadPreviewMap.displayName = "AssistSpreadPreviewMap";
