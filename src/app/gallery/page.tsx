"use client";

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, Sparkles, Layers, Eye, Check, Plus } from "lucide-react";
import { useUranai } from "@/context/UranaiProvider";
import { TAROT_CARDS } from "@/data/tarot-cards";
import {
  MUCHA_AVAILABLE_SLUGS,
  getCardImagePath,
  getCardThumbPath,
  getDeckBackImagePath,
} from "@/data/decks";
import {
  getCardDisplayName,
  getCardSecondaryName,
  localizeCard,
  localizeDeck,
  localizeSuitShort,
  tr,
  type Locale,
} from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import { CardInspectorModal } from "@/components/tarot/CardInspectorModal";
import { CustomStudioModal } from "@/components/custom/CustomStudioModal";
import type { DeckDefinition, SuitType, TarotCard } from "@/types/tarot";

type SuitFilter = "all" | SuitType;

const SUIT_FILTER_DEFS: Array<{ id: SuitFilter; count: number }> = [
  { id: "all", count: 78 },
  { id: "major", count: 22 },
  { id: "wands", count: 14 },
  { id: "cups", count: 14 },
  { id: "swords", count: 14 },
  { id: "pentacles", count: 14 },
];

const SUIT_SYMBOLS: Record<SuitType, string> = {
  major: "✦",
  wands: "🜂",
  cups: "🜄",
  swords: "🜁",
  pentacles: "🜃",
};

interface GalleryCardTileProps {
  card: TarotCard;
  locale: Locale;
  deck: DeckDefinition;
  eager: boolean;
  onSelect: (card: TarotCard) => void;
}

