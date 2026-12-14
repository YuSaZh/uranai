"use client";

import React, { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  Compass,
  BookOpen,
  ScrollText,
  SlidersHorizontal,
  Layers,
  Palette,
  Tablet,
  ScanSearch,
  Wand2,
  Check,
  X,
  Plus,
} from "lucide-react";
import { useUranai } from "@/context/UranaiProvider";
import { getCardImagePath, getCardThumbPath } from "@/data/decks";
import { ClothStage } from "@/components/tarot/ClothStage";
import { ClothDetailControls } from "@/components/settings/ClothDetailControls";
import { CustomStudioModal, type CustomStudioTab } from "@/components/custom/CustomStudioModal";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { BASE_PATH, withBasePath } from "@/lib/base-path";
import { localizeDeck, localizeTheme, tr, type Locale } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type { BuiltInThemeId } from "@/types/tarot";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SHORT_CLOTH_LABELS: Record<BuiltInThemeId, Record<Locale, string>> = {
  "celestial-velvet": { zh: "星夜绒", en: "Velvet", ja: "星夜" },
  "emerald-salon": { zh: "祖母绿", en: "Emerald", ja: "深緑" },
  "astral-nebula": { zh: "星云光", en: "Nebula", ja: "星雲" },
  "parchment-linen": { zh: "羊皮纸", en: "Linen", ja: "羊皮紙" },
  "lunar-ink": { zh: "月影墨", en: "Ink", ja: "墨染" },
};

type QuickSheetMode = "cloth" | "deck" | null;

