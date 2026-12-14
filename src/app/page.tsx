"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  Compass,
  BookOpen,
  ArrowRight,
  RotateCcw,
  Quote,
  Eye,
  Flame,
  Star,
  Tablet,
  ScanSearch,
} from "lucide-react";
import { useUranai } from "@/context/UranaiProvider";
import { TAROT_CARDS, getCardById } from "@/data/tarot-cards";
import {
  formatLocalizedDate,
  getCardDisplayName,
  getCardSecondaryName,
  localizeCard,
  tr,
} from "@/lib/i18n";
import { getLocalDateKey } from "@/lib/storage";
import { soundEngine } from "@/lib/sound";
import { TarotCard3D } from "@/components/tarot/TarotCard3D";
import { CardInspectorModal } from "@/components/tarot/CardInspectorModal";
import { AiInterpretationPanel } from "@/components/reading/AiInterpretationPanel";
import type { Locale, ReadingRecord, TarotCard } from "@/types/tarot";

interface MoonPhaseInfo {
  name: string;
  symbol: string;
  illumination: number;
  poeticNote: string;
}

function getCurrentMoonPhase(
  date: Date = new Date(),
  locale: Locale = "zh"
): MoonPhaseInfo {
  // Reference astronomical new moon: 2000-01-06 18:14 UTC
  const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
  const SYNODIC_MONTH_DAYS = 29.53058867;
  const elapsedDays = (date.getTime() - KNOWN_NEW_MOON_MS) / 86_400_000;
  const cyclePos =
    (((elapsedDays % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) %
      SYNODIC_MONTH_DAYS) /
    SYNODIC_MONTH_DAYS;
  const illumination = Math.round(((1 - Math.cos(cyclePos * 2 * Math.PI)) / 2) * 100);

  if (cyclePos < 0.0625 || cyclePos >= 0.9375) {
    return {
      name: tr(locale, "新月 · 朔", "New Moon", "新月"),
      symbol: "🌑",
      illumination,
      poeticNote: tr(
        locale,
        "万象归零，宜种下崭新心愿",
        "A quiet blank canvas—plant a fresh intention",
        "すべてが静かに始まる刻、新たな願いを宿すとき"
      ),
    };
  }
  if (cyclePos < 0.1875) {
    return {
      name: tr(locale, "蛾眉初升", "Waxing Crescent", "三日月"),
      symbol: "🌒",
      illumination,
      poeticNote: tr(
        locale,
        "微光萌芽，静听直觉第一声回响",
        "First sliver of light—listen to your earliest intuition",
        "ほのかな光が芽吹く刻、直感のささやきに耳を澄ませて"
      ),
    };
  }
  if (cyclePos < 0.3125) {
    return {
      name: tr(locale, "上弦之月", "First Quarter", "上弦の月"),
      symbol: "🌓",
      illumination,
      poeticNote: tr(
        locale,
        "力量渐盈，适合厘清方向与行动",
        "Momentum builds—clarify your direction and take action",
        "力が満ちゆく刻、進む道を見定めて一歩踏み出すとき"
      ),
    };
  }
  if (cyclePos < 0.4375) {
    return {
      name: tr(locale, "盈凸辉光", "Waxing Gibbous", "十三夜月"),
      symbol: "🌔",
      illumination,
      poeticNote: tr(
        locale,
        "能量蓄满前夕，细微调整皆有回音",
        "On the verge of fullness—small refinements resonate deeply",
        "満ちる直前の輝き、細やかな調整が大きな響きを生むとき"
      ),
    };
  }
  if (cyclePos < 0.5625) {
    return {
      name: tr(locale, "满月 · 望", "Full Moon", "満月"),
      symbol: "🌕",
      illumination,
      poeticNote: tr(
        locale,
        "清辉圆满，潜意识讯息尤为明晰",
        "Radiant culmination—subconscious truths shine clearest",
        "清らかな光が満ちる刻、潜在意識からの啓示が鮮明に"
      ),
    };
  }
  if (cyclePos < 0.6875) {
    return {
      name: tr(locale, "亏凸余韵", "Waning Gibbous", "居待月"),
      symbol: "🌖",
      illumination,
      poeticNote: tr(
        locale,
        "收获与分享之时，回望近期领悟",
        "A moment of gratitude—reflect on what has come to light",
        "実りと分かち合いの刻、これまでの気づきを振り返るとき"
      ),
    };
  }
  if (cyclePos < 0.8125) {
    return {
      name: tr(locale, "下弦清辉", "Last Quarter", "下弦の月"),
      symbol: "🌗",
      illumination,
      poeticNote: tr(
        locale,
        "去芜存菁，温柔放下冗余执念",
        "Gentle release—let go of what no longer serves you",
        "余分なものを手放し、心を軽やかに整えるとき"
      ),
    };
  }
  return {
    name: tr(locale, "残月静谧", "Waning Crescent", "有明の月"),
    symbol: "🌘",
    illumination,
    poeticNote: tr(
      locale,
      "向内休养，在静默中沉淀智慧",
      "Turn inward—rest deeply and distill quiet wisdom",
      "内なる静寂に寄り添い、深い叡智を育むとき"
    ),
  };
}

export default function DailyOraclePage() {
  const {
    locale,
    prefs,
    theme,
    deck,
    aiConfig,
    hydrated,
    addReading,
    updateReading,
    getTodayDailyReading,
    setDeckId,
  } = useUranai();

  const [nowDate] = useState<Date>(() => new Date());
  const [redrawPending, setRedrawPending] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);

  const moonPhase = useMemo(
    () => getCurrentMoonPhase(nowDate, locale),
    [locale, nowDate]
  );
  const formattedDate = useMemo(
    () => formatLocalizedDate(nowDate, locale),
    [locale, nowDate]
  );

  const savedTodayReading = hydrated ? getTodayDailyReading() : undefined;
  const activeReading: ReadingRecord | undefined = redrawPending
    ? undefined
    : savedTodayReading;

  const drawnItem = activeReading?.cards[0];
  const rawDrawnCard: TarotCard | undefined = drawnItem
    ? getCardById(drawnItem.cardId)
    : undefined;
  const drawnCard = useMemo(
    () => (rawDrawnCard ? localizeCard(rawDrawnCard, locale) : undefined),
    [locale, rawDrawnCard]
  );
  const cardDisplayName = useMemo(
    () => (rawDrawnCard ? getCardDisplayName(rawDrawnCard, locale) : ""),
    [locale, rawDrawnCard]
  );
  const cardSecondaryName = useMemo(
    () => (rawDrawnCard ? getCardSecondaryName(rawDrawnCard, locale) : ""),
    [locale, rawDrawnCard]
  );

  const isRevealed = Boolean(activeReading && drawnItem && drawnCard);

  const handleDrawDailyCard = () => {
    const randomIndex = Math.floor(Math.random() * TAROT_CARDS.length);
    const pickedCard = TAROT_CARDS[randomIndex];
    const reversed = prefs.allowReversed ? Math.random() < 0.35 : false;
    const nowIso = new Date().toISOString();
    const dateKey = getLocalDateKey();

    soundEngine.playCardFlip(prefs.soundEnabled);
    if (
      prefs.hapticsEnabled &&
      typeof navigator !== "undefined" &&
      "vibrate" in navigator
    ) {
      navigator.vibrate([12, 30, 18]);
    }

    const newRecord: ReadingRecord = {
      id: `daily-${dateKey}-${Date.now()}`,
      mode: "daily",
      dateKey,
      category: "general",
      question: tr(
        locale,
        `${formattedDate} · 每日神谕`,
        `${formattedDate} · Daily Oracle`,
        `${formattedDate} · 今日のオラクル`
      ),
      spreadId: "single",
      deckId: deck.id,
      themeId: theme.id,
      cards: [
        {
          cardId: pickedCard.id,
          slotIndex: 0,
          reversed,
          revealed: true,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setRedrawPending(false);
    addReading(newRecord);
  };

  const handleResetExperience = () => {
    soundEngine.playShuffle(prefs.soundEnabled);
    setRedrawPending(true);
  };

  const fallbackCard = useMemo(
    () => localizeCard(TAROT_CARDS[0], locale),
    [locale]
  );
  const displayCard = drawnCard ?? fallbackCard;
  const isReversed = drawnItem?.reversed ?? false;
  const activeKeywords = drawnCard
    ? isReversed
      ? drawnCard.keywordsReversed
      : drawnCard.keywordsUpright
    : [];
  const activeMeaning = drawnCard
    ? isReversed
      ? drawnCard.meaningReversed
      : drawnCard.meaningUpright
    : "";
  const activeAdvice = drawnCard
    ? isReversed
      ? drawnCard.adviceReversed
      : drawnCard.adviceUpright
    : "";

  return (
    <div className="space-y-6">
      {/* Top Celestial Status Strip */}
      <section className="flex flex-col items-center text-center">
        <div className="uranai-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-[var(--text-secondary)]">
          <span aria-hidden="true" className="text-sm leading-none">
            {moonPhase.symbol}
          </span>
          <span className="font-medium text-[var(--accent-strong)]">
            {moonPhase.name}
          </span>
          <span className="opacity-45">·</span>
          <span>
            {tr(
              locale,
              `月面辉度 ${moonPhase.illumination}%`,
              `Illumination ${moonPhase.illumination}%`,
              `月面輝度 ${moonPhase.illumination}%`
            )}
          </span>
        </div>

        <h1 className="font-display mt-3.5 text-2xl font-semibold tracking-[0.1em] text-[var(--text-primary)] sm:text-3xl">
          {tr(
            locale,
            "每日神谕殿堂",
            "Daily Oracle Sanctuary",
            "今日のオラクル神殿"
          )}
        </h1>
        <p className="mt-1 text-xs tracking-[0.12em] text-[var(--text-muted)]">
          {formattedDate}
        </p>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
          {moonPhase.poeticNote} ·{" "}
          {tr(
            locale,
            "轻缓呼吸，感应属于今日的一张塔罗启示。",
            "Breathe softly and receive your Tarot guidance for today.",
            "深く息を整え、今日あなたへ届く一枚の啓示を受け取ってください。"
          )}
        </p>
      </section>

      {/* Center Daily Sanctuary Stage */}
      <section className="uranai-glass gold-shimmer-border relative overflow-hidden rounded-[2rem] px-4 py-7 sm:px-8 sm:py-9">
        {/* Sacred ambient halo behind card */}
        <div
          aria-hidden="true"
          className="animate-aura-pulse pointer-events-none absolute top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: "var(--cloth-glow)" }}
        />

        <div className="relative flex flex-col items-center">
          {/* Interactive Hero TarotCard3D */}
          <div className={isRevealed ? "" : "animate-float-slow"}>
            <TarotCard3D
              card={displayCard}
              deckId={activeReading?.deckId ?? deck.id}
              themeId={theme.id}
              flipped={isRevealed}
              reversed={isRevealed ? isReversed : false}
              size="hero"
              interactive
              tiltEnabled
              gyroEnabled={prefs.gyroEnabled}
              soundEnabled={prefs.soundEnabled}
              glowActive
              locale={locale}
              onClick={() => {
                if (!isRevealed) {
                  handleDrawDailyCard();
                } else {
                  setInspectOpen(true);
                }
              }}
            />
          </div>

          {/* Pre-draw CTA vs Revealed Oracle Details */}
          <AnimatePresence mode="wait">
            {!isRevealed ? (
              <motion.div
                key="pre-draw"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="mt-6 flex flex-col items-center text-center"
              >
                <button
                  type="button"
                  onClick={handleDrawDailyCard}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-7 py-3 text-sm font-semibold tracking-wider text-[var(--accent-contrast)] shadow-[0_10px_32px_var(--cloth-glow)] transition hover:brightness-110 active:scale-95"
                >
                  <Sparkles className="h-4 w-4" />
                  {tr(
                    locale,
                    "轻触抽取今日神谕牌",
                    "Draw Today's Oracle Card",
                    "今日のオラクルカードを引く"
                  )}
                </button>
                <p className="mt-3 text-xs text-[var(--text-muted)]">
                  {tr(locale, "当前牌组：", "Deck: ", "使用デッキ：")}
                  {deck.nameZh} ·{" "}
                  {prefs.allowReversed
                    ? tr(
                        locale,
                        "含正逆位能量",
                        "Upright & Reversed",
                        "正位置・逆位置あり"
                      )
                    : tr(locale, "仅正位启示", "Upright Only", "正位置のみ")}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={`revealed-${activeReading?.id}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.38 }}
                className="mt-5 w-full max-w-2xl space-y-5"
              >
                {/* Tap to inspect hint */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setInspectOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 px-3 py-1 text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    {tr(
                      locale,
                      "轻触牌面开启 3D 追光鉴赏与多领域详释",
                      "Tap card for 360° 3D inspection & full meanings",
                      "カードをタップして3D鑑賞と詳細解説を見る"
                    )}
                  </button>
                </div>

                {/* Localized Card Title & Orientation Badge */}
                <div className="text-center">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {drawnCard?.romanNumeral && (
                      <span className="font-display text-sm tracking-[0.2em] text-[var(--accent)]">
                        {drawnCard.romanNumeral}
                      </span>
                    )}
                    <h2 className="font-display text-2xl font-semibold tracking-wide text-[var(--text-primary)] sm:text-3xl">
                      {cardDisplayName}
                    </h2>
                    <span
                      className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        isReversed
                          ? "border-rose-400/45 bg-rose-500/15 text-rose-300"
                          : "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      }`}
                    >
                      {isReversed
                        ? tr(locale, "逆位 · Reversed", "Reversed", "逆位置")
                        : tr(locale, "正位 · Upright", "Upright", "正位置")}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-xs tracking-[0.22em] text-[var(--text-muted)] uppercase">
                    {cardSecondaryName}
                  </p>

                  {/* Element & Astrology + Keywords Pills */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
                    {drawnCard && (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                          <Flame className="h-3 w-3 text-[var(--accent)]" />
                          {tr(
                            locale,
                            `${drawnCard.element}元素`,
                            `Element · ${drawnCard.element}`,
                            `エレメント · ${drawnCard.element}`
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                          <Star className="h-3 w-3 text-[var(--accent)]" />
                          {drawnCard.astrology}
                        </span>
                      </>
                    )}
                    {activeKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-strong)]"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="gold-divider" />

                {/* Daily Guidance & Advice */}
                <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4 sm:p-5">
                  <div>
                    <h3 className="font-display text-xs font-semibold tracking-[0.2em] text-[var(--accent)] uppercase">
                      {tr(
                        locale,
                        "今日能量启示",
                        "Today's Energy Insight",
                        "今日のエネルギー啓示"
                      )}
                    </h3>
                    <p className="mt-2 text-sm leading-[1.85] text-[var(--text-primary)]/95">
                      {activeMeaning}
                    </p>
                  </div>

                  <div className="border-t border-[var(--border-subtle)] pt-3">
                    <h3 className="font-display text-xs font-semibold tracking-[0.2em] text-[var(--accent)] uppercase">
                      {tr(locale, "行动建议", "Actionable Advice", "行動のアドバイス")}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {activeAdvice}
                    </p>
                  </div>
                </div>

                {/* Daily Affirmation Quote Card */}
                {drawnCard && (
                  <blockquote className="relative overflow-hidden rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] px-5 py-4 text-center">
                    <Quote className="mx-auto mb-1.5 h-4 w-4 text-[var(--accent)] opacity-80" />
                    <p className="font-display text-sm font-medium leading-relaxed tracking-wide text-[var(--text-primary)] sm:text-base">
                      {locale === "en"
                        ? `“${drawnCard.affirmation}”`
                        : `「${drawnCard.affirmation}」`}
                    </p>
                    <footer className="mt-1.5 text-[11px] tracking-[0.18em] text-[var(--accent-strong)]">
                      {tr(
                        locale,
                        "TODAY'S AFFIRMATION · 今日咒语",
                        "TODAY'S AFFIRMATION",
                        "TODAY'S AFFIRMATION · 今日のアファメーション"
                      )}
                    </footer>
                  </blockquote>
                )}

                {/* AI Personalized Daily Oracle */}
                {drawnCard && activeReading && (
                  <AiInterpretationPanel
                    mode="daily"
                    question={tr(
                      locale,
                      `${formattedDate} · 每日神谕指引`,
                      `${formattedDate} · Daily Oracle Guidance`,
                      `${formattedDate} · 今日のオラクル指針`
                    )}
                    category={tr(locale, "综合运势", "General Oracle", "総合運")}
                    spreadName={tr(
                      locale,
                      "每日一牌神谕",
                      "Daily Single Oracle",
                      "デイリーワンオラクル"
                    )}
                    cards={[
                      {
                        slotLabel: tr(
                          locale,
                          "今日神谕",
                          "Today's Oracle",
                          "今日のオラクル"
                        ),
                        slotDescription: tr(
                          locale,
                          "映照今日核心能量、情绪提醒与行动方向",
                          "Reflects today's core energy, emotional cue & guidance",
                          "今日の核となるエネルギー、心の気づきと行動指針"
                        ),
                        nameZh: cardDisplayName,
                        nameEn: drawnCard.nameEn,
                        reversed: isReversed,
                        keywords: activeKeywords,
                        meaning: activeMeaning,
                      },
                    ]}
                    initialInterpretation={activeReading.aiInterpretation ?? ""}
                    customAi={aiConfig}
                    onInterpretationComplete={(fullText) => {
                      updateReading(activeReading.id, {
                        aiInterpretation: fullText,
                      });
                    }}
                  />
                )}

                {/* Subtle Redraw Option */}
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={handleResetExperience}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 px-4 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)] active:scale-95"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {tr(
                      locale,
                      "重新抽一张体验",
                      "Draw Another Card",
                      "もう一度引き直す"
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Bottom Quick Entry Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Link
          href="/table"
          onClick={() => soundEngine.playHoverTick(prefs.soundEnabled)}
          className="uranai-glass gold-shimmer-border group relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl p-4 transition hover:-translate-y-0.5 hover:border-[var(--border-accent)] sm:p-5"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-6 h-28 w-40 rounded-full opacity-35 blur-2xl transition-opacity duration-500 group-hover:opacity-60"
            style={{ background: "var(--cloth-glow)" }}
          />
          <div className="relative flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-[0_0_20px_var(--cloth-glow)]">
              <Tablet className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {tr(
                    locale,
                    "虚拟占卜桌面模式",
                    "Virtual Tabletop",
                    "バーチャル占いテーブル"
                  )}
                </h2>
                <span className="whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium tracking-wide text-[var(--accent-strong)]">
                  {tr(
                    locale,
                    "全屏桌面沉浸",
                    "Full-Screen Table",
                    "フルスクリーン没入"
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {tr(
                  locale,
                  "平放设备化身真实丝绒桌布 · 手指揉洗搓牌、丝带摊牌、自由拖拽摆阵",
                  "Lay your device flat like a velvet cloth—wash shuffle, ribbon spread & free-place cards",
                  "端末をベルベットクロスに見立て、ウォッシュシャッフル・リボン展開・自由配置を体感"
                )}
              </p>
            </div>
          </div>
          <ArrowRight className="relative h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:translate-x-1" />
        </Link>

        <Link
          href="/assist"
          onClick={() => soundEngine.playHoverTick(prefs.soundEnabled)}
          className="uranai-glass gold-shimmer-border group relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl p-4 transition hover:-translate-y-0.5 hover:border-[var(--border-accent)] sm:p-5"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-6 h-28 w-40 rounded-full opacity-35 blur-2xl transition-opacity duration-500 group-hover:opacity-60"
            style={{ background: "var(--cloth-glow)" }}
          />
          <div className="relative flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-[0_0_20px_var(--cloth-glow)]">
              <ScanSearch className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {tr(
                    locale,
                    "实体牌辅助模式",
                    "Physical Deck Assist",
                    "リアルカード補助モード"
                  )}
                </h2>
                <span className="whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium tracking-wide text-[var(--accent-strong)]">
                  {tr(locale, "速查 · AI 推演", "Quick Lookup · AI", "早見表・AI解説")}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {tr(
                  locale,
                  "手握实体塔罗牌占卜时，闪电速查单牌牌意，或录入多张牌阵开启 AI 综合解读",
                  "Reading with real cards? Look up meanings instantly or log your spread for AI synthesis",
                  "手元のリアルタロットで占う際、瞬時に意味を調べたりスプレッドを記録してAI総合鑑定"
                )}
              </p>
            </div>
          </div>
          <ArrowRight className="relative h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:translate-x-1" />
        </Link>

        <Link
          href="/reading"
          onClick={() => soundEngine.playHoverTick(prefs.soundEnabled)}
          className="uranai-glass group flex items-center justify-between gap-4 rounded-3xl p-4 transition hover:-translate-y-0.5 hover:border-[var(--border-accent)] sm:p-5"
        >
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {tr(
                  locale,
                  "开始定制问题牌阵占卜",
                  "Guided Spread Reading",
                  "カスタムスプレッド占い"
                )}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {tr(
                  locale,
                  "六大提问领域 · 1 至 10 张经典牌阵 · 沉浸洗牌与弧形抽牌",
                  "6 life themes · Classic 1 to 10-card spreads · Tactile shuffle & arc fan draw",
                  "6つの相談テーマ・1〜10枚の定番スプレッド・臨場感あるシャッフル＆扇引き"
                )}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:translate-x-1" />
        </Link>

        <Link
          href="/gallery"
          onClick={() => soundEngine.playHoverTick(prefs.soundEnabled)}
          className="uranai-glass group flex items-center justify-between gap-4 rounded-3xl p-4 transition hover:-translate-y-0.5 hover:border-[var(--border-accent)] sm:p-5"
        >
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {tr(
                  locale,
                  "浏览 78 张塔罗卡面图鉴",
                  "78-Card Tarot Gallery",
                  "全78枚タロット図鑑"
                )}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {tr(
                  locale,
                  "经典伟特全套与穆夏仓鼠高清原画，支持 3D 倾斜追光赏析",
                  "Explore Rider-Waite & Mucha Hamster art in HD with interactive 3D specular sheen",
                  "ウェイト版とミュシャ風ハムスター全78枚の高精細アートを3D光沢で鑑賞"
                )}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:translate-x-1" />
        </Link>
      </section>

      {/* Full 3D Card Inspector Modal */}
      <CardInspectorModal
        card={inspectOpen && rawDrawnCard ? rawDrawnCard : null}
        reversed={isReversed}
        deckId={activeReading?.deckId ?? deck.id}
        themeId={theme.id}
        gyroEnabled={prefs.gyroEnabled}
        soundEnabled={prefs.soundEnabled}
        onDeckChange={setDeckId}
        onClose={() => setInspectOpen(false)}
      />
    </div>
  );
}