const GalleryCardTile = memo(function GalleryCardTile({
  card,
  locale,
  deck,
  eager,
  onSelect,
}: GalleryCardTileProps) {
  const thumbSrc = getCardThumbPath(deck.id, card.slug);
  const fullSrc = getCardImagePath(deck.id, card.slug);
  const [stage, setStage] = useState<"thumb" | "full" | "retry" | "crest">(
    () => (thumbSrc ? "thumb" : fullSrc ? "full" : "crest")
  );
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const isBlobOrDataUrl = (url: string | null) =>
    Boolean(url && (url.startsWith("blob:") || url.startsWith("data:")));

  const activeSrc =
    stage === "thumb"
      ? thumbSrc
      : stage === "full"
        ? fullSrc
        : stage === "retry" && fullSrc
          ? isBlobOrDataUrl(fullSrc)
            ? fullSrc
            : `${fullSrc}?r=1`
          : null;

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [activeSrc]);

  const handleError = () => {
    setLoaded(false);
    if (stage === "thumb" && fullSrc && fullSrc !== thumbSrc) {
      setStage("full");
    } else if (stage === "full" && fullSrc && !isBlobOrDataUrl(fullSrc)) {
      setStage("retry");
    } else {
      setStage("crest");
    }
  };

  const isMuchaPublished =
    deck.id === "mucha-hamster" && MUCHA_AVAILABLE_SLUGS.has(card.slug);
  const isCustomFace =
    Boolean(deck.isCustom) &&
    Boolean(deck.availableSlugs?.includes(card.slug));
  const suitSymbol = SUIT_SYMBOLS[card.suit];
  const displayName = getCardDisplayName(card, locale);
  const secondaryName = getCardSecondaryName(card, locale);

  return (
    <button
      type="button"
      onClick={() => onSelect(card)}
      className="uranai-pill-solid group relative flex flex-col overflow-hidden rounded-2xl p-2 text-left transition duration-300 hover:-translate-y-1 hover:border-[var(--border-accent)] hover:shadow-[0_14px_34px_rgba(0,0,0,0.35)] active:scale-[0.98]"
    >
      {/* Fluid Card Frame (uses 350w/360w WebP thumbnail to keep iOS Safari VRAM ~80% lower) */}
      <div
        className={`relative ${deck.aspectClass} w-full overflow-hidden rounded-xl border border-[var(--border-accent)] bg-[#14111c] shadow-inner`}
        style={
          deck.aspectRatio
            ? { aspectRatio: String(deck.aspectRatio) }
            : undefined
        }
      >
        {activeSrc ? (
          <>
            {/* Subtle gilded skeleton shimmer shown until decoded */}
            {!loaded && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-gradient-to-b from-[#1f1a2d] via-[#151220] to-[#0e0c16] text-center"
              >
                <span className="font-display text-lg text-[var(--accent)]/55 animate-pulse">
                  {suitSymbol}
                </span>
                <span className="font-display px-2 text-[10px] tracking-[0.18em] text-[var(--text-muted)]">
                  {displayName}
                </span>
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={activeSrc}
              ref={imgRef}
              src={activeSrc}
              alt={displayName}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              onLoad={() => setLoaded(true)}
              onError={handleError}
              className={`h-full w-full object-cover transition-all duration-300 group-hover:scale-[1.04] ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        ) : (
          /* Gilded crest fallback */
          <div className="relative flex h-full w-full flex-col items-center justify-between bg-gradient-to-b from-[#261d14] via-[#17120e] to-[#0f0c0a] p-3 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#d4af37]/35"
            />
            <span className="font-display text-[10px] tracking-[0.22em] text-[#e7ca7b]/85">
              {card.romanNumeral ?? String(card.number)}
            </span>
            <div className="flex flex-col items-center gap-1.5 px-1">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/45 bg-[#d4af37]/10 text-base text-[#f0d27a]">
                {suitSymbol}
              </span>
              <span className="font-display text-sm font-semibold tracking-wider text-[#f7ebd2]">
                {displayName}
              </span>
              <span className="line-clamp-1 text-[9px] tracking-[0.14em] text-[#d4af37]/75 uppercase">
                {secondaryName}
              </span>
            </div>
            <span className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2 py-0.5 text-[9px] text-[#e7ca7b]/85">
              {tr(locale, "点击查看 3D 卡面", "Tap for 3D View", "タップして3D鑑賞")}
            </span>
          </div>
        )}

        {/* Subtle diagonal specular sheen on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Published Mucha / Custom Artwork Badge (solid translucent fill — zero per-card backdrop-filter) */}
        {isMuchaPublished && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full border border-[#f0d27a]/65 bg-black/78 px-2 py-0.5 text-[9px] font-medium text-[#f5df94]">
            {tr(locale, "✦ 高清原画", "✦ HD Art", "✦ 高画質原画")}
          </span>
        )}
        {isCustomFace && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full border border-[#f0d27a]/65 bg-black/78 px-2 py-0.5 text-[9px] font-medium text-[#f5df94]">
            {tr(locale, "✦ 自定义", "✦ Custom", "✦ カスタム")}
          </span>
        )}
      </div>

      {/* Card Caption */}
      <div className="mt-2.5 flex items-baseline justify-between gap-1 px-1 pb-0.5">
        <div className="min-w-0">
          <div className="font-display truncate text-sm font-semibold text-[var(--text-primary)]">
            {displayName}
          </div>
          <div className="truncate text-[10px] tracking-wide text-[var(--text-muted)]">
            {secondaryName}
          </div>
        </div>
        <span className="font-display shrink-0 text-[11px] font-medium text-[var(--accent)]">
          {card.romanNumeral ?? String(card.number)}
        </span>
      </div>
    </button>
  );
});

export default function GalleryPage() {
  const { locale, deck, allDecks, theme, prefs, setDeckId } = useUranai();

  const [suitFilter, setSuitFilter] = useState<SuitFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyMuchaPublished, setOnlyMuchaPublished] = useState(false);
  const [selectedCard, setSelectedCard] = useState<TarotCard | null>(null);
  const [showBackModal, setShowBackModal] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);

  const deckBackImage = deck.backImage || getDeckBackImagePath(deck.id);

  const localizedDecks = useMemo(
    () => allDecks.map((d) => localizeDeck(d, locale)),
    [allDecks, locale]
  );
  const localizedActiveDeck = useMemo(
    () => localizeDeck(deck, locale),
    [deck, locale]
  );

  const handleSelectCard = useCallback(
    (picked: TarotCard) => {
      soundEngine.playHoverTick(prefs.soundEnabled);
      setSelectedCard(picked);
    },
    [prefs.soundEnabled]
  );

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TAROT_CARDS.filter((card) => {
      if (suitFilter !== "all" && card.suit !== suitFilter) return false;
      if (
        deck.id === "mucha-hamster" &&
        onlyMuchaPublished &&
        !MUCHA_AVAILABLE_SLUGS.has(card.slug)
      ) {
        return false;
      }
      if (!q) return true;

      const locCard = localizeCard(card, locale);
      const jaCard = locale === "ja" ? locCard : localizeCard(card, "ja");
      const enCard = locale === "en" ? locCard : localizeCard(card, "en");

      return (
        card.nameZh.toLowerCase().includes(q) ||
        card.nameEn.toLowerCase().includes(q) ||
        jaCard.nameZh.toLowerCase().includes(q) ||
        locCard.nameZh.toLowerCase().includes(q) ||
        card.element.toLowerCase().includes(q) ||
        enCard.element.toLowerCase().includes(q) ||
        jaCard.element.toLowerCase().includes(q) ||
        card.astrology.toLowerCase().includes(q) ||
        locCard.astrology.toLowerCase().includes(q) ||
        card.keywordsUpright.some((kw) => kw.toLowerCase().includes(q)) ||
        card.keywordsReversed.some((kw) => kw.toLowerCase().includes(q)) ||
        locCard.keywordsUpright.some((kw) => kw.toLowerCase().includes(q)) ||
        locCard.keywordsReversed.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [deck.id, locale, onlyMuchaPublished, searchQuery, suitFilter]);

  return (
    <div className="space-y-5">
      {/* Gallery Showcase Header */}
      <header className="space-y-1.5">
        <p className="font-display text-xs tracking-[0.26em] text-[var(--accent)] uppercase">
          Arcana Gallery
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-wide text-[var(--text-primary)] sm:text-3xl">
          {tr(locale, "塔罗卡面鉴赏馆", "Arcana Card Gallery", "タロットカード図鑑")}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {tr(
            locale,
            "珍藏全套 78 张大、小阿卡纳象征图谱，点击任意牌面进入 3D 追光与正逆位全解。",
            "Explore all 78 Major & Minor Arcana artworks. Tap any card for 3D specular inspection and full upright & reversed meanings.",
            "大アルカナ・小アルカナ全78枚の象徴図譜を収録。カードをタップすると3D鑑賞と正逆両面の詳しい解説をご覧いただけます。"
          )}
        </p>
      </header>

      {/* Prominent Deck Switcher Tabs */}
      <section className="uranai-glass gold-shimmer-border rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {tr(
              locale,
              `共 ${localizedDecks.length} 套可选卡组`,
              `${localizedDecks.length} Available Decks`,
              `全${localizedDecks.length}デッキ`
            )}
          </span>
          <button
            type="button"
            data-testid="gallery-upload-custom-deck"
            onClick={() => {
              soundEngine.playHoverTick(prefs.soundEnabled);
              setStudioOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            {tr(locale, "上传自定义卡组", "Upload Custom Deck", "カスタムデッキを追加")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {localizedDecks.map((item) => {
            const active = item.id === deck.id;
            const isMucha = item.id === "mucha-hamster";
            const customCoverage = item.availableSlugs?.length ?? 0;
            const tabLabel = item.isCustom
              ? item.nameZh
              : isMucha
                ? tr(
                    locale,
                    `${item.nameZh} · ${MUCHA_AVAILABLE_SLUGS.size}/78 高清原画 + 专属牌背`,
                    `${item.nameZh} · ${MUCHA_AVAILABLE_SLUGS.size}/78 HD Art + Custom Back`,
                    `${item.nameZh}・${MUCHA_AVAILABLE_SLUGS.size}/78 高画質原画＋専用裏面`
                  )
                : tr(
                    locale,
                    `${item.nameZh} · 78/78`,
                    `${item.nameZh} · 78/78`,
                    `${item.nameZh}・78/78`
                  );

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip(prefs.soundEnabled);
                  setDeckId(item.id);
                  if (!isMucha) setOnlyMuchaPublished(false);
                }}
                className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition active:scale-[0.99] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_24px_var(--cloth-glow)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-accent)]"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Layers className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {tabLabel}
                    </span>
                    {item.isCustom && (
                      <>
                        <span className="rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/20 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-strong)]">
                          {tr(locale, "自定义", "Custom", "カスタム")}
                        </span>
                        <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--accent-strong)]">
                          {customCoverage}/78
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.subtitle}
                  </p>
                </div>
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Deck Artistry Description & Exclusive Back Preview */}
        <div className="mt-3.5 flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {localizedActiveDeck.nameZh}
              </span>
              {localizedActiveDeck.isCustom && (
                <span className="rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/20 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-strong)]">
                  {tr(locale, "自定义", "Custom", "カスタム")} ·{" "}
                  {localizedActiveDeck.availableSlugs?.length ?? 0}/78
                </span>
              )}
              <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-strong)]">
                {localizedActiveDeck.badge}
              </span>
              {locale !== "en" && !localizedActiveDeck.isCustom && (
                <span className="text-xs text-[var(--text-muted)]">
                  {localizedActiveDeck.nameEn}
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {localizedActiveDeck.description}
            </p>
          </div>

          {(deck.id === "mucha-hamster" || Boolean(deckBackImage)) && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {deck.id === "mucha-hamster" && (
                <button
                  type="button"
                  onClick={() => setOnlyMuchaPublished((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    onlyMuchaPublished
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {onlyMuchaPublished
                    ? tr(locale, "显示全部 78 张", "Show All 78", "全78枚を表示")
                    : tr(
                        locale,
                        `仅看已实装原画 (${MUCHA_AVAILABLE_SLUGS.size})`,
                        `Published Art Only (${MUCHA_AVAILABLE_SLUGS.size})`,
                        `実装済み原画のみ (${MUCHA_AVAILABLE_SLUGS.size})`
                      )}
                </button>
              )}
              {deckBackImage && (
                <button
                  type="button"
                  onClick={() => setShowBackModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                >
                  <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {tr(locale, "鉴赏专属牌背", "Inspect Card Back", "専用裏面を見る")}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Search & Horizontal Suit Filter Pills */}
      <section className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              locale,
              "搜索牌名（如 愚者 / The Moon）、元素或正逆位关键词…",
              "Search card name (e.g. The Moon), element, or keywords…",
              "カード名（例：月 / The Moon）・元素・キーワードを検索…"
            )}
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass)] py-2.5 pr-4 pl-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] backdrop-blur-md focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {SUIT_FILTER_DEFS.map((item) => {
            const active = suitFilter === item.id;
            const label =
              item.id === "all"
                ? tr(locale, "全部", "All", "すべて")
                : localizeSuitShort(item.id, locale);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playHoverTick(prefs.soundEnabled);
                  setSuitFilter(item.id);
                }}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition active:scale-95 ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] shadow-[0_4px_16px_var(--cloth-glow)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-glass)] text-[var(--text-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                }`}
              >
                {label}
                <span className="ml-1 opacity-75">{item.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Smooth 60fps Tactile Card Gallery Grid */}
      {filteredCards.length === 0 ? (
        <div className="uranai-glass rounded-3xl px-6 py-12 text-center">
          <p className="font-display text-base font-semibold text-[var(--text-primary)]">
            {tr(
              locale,
              "未找到符合条件的塔罗牌",
              "No matching tarot cards found",
              "条件に一致するカードが見つかりません"
            )}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {tr(
              locale,
              "请尝试清空关键词或切换其他花色分类。",
              "Try clearing your search or selecting another suit.",
              "キーワードをクリアするか、別のスートに切り替えてみてください。"
            )}
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {filteredCards.map((card, index) => (
            <GalleryCardTile
              key={`${deck.id}-${card.id}`}
              card={card}
              locale={locale}
              deck={deck}
              eager={index < 10}
              onSelect={handleSelectCard}
            />
          ))}
        </section>
      )}

      {/* Full 3D Tilt Card Inspector Modal */}
      <CardInspectorModal
        card={selectedCard}
        reversed={false}
        deckId={deck.id}
        themeId={theme.id}
        gyroEnabled={prefs.gyroEnabled}
        soundEnabled={prefs.soundEnabled}
        onDeckChange={setDeckId}
        onClose={() => setSelectedCard(null)}
      />

      {/* Exclusive Deck Back Preview Lightbox */}
      {showBackModal && deckBackImage && (
        <div
          onClick={() => setShowBackModal(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="uranai-glass-strong flex max-w-xs flex-col items-center rounded-3xl p-5 text-center"
          >
            <div
              className={`${deck.aspectClass} w-64 overflow-hidden rounded-2xl border border-[var(--accent)] shadow-[0_20px_50px_rgba(0,0,0,0.6)]`}
              style={
                deck.aspectRatio
                  ? { aspectRatio: String(deck.aspectRatio) }
                  : undefined
              }
            >
              <img
                src={deckBackImage}
                alt={`${localizedActiveDeck.nameZh} ${tr(
                  locale,
                  "专属牌背",
                  "Custom Card Back",
                  "専用裏面"
                )}`}
                className="h-full w-full object-cover"
              />
            </div>
            <h3 className="font-display mt-4 text-base font-semibold text-[var(--text-primary)]">
              {deck.id === "mucha-hamster"
                ? tr(
                    locale,
                    "穆夏仓鼠塔罗 · 专属烫金牌背",
                    "Mucha Hamster · Gilded Card Back",
                    "ミュシャ・ハムスター・専用箔押し裏面"
                  )
                : tr(
                    locale,
                    `${localizedActiveDeck.nameZh} · 专属牌背`,
                    `${localizedActiveDeck.nameZh} · Custom Card Back`,
                    `${localizedActiveDeck.nameZh}・専用裏面`
                  )}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {deck.id === "mucha-hamster"
                ? tr(
                    locale,
                    "新艺术对称花环与双月星盘纹饰，在洗牌与抽牌仪式中全程呈现。",
                    "Art Nouveau botanical wreath and twin-moon astrolabe filigree, featured throughout every shuffle and draw ritual.",
                    "アール・ヌーヴォーの対称花輪と双月アストロラーベ紋様。シャッフルからドローまで儀式を通して彩ります。"
                  )
                : tr(
                    locale,
                    "该自定义卡组包含专属牌背图案，将在洗牌、抽牌扇阵与虚拟桌面中全程呈现。",
                    "This custom deck includes a dedicated card back featured across shuffles, fans, and the virtual tabletop.",
                    "このカスタムデッキには専用裏面が含まれており、シャッフルから卓上展開まで表示されます。"
                  )}
            </p>
            <button
              type="button"
              onClick={() => setShowBackModal(false)}
              className="mt-4 rounded-full bg-[var(--accent)] px-5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
            >
              {tr(locale, "关闭鉴赏", "Close Preview", "閉じる")}
            </button>
          </div>
        </div>
      )}

      <CustomStudioModal
        open={studioOpen}
        initialTab="deck"
        onClose={() => setStudioOpen(false)}
      />
    </div>
  );
}