export function AppShell({ children }: { children: ReactNode }) {
  const rawPathname = usePathname() || "/";
  const pathname = useMemo(() => {
    let p = rawPathname;
    if (BASE_PATH && (p === BASE_PATH || p.startsWith(`${BASE_PATH}/`))) {
      p = p.slice(BASE_PATH.length) || "/";
    }
    return p.length > 1 ? p.replace(/\/+$/, "") : p;
  }, [rawPathname]);
  const {
    locale,
    theme,
    deck,
    allThemes,
    allDecks,
    prefs,
    setThemeId,
    setDeckId,
    updateClothDetail,
  } = useUranai();
  const [sheet, setSheet] = useState<QuickSheetMode>(null);
  const [clothTab, setClothTab] = useState<"theme" | "detail">("theme");
  const [studioTab, setStudioTab] = useState<CustomStudioTab | null>(null);

  const isTableMode = pathname === "/table" || pathname.startsWith("/table/");
  const isAssistMode = pathname === "/assist" || pathname.startsWith("/assist/");

  useEffect(() => {
    setSheet(null);
    setStudioTab(null);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet(null);
    };
    const onOpenSheet = (event: Event) => {
      const detail = (event as CustomEvent<QuickSheetMode>).detail;
      if (detail === "cloth" || detail === "deck" || detail === null) {
        setSheet(detail);
      }
    };
    const onOpenStudio = (event: Event) => {
      const detail = (event as CustomEvent<CustomStudioTab>).detail;
      if (detail === "deck" || detail === "cloth" || detail === "spec") {
        setSheet(null);
        setStudioTab(detail);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("uranai:open-sheet", onOpenSheet);
    window.addEventListener("uranai:open-studio", onOpenStudio);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("uranai:open-sheet", onOpenSheet);
      window.removeEventListener("uranai:open-studio", onOpenStudio);
    };
  }, []);

  const navItems: NavItem[] = useMemo(
    () => [
      { href: "/", label: tr(locale, "今日", "Today", "今日"), icon: Sparkles },
      {
        href: "/reading",
        label: tr(locale, "占卜", "Reading", "占い"),
        icon: Compass,
      },
      {
        href: "/gallery",
        label: tr(locale, "图鉴", "Gallery", "図鑑"),
        icon: BookOpen,
      },
      {
        href: "/history",
        label: tr(locale, "记录", "Journal", "履歴"),
        icon: ScrollText,
      },
      {
        href: "/settings",
        label: tr(locale, "设置", "Settings", "設定"),
        icon: SlidersHorizontal,
      },
    ],
    [locale]
  );

  const localizedThemes = useMemo(
    () => allThemes.map((preset) => localizeTheme(preset, locale)),
    [allThemes, locale]
  );

  const localizedDecks = useMemo(
    () => allDecks.map((item) => localizeDeck(item, locale)),
    [allDecks, locale]
  );

  const shortDeckLabel = deck.isCustom
    ? deck.nameZh.slice(0, 8)
    : deck.id === "mucha-hamster"
      ? tr(locale, "穆夏仓鼠", "Mucha", "ミュシャ")
      : tr(locale, "伟特", "RWS", "ウェイト");

  const shortClothLabel =
    theme.id in SHORT_CLOTH_LABELS
      ? SHORT_CLOTH_LABELS[theme.id as BuiltInThemeId][locale]
      : theme.nameZh.slice(0, 6);

  return (
    <div
      className={
        isTableMode
          ? "relative h-[100dvh] w-[100dvw] overflow-hidden text-[var(--text-primary)]"
          : "relative min-h-dvh w-full text-[var(--text-primary)]"
      }
    >
      {/* Persistent full-bleed reading cloth stage */}
      <ClothStage
        theme={theme}
        detail={prefs.clothDetail}
        gyroEnabled={prefs.gyroEnabled}
        subtle={isTableMode}
      />

      {isTableMode ? (
        <div className="relative h-[100dvh] w-[100dvw] overflow-hidden">
          {children}
        </div>
      ) : (
        <>
          {/* Top frosted luxury header with iOS status-bar safe-area scrim */}
          <header
            className="pt-safe sticky top-0 z-30 w-full px-3 pb-1.5 sm:px-5"
            style={{
              background:
                "linear-gradient(to bottom, var(--bg-base) 0%, color-mix(in srgb, var(--bg-base) 82%, transparent) 68%, transparent 100%)",
            }}
          >
            <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-1.5 rounded-2xl px-2.5 uranai-glass sm:gap-2 sm:px-5">
              <Link
                href="/"
                className="group flex shrink-0 items-center gap-1.5 focus:outline-none sm:gap-2.5"
              >
                <span className="relative flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-[0_0_16px_var(--cloth-glow)] transition-transform duration-300 group-hover:scale-105 sm:h-8 sm:w-8">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4"
                    aria-hidden="true"
                  >
                    <path d="M12 1.8l2.15 7.05L21.2 11l-7.05 2.15L12 20.2l-2.15-7.05L2.8 11l7.05-2.15L12 1.8z" />
                  </svg>
                </span>
                <div className="flex flex-col leading-none">
                  <span className="font-display text-xs font-semibold tracking-[0.18em] text-[var(--text-primary)] sm:text-[0.95rem] sm:tracking-[0.26em]">
                    URANAI
                  </span>
                  <span className="mt-0.5 text-[9px] tracking-[0.1em] text-[var(--text-muted)] sm:text-[10px] sm:tracking-[0.12em]">
                    {tr(locale, "星穹塔罗", "Celestial Tarot", "星穹タロット")}
                  </span>
                </div>
              </Link>

              {/* 1-tap Physical Assist, Virtual Tabletop, Cloth, Deck & Language pills */}
              <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
                <Link
                  href="/assist"
                  onClick={() => soundEngine.playHoverTick(prefs.soundEnabled)}
                  aria-label={tr(
                    locale,
                    "进入实体牌辅助模式",
                    "Open physical deck assist mode",
                    "実カード補助モードを開く"
                  )}
                  aria-current={isAssistMode ? "page" : undefined}
                  title={tr(
                    locale,
                    "实体牌辅助模式",
                    "Physical Deck Assist",
                    "実カード補助モード"
                  )}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1.5 text-[11px] font-medium transition active:scale-95 sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                    isAssistMode
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-[0_0_16px_var(--cloth-glow)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <ScanSearch className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  <span className="hidden md:inline">
                    {tr(locale, "实牌辅助", "Assist", "実カード")}
                  </span>
                </Link>

                <Link
                  href="/table"
                  onClick={() => soundEngine.playHoverTick(prefs.soundEnabled)}
                  aria-label={tr(
                    locale,
                    "进入虚拟占卜桌面模式",
                    "Open virtual tabletop mode",
                    "バーチャル卓上モードを開く"
                  )}
                  title={tr(
                    locale,
                    "虚拟占卜桌面模式",
                    "Virtual Tabletop",
                    "バーチャル卓上モード"
                  )}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-1.5 text-[11px] font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95 sm:gap-1.5 sm:px-2.5 sm:text-xs"
                >
                  <Tablet className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  <span className="hidden sm:inline">
                    {tr(locale, "桌面", "Table", "卓上")}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playHoverTick(prefs.soundEnabled);
                    setSheet((prev) => (prev === "cloth" ? null : "cloth"));
                  }}
                  aria-label={tr(
                    locale,
                    "切换占卜桌布",
                    "Change reading cloth",
                    "クロスを変更"
                  )}
                  title={tr(
                    locale,
                    "切换占卜桌布",
                    "Reading Cloth",
                    "クロス変更"
                  )}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1.5 text-[11px] font-medium transition active:scale-95 sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                    sheet === "cloth"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30 shadow-sm"
                    style={{
                      background: `linear-gradient(135deg, ${theme.swatches[1]}, ${theme.swatches[2]})`,
                    }}
                  />
                  <span className="hidden min-[440px]:inline max-w-[3.6rem] truncate sm:max-w-[5rem]">
                    {shortClothLabel}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playHoverTick(prefs.soundEnabled);
                    setSheet((prev) => (prev === "deck" ? null : "deck"));
                  }}
                  aria-label={tr(
                    locale,
                    "切换塔罗卡组",
                    "Switch tarot deck",
                    "デッキを切り替え"
                  )}
                  title={tr(
                    locale,
                    "切换塔罗卡组",
                    "Tarot Deck",
                    "デッキ切替"
                  )}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1.5 text-[11px] font-medium transition active:scale-95 sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                    sheet === "deck"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  <span className="hidden min-[380px]:inline max-w-[3.6rem] truncate sm:max-w-none">
                    {shortDeckLabel}
                  </span>
                </button>

                <LanguageSwitcher compact />
              </div>
            </div>
          </header>

          {/* Main page container (no z-index stacking context so page modals always layer above header/nav) */}
          <main className="relative mx-auto w-full max-w-4xl px-4 pt-5 pb-32 sm:px-6 sm:pt-7 sm:pb-36">
            {children}
          </main>

          {/* Floating mobile-first bottom navigation dock */}
          <nav
            aria-label={tr(
              locale,
              "主导航",
              "Main navigation",
              "メインナビゲーション"
            )}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
          >
            <div className="pointer-events-auto flex w-full max-w-md items-center justify-around rounded-[1.6rem] p-1.5 uranai-glass-strong">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => soundEngine.playHoverTick(prefs.soundEnabled)}
                    className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-medium transition-colors ${
                      active
                        ? "text-[var(--accent-strong)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="uranai-nav-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0.5 rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] shadow-[0_0_20px_var(--cloth-glow)]"
                      />
                    )}
                    <Icon className="relative z-10 h-[18px] w-[18px]" />
                    <span className="relative z-10 tracking-wide">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>
        </>
      )}

      {/* Quick Cloth / Deck Frosted Bottom Sheet & Popover */}
      <AnimatePresence>
        {sheet !== null && (
          <div className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSheet(null)}
              className={`absolute inset-0 transition-all duration-300 ${
                sheet === "cloth" && clothTab === "detail"
                  ? "bg-black/20 backdrop-blur-[1px]"
                  : "bg-black/55 backdrop-blur-sm"
              }`}
            />

            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className={`uranai-glass-strong relative z-10 flex max-h-[84dvh] w-full flex-col rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl sm:p-6 ${
                sheet === "cloth" && clothTab === "detail"
                  ? "max-w-xl"
                  : "max-w-lg"
              }`}
            >
              {/* Drag handle indicator on mobile */}
              <div className="mx-auto mb-3.5 h-1 w-10 shrink-0 rounded-full bg-[var(--border-accent)] opacity-60 sm:hidden" />

              <div className="mb-4 flex shrink-0 items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                    {sheet === "cloth" ? (
                      <Palette className="h-4 w-4" />
                    ) : (
                      <Layers className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                      {sheet === "cloth"
                        ? tr(
                            locale,
                            "占卜桌布与拟真细节",
                            "Reading Cloth & Craft",
                            "クロスと質感の演出"
                          )
                        : tr(
                            locale,
                            "切换塔罗卡组",
                            "Choose Tarot Deck",
                            "タロットデッキ選択"
                          )}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      {sheet === "cloth"
                        ? tr(
                            locale,
                            "实时调节丝绒织纹、褶皱垂坠、刺绣图腾与烛光氛围",
                            "Fine-tune velvet weave, fabric drape, motifs, and candlelight live",
                            "織り目・ドレープ・刺繍文様・燭光の空気感を自在に調整"
                          )
                        : tr(
                            locale,
                            "自由穿梭于古典韦特与新艺术原创牌组之间",
                            "Switch freely between classic Rider-Waite and Art Nouveau artwork",
                            "古典ウェイト版とアール・ヌーヴォー版を自在に切り替え"
                          )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  aria-label={tr(locale, "关闭面板", "Close panel", "パネルを閉じる")}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {sheet === "cloth" && (
                <div className="mb-3.5 grid shrink-0 grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playHoverTick(prefs.soundEnabled);
                      setClothTab("theme");
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition ${
                      clothTab === "theme"
                        ? "bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>
                      {tr(locale, "桌布配色", "Cloth Themes", "クロス配色")}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playHoverTick(prefs.soundEnabled);
                      setClothTab("detail");
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition ${
                      clothTab === "detail"
                        ? "bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>
                      {tr(
                        locale,
                        "拟真材质与细节",
                        "Fabric & Details",
                        "素材・質感詳細"
                      )}
                    </span>
                  </button>
                </div>
              )}

              <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                {sheet === "cloth" ? (
                  clothTab === "theme" ? (
                    <div className="space-y-2.5">
                      {localizedThemes.map((preset) => {
                        const isSelected = preset.id === theme.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playHoverTick(prefs.soundEnabled);
                              setThemeId(preset.id);
                            }}
                            className={`flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                              isSelected
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_24px_var(--cloth-glow)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-accent)]"
                            }`}
                          >
                            {/* Swatch medallion or custom cloth thumbnail */}
                            {preset.isCustom && preset.customBackgroundImage ? (
                              <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-xl border border-white/25 shadow-md">
                                <img
                                  src={preset.customBackgroundImage}
                                  alt={preset.nameZh}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex shrink-0 items-center -space-x-1.5">
                                {preset.swatches.slice(0, 3).map((hex, idx) => (
                                  <span
                                    key={idx}
                                    className="h-7 w-7 rounded-full border border-white/25 shadow-md"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                  {preset.nameZh}
                                </span>
                                {preset.isCustom ? (
                                  <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-strong)]">
                                    {tr(locale, "自定义", "Custom", "カスタム")}
                                  </span>
                                ) : (
                                  <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                                    {preset.clothNameZh}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                                {preset.tagline}
                              </p>
                            </div>

                            <div
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                                  : "border-[var(--border-subtle)]"
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </div>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playHoverTick(prefs.soundEnabled);
                          setSheet(null);
                          setStudioTab("cloth");
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-accent)] bg-[var(--accent-soft)]/50 px-4 py-3 text-xs font-semibold text-[var(--accent-strong)] transition hover:bg-[var(--accent-soft)] active:scale-[0.99]"
                      >
                        <Plus className="h-4 w-4" />
                        {tr(
                          locale,
                          "上传自定义桌布",
                          "Upload Custom Cloth",
                          "カスタムクロスをアップロード"
                        )}
                      </button>
                    </div>
                  ) : (
                    <ClothDetailControls
                      theme={theme}
                      detail={prefs.clothDetail}
                      soundEnabled={prefs.soundEnabled}
                      compact
                      onChange={updateClothDetail}
                      onApplyPreset={(settings) => updateClothDetail(settings)}
                    />
                  )
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {localizedDecks.map((item) => {
                        const isSelected = item.id === deck.id;
                        const sampleSlug =
                          item.availableSlugs?.[0] ?? "00-the-fool";
                        const previewImg =
                          getCardThumbPath(item.id, sampleSlug) ||
                          getCardImagePath(item.id, sampleSlug) ||
                          item.backImage ||
                          withBasePath("/decks/rws/00-the-fool.webp");

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playCardFlip(prefs.soundEnabled);
                              setDeckId(item.id);
                              setSheet(null);
                            }}
                            className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition active:scale-[0.99] ${
                              isSelected
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_24px_var(--cloth-glow)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-accent)]"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`relative h-20 ${item.aspectClass} shrink-0 overflow-hidden rounded-lg border border-[var(--border-accent)] bg-black/30 shadow-md`}
                                style={
                                  item.aspectRatio
                                    ? { aspectRatio: String(item.aspectRatio) }
                                    : undefined
                                }
                              >
                                <img
                                  src={previewImg}
                                  alt={item.nameZh}
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                                    {item.nameZh}
                                  </span>
                                  {isSelected && (
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)]">
                                      <Check className="h-3 w-3" />
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  {item.isCustom && (
                                    <span className="rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/20 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-strong)]">
                                      {tr(locale, "自定义", "Custom", "カスタム")}
                                    </span>
                                  )}
                                  <span className="inline-block rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-strong)]">
                                    {item.badge}
                                  </span>
                                </div>
                                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                                  {item.subtitle}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playHoverTick(prefs.soundEnabled);
                        setSheet(null);
                        setStudioTab("deck");
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-accent)] bg-[var(--accent-soft)]/50 px-4 py-3 text-xs font-semibold text-[var(--accent-strong)] transition hover:bg-[var(--accent-soft)] active:scale-[0.99]"
                    >
                      <Plus className="h-4 w-4" />
                      {tr(
                        locale,
                        "上传自定义卡组",
                        "Upload Custom Deck",
                        "カスタムデッキをアップロード"
                      )}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Deck & Cloth Upload Studio Modal (accessible globally including /table) */}
      <CustomStudioModal
        open={studioTab !== null}
        initialTab={studioTab ?? "deck"}
        onClose={() => setStudioTab(null)}
      />
    </div>
  );
}
