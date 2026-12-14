"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Globe } from "lucide-react";
import { useUranai } from "@/context/UranaiProvider";
import { LOCALE_META, SUPPORTED_LOCALES, tr, type Locale } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";

export interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
  align?: "left" | "right";
}

interface MenuCoords {
  top: number;
  left?: number;
  right?: number;
}

export function LanguageSwitcher({
  compact = false,
  className = "",
  align = "right",
}: LanguageSwitcherProps) {
  const { locale, setLocale, prefs } = useUranai();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<MenuCoords>({ top: 0, right: 12 });

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 164;
    const margin = 12;

    if (align === "left") {
      const clampedLeft = Math.max(
        margin,
        Math.min(rect.left, window.innerWidth - menuWidth - margin)
      );
      setCoords({ top: rect.bottom + 8, left: clampedLeft });
    } else {
      const rawRight = window.innerWidth - rect.right;
      const maxRight = Math.max(margin, window.innerWidth - menuWidth - margin);
      const clampedRight = Math.max(margin, Math.min(rawRight, maxRight));
      setCoords({ top: rect.bottom + 8, right: clampedRight });
    }
  }, [align]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, updatePosition]);

  const handleToggle = () => {
    soundEngine.playHoverTick(prefs.soundEnabled);
    setOpen((prev) => !prev);
  };

  const handleSelect = (next: Locale) => {
    soundEngine.playHoverTick(prefs.soundEnabled);
    setLocale(next);
    setOpen(false);
  };

  const triggerLabel = compact
    ? locale === "ja"
      ? "日本語"
      : LOCALE_META[locale].shortLabel
    : LOCALE_META[locale].nativeLabel;

  const ariaLabel = tr(
    locale,
    `切换语言（当前：${LOCALE_META[locale].nativeLabel}）`,
    `Switch language (current: ${LOCALE_META[locale].nativeLabel})`,
    `言語を切り替え（現在：${LOCALE_META[locale].nativeLabel}）`
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        title={tr(locale, "切换语言", "Language", "言語")}
        className={`inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border font-medium transition active:scale-95 ${
          compact
            ? "px-2 py-1.5 text-[11px] sm:gap-1.5 sm:px-2.5 sm:text-xs"
            : "px-3 py-1.5 text-xs sm:px-3.5"
        } ${
          open
            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-[0_0_16px_var(--cloth-glow)]"
            : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
        } ${className}`}
      >
        <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
        <span className="leading-none">{triggerLabel}</span>
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                role="menu"
                aria-label={tr(locale, "选择语言", "Select language", "言語を選択")}
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  right: coords.right,
                }}
                className="uranai-glass-strong z-[160] w-[164px] overflow-hidden rounded-2xl p-1.5"
              >
                <div className="space-y-0.5">
                  {SUPPORTED_LOCALES.map((code) => {
                    const meta = LOCALE_META[code];
                    const isActive = code === locale;
                    return (
                      <button
                        key={code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => handleSelect(code)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition ${
                          isActive
                            ? "border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                            : "border-transparent text-[var(--text-primary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]/70"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className={`inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-md border text-[10px] font-semibold ${
                              isActive
                                ? "border-[var(--border-accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 text-[var(--text-muted)]"
                            }`}
                          >
                            {meta.shortLabel}
                          </span>
                          <span className="truncate">{meta.nativeLabel}</span>
                        </span>
                        {isActive && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
