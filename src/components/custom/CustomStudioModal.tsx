"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  FileArchive,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useUranai } from "@/context/UranaiProvider";
import { getCardImagePath, getCardThumbPath } from "@/data/decks";
import { withBasePath } from "@/lib/base-path";
import {
  buildCustomDeckManifestTemplate,
  deleteCustomCloth,
  deleteCustomDeck,
  importCustomDeckFromFiles,
  saveCustomCloth,
  type CustomClothInput,
  type CustomDeckManifestInput,
  type DeckImportProgress,
  type DeckImportSummary,
} from "@/lib/custom-assets";
import { tr, type Locale } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type {
  BuiltInDeckId,
  CustomDeckId,
  CustomThemeId,
} from "@/types/tarot";

export type CustomStudioTab = "deck" | "cloth" | "spec";

export interface CustomStudioModalProps {
  open: boolean;
  initialTab?: CustomStudioTab;
  onClose: () => void;
}

type AccentPresetId = CustomClothInput["accentPreset"];

const ACCENT_PRESETS: Array<{
  id: AccentPresetId;
  swatch: string;
  swatchLight: string;
  label: Record<Locale, string>;
}> = [
  {
    id: "gold",
    swatch: "#d4af37",
    swatchLight: "#9e6f2c",
    label: { zh: "流金", en: "Gold", ja: "ゴールド" },
  },
  {
    id: "emerald",
    swatch: "#3db88c",
    swatchLight: "#1f7a5a",
    label: { zh: "祖母绿", en: "Emerald", ja: "エメラルド" },
  },
  {
    id: "amethyst",
    swatch: "#a78bfa",
    swatchLight: "#6d4fc4",
    label: { zh: "紫晶", en: "Amethyst", ja: "アメジスト" },
  },
  {
    id: "rose",
    swatch: "#e57399",
    swatchLight: "#b4426b",
    label: { zh: "蔷薇", en: "Rose", ja: "ローズ" },
  },
  {
    id: "silver",
    swatch: "#cbd5e1",
    swatchLight: "#475569",
    label: { zh: "月银", en: "Silver", ja: "シルバー" },
  },
];

const PREVIEW_SAMPLE_CARDS = [
  "00-the-fool",
  "17-the-star",
  "19-the-sun",
] as const;

type WebkitEntryLike = {
  isFile: boolean;
  isDirectory: boolean;
  file?: (cb: (file: File) => void, errCb?: () => void) => void;
  createReader?: () => {
    readEntries: (
      cb: (entries: WebkitEntryLike[]) => void,
      errCb?: () => void
    ) => void;
  };
};

async function collectFilesFromDataTransfer(
  dataTransfer: DataTransfer
): Promise<File[]> {
  const items = dataTransfer.items ? Array.from(dataTransfer.items) : [];
  const entries: WebkitEntryLike[] = [];
  for (const item of items) {
    const maybeItem = item as DataTransferItem & {
      webkitGetAsEntry?: () => unknown;
    };
    const raw = maybeItem.webkitGetAsEntry?.();
    if (raw && typeof raw === "object") {
      entries.push(raw as WebkitEntryLike);
    }
  }

  if (entries.length === 0) {
    return Array.from(dataTransfer.files);
  }

  const collected: File[] = [];

  const walkEntry = async (entry: WebkitEntryLike): Promise<void> => {
    if (entry.isFile && entry.file) {
      await new Promise<void>((resolve) => {
        entry.file?.(
          (f) => {
            collected.push(f);
            resolve();
          },
          () => resolve()
        );
      });
      return;
    }

    if (entry.isDirectory && entry.createReader) {
      const reader = entry.createReader();
      const readBatch = (): Promise<WebkitEntryLike[]> =>
        new Promise((resolve) => {
          reader.readEntries(
            (batch) => resolve(batch),
            () => resolve([])
          );
        });

      let batch = await readBatch();
      while (batch.length > 0) {
        for (const child of batch) {
          await walkEntry(child);
        }
        batch = await readBatch();
      }
    }
  };

  for (const entry of entries) {
    await walkEntry(entry);
  }

  return collected.length > 0 ? collected : Array.from(dataTransfer.files);
}

function getProgressPhaseLabel(
  phase: DeckImportProgress["phase"],
  locale: Locale
): string {
  switch (phase) {
    case "reading":
      return tr(
        locale,
        "正在读取压缩包与文件…",
        "Reading archive & files…",
        "アーカイブとファイルを読み込み中…"
      );
    case "matching":
      return tr(
        locale,
        "正在匹配 78 张塔罗牌文件名…",
        "Matching 78 tarot card filenames…",
        "78枚のタロットファイル名を照合中…"
      );
    case "processing":
      return tr(
        locale,
        "正在转码 WebP 高清卡面与缩略图…",
        "Transcoding WebP cards & thumbnails…",
        "WebPカード画像とサムネイルを変換中…"
      );
    case "saving":
      return tr(
        locale,
        "正在写入浏览器本地 IndexedDB…",
        "Saving locally to browser IndexedDB…",
        "ブラウザのIndexedDBへ保存中…"
      );
  }
}

export function CustomStudioModal({
  open,
  initialTab = "deck",
  onClose,
}: CustomStudioModalProps) {
  const {
    locale,
    prefs,
    deck,
    theme,
    customDecks,
    customCloths,
    setDeckId,
    setThemeId,
    refreshCustomAssets,
  } = useUranai();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<CustomStudioTab>(initialTab);

  // Tab 1: Custom Deck upload state
  const [deckName, setDeckName] = useState("");
  const [frameStyle, setFrameStyle] = useState<"classic-gold" | "art-nouveau">(
    "classic-gold"
  );
  const [frameStyleTouched, setFrameStyleTouched] = useState(false);
  const [fallbackDeckId, setFallbackDeckId] =
    useState<BuiltInDeckId>("rider-waite");
  const [fallbackTouched, setFallbackTouched] = useState(false);
  const [deckDragOver, setDeckDragOver] = useState(false);
  const [deckImporting, setDeckImporting] = useState(false);
  const [deckProgress, setDeckProgress] = useState<DeckImportProgress | null>(
    null
  );
  const [deckSummary, setDeckSummary] = useState<DeckImportSummary | null>(
    null
  );
  const [deckError, setDeckError] = useState<string | null>(null);
  const [deletingDeckId, setDeletingDeckId] = useState<string | null>(null);

  const deckFileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const setFolderInputRef = useCallback((el: HTMLInputElement | null) => {
    folderInputRef.current = el;
    if (el) {
      el.setAttribute("webkitdirectory", "");
      el.setAttribute("directory", "");
    }
  }, []);

  // Tab 2: Custom Cloth upload state
  const [clothFile, setClothFile] = useState<File | null>(null);
  const [clothPreviewUrl, setClothPreviewUrl] = useState<string | null>(null);
  const [clothName, setClothName] = useState("");
  const [clothTagline, setClothTagline] = useState("");
  const [clothIsLight, setClothIsLight] = useState(false);
  const [clothAccent, setClothAccent] = useState<AccentPresetId>("gold");
  const [clothOverlayOpacity, setClothOverlayOpacity] = useState<number>(40);
  const [clothDragOver, setClothDragOver] = useState(false);
  const [clothSaving, setClothSaving] = useState(false);
  const [clothError, setClothError] = useState<string | null>(null);
  const [clothSavedName, setClothSavedName] = useState<string | null>(null);
  const [deletingClothId, setDeletingClothId] = useState<string | null>(null);

  const clothFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setDeckError(null);
      setClothError(null);
      setClothSavedName(null);
    }
  }, [open, initialTab]);

  // Revoke cloth preview ObjectURL cleanly
  useEffect(() => {
    if (!clothFile) {
      setClothPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(clothFile);
    setClothPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [clothFile]);

  // Escape key & body scroll lock
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deckImporting && !clothSaving) {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, deckImporting, clothSaving]);

  const handleDownloadManifestTemplate = useCallback(() => {
    const content = buildCustomDeckManifestTemplate();
    const blob = new Blob([content], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "manifest.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    soundEngine.playHoverTick(prefs.soundEnabled);
  }, [prefs.soundEnabled]);

  const runDeckImport = useCallback(
    async (files: File[]) => {
      if (files.length === 0 || deckImporting) return;

      setDeckImporting(true);
      setDeckError(null);
      setDeckSummary(null);
      setDeckProgress({
        phase: "reading",
        current: 0,
        total: files.length,
        currentFile: files[0]?.name,
      });

      const metadata: CustomDeckManifestInput = {
        ...(deckName.trim() ? { name: deckName.trim() } : {}),
        ...(frameStyleTouched ? { frameStyle } : {}),
        ...(fallbackTouched ? { fallbackDeckId } : {}),
      };

      try {
        const summary = await importCustomDeckFromFiles({
          files,
          metadata,
          onProgress: (progress) => {
            setDeckProgress(progress);
          },
        });

        await refreshCustomAssets();
        setDeckId(summary.deck.id);
        setDeckSummary(summary);
        setDeckName("");
        soundEngine.playChime(prefs.soundEnabled);
      } catch (err) {
        setDeckError(
          err instanceof Error
            ? err.message
            : tr(
                locale,
                "卡组导入失败，请检查文件格式与命名是否符合规范。",
                "Deck import failed. Please verify the archive format and filenames.",
                "デッキの読み込みに失敗しました。ファイル形式と命名規則をご確認ください。"
              )
        );
      } finally {
        setDeckImporting(false);
        setDeckProgress(null);
      }
    },
    [
      deckImporting,
      deckName,
      fallbackDeckId,
      fallbackTouched,
      frameStyle,
      frameStyleTouched,
      locale,
      prefs.soundEnabled,
      refreshCustomAssets,
      setDeckId,
    ]
  );

  const handleDeckInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      e.target.value = "";
      if (files.length > 0) {
        void runDeckImport(files);
      }
    },
    [runDeckImport]
  );

  const handleDeckDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDeckDragOver(false);
      if (deckImporting) return;
      const files = await collectFilesFromDataTransfer(e.dataTransfer);
      if (files.length > 0) {
        void runDeckImport(files);
      }
    },
    [deckImporting, runDeckImport]
  );

  const handleDeleteDeck = useCallback(
    async (id: CustomDeckId) => {
      setDeletingDeckId(id);
      try {
        await deleteCustomDeck(id);
        await refreshCustomAssets();
        if (deck.id === id) {
          setDeckId("rider-waite");
        }
        if (deckSummary?.deck.id === id) {
          setDeckSummary(null);
        }
        soundEngine.playHoverTick(prefs.soundEnabled);
      } finally {
        setDeletingDeckId(null);
      }
    },
    [
      deck.id,
      deckSummary?.deck.id,
      prefs.soundEnabled,
      refreshCustomAssets,
      setDeckId,
    ]
  );

  const handleSelectClothFile = useCallback(
    (file: File | null) => {
      if (!file) return;
      if (!file.type.startsWith("image/") && !/\.(webp|png|jpe?g)$/i.test(file.name)) {
        setClothError(
          tr(
            locale,
            "请上传 WebP、PNG 或 JPG 格式的桌布图片。",
            "Please upload a WebP, PNG, or JPG image file.",
            "WebP・PNG・JPG形式の画像ファイルを選択してください。"
          )
        );
        return;
      }
      setClothError(null);
      setClothSavedName(null);
      setClothFile(file);
      if (!clothName.trim()) {
        const stem = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
        if (stem) setClothName(stem.slice(0, 32));
      }
      soundEngine.playHoverTick(prefs.soundEnabled);
    },
    [clothName, locale, prefs.soundEnabled]
  );

  const handleClothInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] ?? null;
      e.target.value = "";
      handleSelectClothFile(file);
    },
    [handleSelectClothFile]
  );

  const handleClothDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setClothDragOver(false);
      const file = e.dataTransfer.files?.[0] ?? null;
      handleSelectClothFile(file);
    },
    [handleSelectClothFile]
  );

  const handleSaveCloth = useCallback(async () => {
    if (!clothFile || clothSaving) return;

    const finalName =
      clothName.trim() ||
      tr(locale, "自定义桌布", "Custom Cloth", "カスタムクロス");

    setClothSaving(true);
    setClothError(null);
    setClothSavedName(null);

    try {
      const saved = await saveCustomCloth({
        name: finalName,
        tagline: clothTagline.trim() || undefined,
        file: clothFile,
        isLight: clothIsLight,
        accentPreset: clothAccent,
        overlayOpacity: clothOverlayOpacity,
      });

      await refreshCustomAssets();
      setThemeId(saved.id);
      setClothSavedName(saved.nameZh);
      setClothFile(null);
      setClothName("");
      setClothTagline("");
      soundEngine.playChime(prefs.soundEnabled);
    } catch (err) {
      setClothError(
        err instanceof Error
          ? err.message
          : tr(
              locale,
              "保存桌布失败，请换一张图片或稍后重试。",
              "Failed to save custom cloth. Please try another image.",
              "クロスの保存に失敗しました。別の画像でお試しください。"
            )
      );
    } finally {
      setClothSaving(false);
    }
  }, [
    clothAccent,
    clothFile,
    clothIsLight,
    clothName,
    clothOverlayOpacity,
    clothSaving,
    clothTagline,
    locale,
    prefs.soundEnabled,
    refreshCustomAssets,
    setThemeId,
  ]);

  const handleDeleteCloth = useCallback(
    async (id: CustomThemeId) => {
      setDeletingClothId(id);
      try {
        await deleteCustomCloth(id);
        await refreshCustomAssets();
        if (theme.id === id) {
          setThemeId("celestial-velvet");
        }
        soundEngine.playHoverTick(prefs.soundEnabled);
      } finally {
        setDeletingClothId(null);
      }
    },
    [prefs.soundEnabled, refreshCustomAssets, setThemeId, theme.id]
  );

  const activeAccentMeta = useMemo(
    () =>
      ACCENT_PRESETS.find((item) => item.id === clothAccent) ??
      ACCENT_PRESETS[0],
    [clothAccent]
  );

  const previewAccentHex = clothIsLight
    ? activeAccentMeta.swatchLight
    : activeAccentMeta.swatch;

  const progressPct =
    deckProgress && deckProgress.total > 0
      ? Math.min(
          100,
          Math.round((deckProgress.current / deckProgress.total) * 100)
        )
      : 0;

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (!deckImporting && !clothSaving) onClose();
            }}
            className="absolute inset-0 bg-black/68 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={tr(
              locale,
              "自定义卡组与桌布工坊",
              "Custom Deck & Cloth Studio",
              "カスタムデッキ＆クロス工房"
            )}
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="uranai-glass-strong relative z-10 flex max-h-[90dvh] w-full max-w-3xl flex-col rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_24px_72px_rgba(0,0,0,0.72)] sm:rounded-3xl sm:p-6"
          >
            {/* Mobile grab bar */}
            <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-[var(--border-accent)] opacity-60 sm:hidden" />

            {/* Modal Header */}
            <div className="mb-3.5 flex shrink-0 items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)] sm:text-lg">
                    {tr(
                      locale,
                      "自定义卡组与桌布工坊",
                      "Custom Deck & Cloth Studio",
                      "カスタムデッキ＆クロス工房"
                    )}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {tr(
                      locale,
                      "纯浏览器本地上传与 WebP 自动优化，打造专属塔罗牌组与占卜桌布",
                      "100% browser-local upload with automatic WebP optimization for personal decks & reading cloths.",
                      "ブラウザ内で完結するWebP自動変換。オリジナルデッキと占術クロスを自由に登録できます。"
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={deckImporting || clothSaving}
                aria-label={tr(
                  locale,
                  "关闭自定义工坊",
                  "Close Custom Studio",
                  "カスタム工房を閉じる"
                )}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)] disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Segmented Tab Bar */}
            <div className="mb-4 grid shrink-0 grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-1">
              <button
                type="button"
                data-testid="custom-studio-tab-deck"
                onClick={() => {
                  soundEngine.playHoverTick(prefs.soundEnabled);
                  setActiveTab("deck");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition ${
                  activeTab === "deck"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {tr(locale, "自定义卡组", "Custom Deck", "カスタムデッキ")}
                </span>
                {customDecks.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      activeTab === "deck"
                        ? "bg-black/20 text-[var(--accent-contrast)]"
                        : "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    }`}
                  >
                    {customDecks.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-testid="custom-studio-tab-cloth"
                onClick={() => {
                  soundEngine.playHoverTick(prefs.soundEnabled);
                  setActiveTab("cloth");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition ${
                  activeTab === "cloth"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Palette className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {tr(locale, "自定义桌布", "Custom Cloth", "カスタムクロス")}
                </span>
                {customCloths.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      activeTab === "cloth"
                        ? "bg-black/20 text-[var(--accent-contrast)]"
                        : "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    }`}
                  >
                    {customCloths.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-testid="custom-studio-tab-spec"
                onClick={() => {
                  soundEngine.playHoverTick(prefs.soundEnabled);
                  setActiveTab("spec");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition ${
                  activeTab === "spec"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {tr(locale, "上传规范", "Upload Guide", "アップロード仕様")}
                </span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div
              className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5"
              style={{ touchAction: "pan-y" }}
            >
              {/* ==================== TAB 1: CUSTOM DECK ==================== */}
              {activeTab === "deck" && (
                <div className="space-y-4">
                  {/* Editable Metadata Bar */}
                  <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-3.5 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="custom-deck-name"
                        className="block text-[11px] font-medium text-[var(--text-secondary)]"
                      >
                        {tr(
                          locale,
                          "卡组名称（若含 manifest.json 可留空）",
                          "Deck Name (optional with manifest.json)",
                          "デッキ名（manifest.jsonがあれば省略可）"
                        )}
                      </label>
                      <input
                        id="custom-deck-name"
                        type="text"
                        value={deckName}
                        onChange={(e) => setDeckName(e.target.value)}
                        placeholder={tr(
                          locale,
                          "例如：星月绘本塔罗",
                          "e.g. Celestial Botanical Tarot",
                          "例：星月ボタニカルタロット"
                        )}
                        disabled={deckImporting}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                        {tr(locale, "牌框风格", "Frame Style", "フレーム装飾")}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={deckImporting}
                          onClick={() => {
                            setFrameStyle("classic-gold");
                            setFrameStyleTouched(true);
                          }}
                          className={`rounded-xl border px-2 py-2 text-[11px] font-medium transition ${
                            frameStyle === "classic-gold"
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--text-secondary)]"
                          }`}
                        >
                          {tr(locale, "古典烫金", "Classic Gold", "クラシック金縁")}
                        </button>
                        <button
                          type="button"
                          disabled={deckImporting}
                          onClick={() => {
                            setFrameStyle("art-nouveau");
                            setFrameStyleTouched(true);
                          }}
                          className={`rounded-xl border px-2 py-2 text-[11px] font-medium transition ${
                            frameStyle === "art-nouveau"
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--text-secondary)]"
                          }`}
                        >
                          {tr(locale, "新艺术", "Art Nouveau", "アール・ヌーヴォー")}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                        {tr(
                          locale,
                          "缺牌回退卡组",
                          "Fallback for Missing Cards",
                          "未収録カードの代替"
                        )}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={deckImporting}
                          onClick={() => {
                            setFallbackDeckId("rider-waite");
                            setFallbackTouched(true);
                          }}
                          className={`rounded-xl border px-2 py-2 text-[11px] font-medium transition ${
                            fallbackDeckId === "rider-waite"
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--text-secondary)]"
                          }`}
                        >
                          {tr(locale, "经典伟特", "Rider-Waite", "ウェイト版")}
                        </button>
                        <button
                          type="button"
                          disabled={deckImporting}
                          onClick={() => {
                            setFallbackDeckId("mucha-hamster");
                            setFallbackTouched(true);
                          }}
                          className={`rounded-xl border px-2 py-2 text-[11px] font-medium transition ${
                            fallbackDeckId === "mucha-hamster"
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--text-secondary)]"
                          }`}
                        >
                          {tr(locale, "穆夏仓鼠", "Mucha", "ミュシャ")}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Drag & Drop Deck Upload Dropzone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!deckImporting) setDeckDragOver(true);
                    }}
                    onDragLeave={() => setDeckDragOver(false)}
                    onDrop={(e) => void handleDeckDrop(e)}
                    className={`relative rounded-2xl border-2 border-dashed p-5 text-center transition ${
                      deckDragOver
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_28px_var(--cloth-glow)]"
                        : "border-[var(--border-accent)]/60 bg-[var(--bg-surface)]/55 hover:border-[var(--accent)]"
                    }`}
                  >
                    <input
                      ref={deckFileInputRef}
                      data-testid="custom-deck-file-input"
                      type="file"
                      accept=".zip,image/*,application/json,.json"
                      multiple
                      disabled={deckImporting}
                      onChange={handleDeckInputChange}
                      aria-label={tr(
                        locale,
                        "选择卡组 ZIP 包或多张卡牌图片",
                        "Choose deck ZIP archive or card images",
                        "デッキZIPまたは複数のカード画像を選択"
                      )}
                      className="hidden"
                    />
                    <input
                      ref={setFolderInputRef}
                      data-testid="custom-deck-folder-input"
                      type="file"
                      multiple
                      disabled={deckImporting}
                      onChange={handleDeckInputChange}
                      aria-label={tr(
                        locale,
                        "选择整个卡组文件夹",
                        "Choose entire deck folder",
                        "デッキフォルダ全体を選択"
                      )}
                      className="hidden"
                    />

                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                      {deckImporting ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <FileArchive className="h-5 w-5" />
                      )}
                    </div>

                    <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {tr(
                        locale,
                        "拖拽 .zip 卡组包、整个文件夹或多张卡牌图片到此处",
                        "Drop a .zip deck package, folder, or card images here",
                        ".zipデッキ、フォルダ、または複数のカード画像をここへドロップ"
                      )}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {tr(
                        locale,
                        "支持 00-the-fool.webp ~ 77-king-of-pentacles.webp 或 00.png ~ 77.png，可选 card-back.webp 与 manifest.json",
                        "Supports 00-the-fool.webp…77-king-of-pentacles.webp or 00.png…77.png, plus optional card-back & manifest.json.",
                        "00-the-fool.webp〜77-king-of-pentacles.webp または 00.png〜77.png に対応（card-back・manifest.json任意）。"
                      )}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={deckImporting}
                        onClick={() => deckFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] shadow-[0_6px_20px_var(--cloth-glow)] transition hover:brightness-110 active:scale-95 disabled:opacity-45"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {tr(
                          locale,
                          "选择 .zip / 多张图片",
                          "Select .zip / Images",
                          ".zip / 画像を選択"
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={deckImporting}
                        onClick={() => folderInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95 disabled:opacity-45"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        {tr(
                          locale,
                          "选择整个文件夹",
                          "Select Folder",
                          "フォルダを選択"
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadManifestTemplate}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)] active:scale-95"
                      >
                        <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                        {tr(
                          locale,
                          "下载 manifest.json 模板",
                          "Download manifest.json",
                          "manifest.json 雛形"
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Live WebP Transcoding & Thumbnail Progress Bar */}
                  {deckImporting && deckProgress && (
                    <div className="space-y-2 rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] p-4">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 font-medium text-[var(--accent-strong)]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {getProgressPhaseLabel(deckProgress.phase, locale)}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-primary)] tabular-nums">
                          {deckProgress.current} / {Math.max(deckProgress.total, 1)}{" "}
                          ({progressPct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                          style={{ width: `${Math.max(4, progressPct)}%` }}
                        />
                      </div>
                      {deckProgress.currentFile && (
                        <p className="truncate font-mono text-[10px] text-[var(--text-secondary)]">
                          {deckProgress.currentFile}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Error Banner */}
                  {deckError && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/45 bg-rose-500/15 p-3.5 text-xs text-rose-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{deckError}</span>
                    </div>
                  )}

                  {/* Post-Import Summary Card */}
                  {deckSummary && (
                    <div
                      data-testid="custom-deck-import-summary"
                      className="space-y-3 rounded-2xl border border-emerald-400/45 bg-emerald-500/12 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                {deckSummary.deck.nameZh}
                              </span>
                              <span className="rounded-full border border-emerald-400/45 bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                {tr(
                                  locale,
                                  `已匹配 ${deckSummary.matchedCount} / 78 张`,
                                  `Matched ${deckSummary.matchedCount} / 78`,
                                  `${deckSummary.matchedCount} / 78 枚を認識`
                                )}
                              </span>
                              {deckSummary.hasCustomBack && (
                                <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-strong)]">
                                  {tr(
                                    locale,
                                    "✦ 已检测到专属牌背",
                                    "✦ Custom Back Detected",
                                    "✦ 専用裏面を検出"
                                  )}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">
                              {deckSummary.matchedCount < 78
                                ? tr(
                                    locale,
                                    "已自动保存至浏览器本地并激活；未上传的牌面将由所选回退卡组平滑补齐。",
                                    "Saved locally and activated. Unuploaded cards gracefully fall back to your chosen built-in deck.",
                                    "ブラウザに保存し適用しました。未収録カードは代替デッキで自然に補完されます。"
                                  )
                                : tr(
                                    locale,
                                    "全套 78 张卡面已转码优化并保存到本地，现已立即生效！",
                                    "All 78 cards have been WebP-optimized, saved locally, and activated!",
                                    "全78枚のWebP最適化・ローカル保存が完了し、ただちに有効になりました！"
                                  )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid="custom-deck-apply-now"
                          onClick={() => {
                            setDeckId(deckSummary.deck.id);
                            soundEngine.playChime(prefs.soundEnabled);
                            onClose();
                          }}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] shadow-[0_4px_16px_var(--cloth-glow)] transition hover:brightness-110 active:scale-95"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {tr(locale, "立即使用", "Apply Now", "今すぐ適用")}
                        </button>
                      </div>

                      {deckSummary.unmatchedFiles.length > 0 && (
                        <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
                          <div className="text-[11px] font-medium text-amber-200">
                            {tr(
                              locale,
                              `以下 ${deckSummary.unmatchedFiles.length} 个文件未能匹配标准牌名（已跳过）：`,
                              `${deckSummary.unmatchedFiles.length} unmatched file(s) skipped:`,
                              `以下の${deckSummary.unmatchedFiles.length}件は命名規則に一致しなかったためスキップされました：`
                            )}
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {deckSummary.unmatchedFiles.slice(0, 12).map((fname) => (
                              <span
                                key={fname}
                                className="rounded-md bg-black/30 px-2 py-0.5 font-mono text-[10px] text-amber-100/85"
                              >
                                {fname}
                              </span>
                            ))}
                            {deckSummary.unmatchedFiles.length > 12 && (
                              <span className="text-[10px] text-amber-200/80">
                                +{deckSummary.unmatchedFiles.length - 12}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Existing Uploaded Custom Decks List */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)]">
                        {tr(
                          locale,
                          `已上传的自定义卡组（${customDecks.length}）`,
                          `Uploaded Custom Decks (${customDecks.length})`,
                          `登録済みカスタムデッキ（${customDecks.length}）`
                        )}
                      </h3>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {tr(
                          locale,
                          "本地 IndexedDB 持久保存",
                          "Persisted locally in IndexedDB",
                          "IndexedDBにローカル永続保存"
                        )}
                      </span>
                    </div>

                    {customDecks.length === 0 ? (
                      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                        {tr(
                          locale,
                          "暂未上传自定义卡组。上传 .zip 或图片文件夹后将在此管理与切换。",
                          "No custom decks uploaded yet. Drop a .zip or folder above to create your first custom deck.",
                          "カスタムデッキはまだありません。上から .zip やフォルダを追加して登録してください。"
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {customDecks.map((item) => {
                          const isActive = item.id === deck.id;
                          const sampleSlug =
                            item.availableSlugs?.[0] ?? "00-the-fool";
                          const previewUrl =
                            getCardThumbPath(item.id, sampleSlug) ||
                            getCardImagePath(item.id, sampleSlug) ||
                            item.backImage ||
                            withBasePath("/decks/rws/00-the-fool.webp");
                          const count = item.availableSlugs?.length ?? 0;

                          return (
                            <div
                              key={item.id}
                              className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                                isActive
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70"
                              }`}
                            >
                              <div
                                className="relative h-16 w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--border-accent)] bg-black/30"
                                style={
                                  item.aspectRatio
                                    ? {
                                        width: `${Math.round(64 * item.aspectRatio)}px`,
                                      }
                                    : undefined
                                }
                              >
                                <img
                                  src={previewUrl}
                                  alt={item.nameZh}
                                  className="h-full w-full object-cover"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                                  {item.nameZh}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                                  <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-medium text-[var(--accent-strong)]">
                                    {count}/78
                                  </span>
                                  {item.backImage && (
                                    <span className="rounded-full border border-[var(--border-subtle)] px-1.5 py-0.5">
                                      {tr(locale, "含牌背", "+ Back", "裏面あり")}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playCardFlip(prefs.soundEnabled);
                                    setDeckId(item.id);
                                  }}
                                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                                    isActive
                                      ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                                      : "border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] hover:brightness-110"
                                  }`}
                                >
                                  {isActive
                                    ? tr(locale, "使用中", "Active", "使用中")
                                    : tr(locale, "使用", "Use", "使う")}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingDeckId === item.id}
                                  onClick={() =>
                                    void handleDeleteDeck(
                                      item.id as CustomDeckId
                                    )
                                  }
                                  aria-label={tr(
                                    locale,
                                    `删除卡组 ${item.nameZh}`,
                                    `Delete deck ${item.nameZh}`,
                                    `デッキ ${item.nameZh} を削除`
                                  )}
                                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                                >
                                  {deletingDeckId === item.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TAB 2: CUSTOM CLOTH ==================== */}
              {activeTab === "cloth" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* Left: Dropzone + Live Real-Time Cloth Preview */}
                    <div className="space-y-3">
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setClothDragOver(true);
                        }}
                        onDragLeave={() => setClothDragOver(false)}
                        onDrop={handleClothDrop}
                        onClick={() => clothFileInputRef.current?.click()}
                        className={`cursor-pointer rounded-2xl border-2 border-dashed p-4 text-center transition ${
                          clothDragOver
                            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                            : "border-[var(--border-accent)]/60 bg-[var(--bg-surface)]/55 hover:border-[var(--accent)]"
                        }`}
                      >
                        <input
                          ref={clothFileInputRef}
                          data-testid="custom-cloth-file-input"
                          type="file"
                          accept="image/webp,image/png,image/jpeg,image/*"
                          onChange={handleClothInputChange}
                          aria-label={tr(
                            locale,
                            "选择自定义桌布图片",
                            "Choose custom reading cloth image",
                            "カスタムクロス画像を選択"
                          )}
                          className="hidden"
                        />
                        <div className="flex items-center justify-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                            <ImageIcon className="h-4 w-4" />
                          </span>
                          <div className="text-left">
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {clothFile
                                ? clothFile.name
                                : tr(
                                    locale,
                                    "点击或拖拽上传桌布图片",
                                    "Click or drop a cloth image",
                                    "クリックまたはドロップでクロス画像を選択"
                                  )}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {tr(
                                locale,
                                "推荐横屏 1920×1080 或 16:10 · .webp / .png / .jpg",
                                "Recommended 1920×1080 or 16:10 landscape · .webp / .png / .jpg",
                                "推奨：横長 1920×1080 / 16:10・.webp / .png / .jpg"
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* LIVE Real-Time Cloth & Cards Preview Box */}
                      <div
                        data-testid="custom-cloth-live-preview"
                        className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border shadow-lg"
                        style={{
                          borderColor: `${previewAccentHex}66`,
                          background: clothIsLight
                            ? "radial-gradient(ellipse at 50% 25%, #faf4e6 0%, #e6d9c2 100%)"
                            : "radial-gradient(ellipse at 50% 25%, #1d1833 0%, #090910 100%)",
                        }}
                      >
                        {clothPreviewUrl && (
                          <img
                            src={clothPreviewUrl}
                            alt={tr(
                              locale,
                              "桌布实时预览",
                              "Live cloth preview",
                              "クロスリアルタイムプレビュー"
                            )}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        )}

                        {/* Live Contrast Scrim */}
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 transition-colors duration-200"
                          style={{
                            backgroundColor: clothIsLight
                              ? `rgba(248, 243, 232, ${clothOverlayOpacity / 100})`
                              : `rgba(6, 7, 14, ${clothOverlayOpacity / 100})`,
                          }}
                        />

                        {/* Preview Badge */}
                        <div className="relative z-10 flex items-center justify-between px-3 pt-2.5">
                          <span
                            className="rounded-full border px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm"
                            style={{
                              borderColor: `${previewAccentHex}66`,
                              backgroundColor: clothIsLight
                                ? "rgba(255,251,242,0.78)"
                                : "rgba(10,10,18,0.65)",
                              color: previewAccentHex,
                            }}
                          >
                            {tr(
                              locale,
                              "实时桌面效果预览",
                              "Live Tabletop Preview",
                              "リアルタイム卓上プレビュー"
                            )}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-mono backdrop-blur-sm"
                            style={{
                              backgroundColor: clothIsLight
                                ? "rgba(255,251,242,0.75)"
                                : "rgba(10,10,18,0.6)",
                              color: clothIsLight ? "#2b2218" : "#f5efe2",
                            }}
                          >
                            {tr(locale, "遮罩", "Scrim", "透過")}{" "}
                            {clothOverlayOpacity}%
                          </span>
                        </div>

                        {/* Fanned Sample Tarot Cards on the Cloth */}
                        <div className="relative z-10 flex h-[64%] items-center justify-center">
                          <div className="flex items-center">
                            {PREVIEW_SAMPLE_CARDS.map((slug, idx) => (
                              <div
                                key={slug}
                                className="relative aspect-[7/12] h-24 overflow-hidden rounded-lg border bg-[#12101c] shadow-[0_12px_28px_rgba(0,0,0,0.5)] sm:h-28"
                                style={{
                                  borderColor: `${previewAccentHex}99`,
                                  marginLeft: idx === 0 ? 0 : -14,
                                  transform: `rotate(${(idx - 1) * 9}deg) translateY(${
                                    idx === 1 ? -4 : 3
                                  }px)`,
                                  zIndex: idx + 1,
                                }}
                              >
                                <img
                                  src={withBasePath(
                                    `/decks/rws/thumbs/${slug}.webp`
                                  )}
                                  alt={slug}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Bottom Readability Sample Strip */}
                        <div className="absolute inset-x-3 bottom-2.5 z-10 flex items-center justify-between gap-2">
                          <span
                            className="truncate font-display text-xs font-semibold"
                            style={{
                              color: clothIsLight ? "#261d14" : "#f5efe2",
                              textShadow: clothIsLight
                                ? "0 1px 6px rgba(255,255,255,0.7)"
                                : "0 1px 8px rgba(0,0,0,0.8)",
                            }}
                          >
                            {clothName.trim() ||
                              tr(
                                locale,
                                "我的专属占卜桌布",
                                "My Custom Reading Cloth",
                                "マイカスタムクロス"
                              )}
                          </span>
                          <span
                            className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: previewAccentHex,
                              color: clothIsLight ? "#faf6f0" : "#120e07",
                            }}
                          >
                            {tr(locale, "点缀色", "Accent", "アクセント")}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Cloth Style Controls */}
                    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
                      <div className="space-y-3.5">
                        <div className="space-y-1">
                          <label
                            htmlFor="custom-cloth-name"
                            className="block text-xs font-medium text-[var(--text-secondary)]"
                          >
                            {tr(locale, "桌布名称", "Cloth Name", "クロス名")}
                          </label>
                          <input
                            id="custom-cloth-name"
                            type="text"
                            value={clothName}
                            onChange={(e) => setClothName(e.target.value)}
                            placeholder={tr(
                              locale,
                              "例如：月光林间天鹅绒",
                              "e.g. Moonlit Forest Velvet",
                              "例：月夜の森ベルベット"
                            )}
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor="custom-cloth-tagline"
                            className="block text-xs font-medium text-[var(--text-secondary)]"
                          >
                            {tr(
                              locale,
                              "氛围寄语（可选）",
                              "Atmosphere Tagline (optional)",
                              "雰囲気メモ（任意）"
                            )}
                          </label>
                          <input
                            id="custom-cloth-tagline"
                            type="text"
                            value={clothTagline}
                            onChange={(e) => setClothTagline(e.target.value)}
                            placeholder={tr(
                              locale,
                              "静谧深林中的星光仪式感",
                              "Quiet starlight ambiance for evening spreads",
                              "静かな夜のリーディングに寄り添う光影"
                            )}
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </div>

                        {/* Tone: Dark Night / Light Day */}
                        <div className="space-y-1.5">
                          <span className="block text-xs font-medium text-[var(--text-secondary)]">
                            {tr(locale, "明暗基调", "Surface Tone", "明暗トーン")}
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setClothIsLight(false)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition ${
                                !clothIsLight
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--text-secondary)]"
                              }`}
                            >
                              <Moon className="h-3.5 w-3.5" />
                              {tr(locale, "暗夜深色", "Dark Night", "ダーク")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setClothIsLight(true)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition ${
                                clothIsLight
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--text-secondary)]"
                              }`}
                            >
                              <Sun className="h-3.5 w-3.5" />
                              {tr(locale, "日光浅色", "Light Day", "ライト")}
                            </button>
                          </div>
                        </div>

                        {/* Accent Color Preset */}
                        <div className="space-y-1.5">
                          <span className="block text-xs font-medium text-[var(--text-secondary)]">
                            {tr(locale, "点缀配色", "Accent Color", "アクセントカラー")}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {ACCENT_PRESETS.map((preset) => {
                              const selected = clothAccent === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => setClothAccent(preset.id)}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                                    selected
                                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                                      : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--text-secondary)] hover:border-[var(--border-accent)]"
                                  }`}
                                >
                                  <span
                                    className="h-3 w-3 rounded-full border border-white/30"
                                    style={{ backgroundColor: preset.swatch }}
                                  />
                                  {preset.label[locale]}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Overlay Scrim Opacity Slider */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor="custom-cloth-opacity"
                              className="font-medium text-[var(--text-secondary)]"
                            >
                              {tr(
                                locale,
                                "文字可读遮罩深度",
                                "Overlay Scrim Opacity",
                                "コントラスト遮光レイヤー"
                              )}
                            </label>
                            <span className="font-mono text-[11px] text-[var(--accent-strong)] tabular-nums">
                              {clothOverlayOpacity}%
                            </span>
                          </div>
                          <input
                            id="custom-cloth-opacity"
                            type="range"
                            min={15}
                            max={75}
                            step={1}
                            value={clothOverlayOpacity}
                            onChange={(e) =>
                              setClothOverlayOpacity(Number(e.target.value))
                            }
                            className="h-1.5 w-full cursor-pointer accent-[var(--accent)]"
                          />
                          <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                            <span>15%</span>
                            <span>{tr(locale, "推荐 40%", "Default 40%", "推奨 40%")}</span>
                            <span>75%</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid="custom-cloth-save-btn"
                        disabled={!clothFile || clothSaving}
                        onClick={() => void handleSaveCloth()}
                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] shadow-[0_6px_22px_var(--cloth-glow)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-45"
                      >
                        {clothSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                        {clothSaving
                          ? tr(locale, "正在优化并保存…", "Optimizing & Saving…", "最適化して保存中…")
                          : tr(locale, "保存并立即应用桌布", "Save & Apply Cloth", "保存して今すぐ適用")}
                      </button>
                    </div>
                  </div>

                  {clothError && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/45 bg-rose-500/15 p-3.5 text-xs text-rose-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{clothError}</span>
                    </div>
                  )}

                  {clothSavedName && (
                    <div
                      data-testid="custom-cloth-saved-banner"
                      className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-400/45 bg-emerald-500/12 px-4 py-3 text-xs text-emerald-200"
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        {tr(
                          locale,
                          `桌布「${clothSavedName}」已保存并立即应用到全站！`,
                          `Cloth "${clothSavedName}" saved and applied across the sanctuary!`,
                          `クロス「${clothSavedName}」を保存し、全画面へ即時適用しました！`
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-full border border-emerald-300/40 bg-emerald-400/20 px-3 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-400/30"
                      >
                        {tr(locale, "完成", "Done", "完了")}
                      </button>
                    </div>
                  )}

                  {/* Existing Custom Cloths List */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)]">
                      {tr(
                        locale,
                        `已上传的自定义桌布（${customCloths.length}）`,
                        `Uploaded Custom Cloths (${customCloths.length})`,
                        `登録済みカスタムクロス（${customCloths.length}）`
                      )}
                    </h3>

                    {customCloths.length === 0 ? (
                      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                        {tr(
                          locale,
                          "暂未上传自定义桌布。选择一张氛围背景图即可实时预览并保存。",
                          "No custom cloths uploaded yet. Pick an image above to preview and save.",
                          "カスタムクロスはまだありません。上から背景画像を選んでプレビュー・保存できます。"
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {customCloths.map((item) => {
                          const isActive = item.id === theme.id;
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                                isActive
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70"
                              }`}
                            >
                              <div
                                className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-white/20"
                                style={{
                                  background:
                                    item.cssVars["--cloth-gradient"] ??
                                    item.swatches[0],
                                }}
                              >
                                {item.customBackgroundImage && (
                                  <img
                                    src={item.customBackgroundImage}
                                    alt={item.nameZh}
                                    className="h-full w-full object-cover"
                                  />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                                  {item.nameZh}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                                  <span>
                                    {item.isLight
                                      ? tr(locale, "浅色", "Light", "ライト")
                                      : tr(locale, "深色", "Dark", "ダーク")}
                                  </span>
                                  <span>·</span>
                                  <span>
                                    {tr(locale, "遮罩", "Scrim", "遮光")}{" "}
                                    {item.customOverlayOpacity ?? 40}%
                                  </span>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playHoverTick(prefs.soundEnabled);
                                    setThemeId(item.id);
                                  }}
                                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                                    isActive
                                      ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                                      : "border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] hover:brightness-110"
                                  }`}
                                >
                                  {isActive
                                    ? tr(locale, "使用中", "Active", "使用中")
                                    : tr(locale, "使用", "Use", "使う")}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingClothId === item.id}
                                  onClick={() =>
                                    void handleDeleteCloth(
                                      item.id as CustomThemeId
                                    )
                                  }
                                  aria-label={tr(
                                    locale,
                                    `删除桌布 ${item.nameZh}`,
                                    `Delete cloth ${item.nameZh}`,
                                    `クロス ${item.nameZh} を削除`
                                  )}
                                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                                >
                                  {deletingClothId === item.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TAB 3: UPLOAD SPEC & GUIDE ==================== */}
              {activeTab === "spec" && (
                <div data-testid="custom-studio-spec-panel" className="space-y-4">
                  {/* Quick Spec Matrix Table */}
                  <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70">
                    <div className="border-b border-[var(--border-subtle)] px-4 py-2.5">
                      <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        {tr(
                          locale,
                          "核心资产规格速查表",
                          "Asset Specification Reference",
                          "アセット仕様クイックリファレンス"
                        )}
                      </h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/40 text-[11px] text-[var(--text-muted)]">
                            <th className="px-4 py-2.5 font-medium">
                              {tr(locale, "资产类型", "Asset Type", "アセット種別")}
                            </th>
                            <th className="px-4 py-2.5 font-medium">
                              {tr(locale, "推荐分辨率与比例", "Recommended Size & Ratio", "推奨解像度・比率")}
                            </th>
                            <th className="px-4 py-2.5 font-medium">
                              {tr(locale, "格式与体积建议", "Formats & Size Budget", "対応形式・容量目安")}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                              {tr(locale, "塔罗牌面（78 张）", "Tarot Faces (up to 78)", "タロットカード表面（最大78枚）")}
                            </td>
                            <td className="px-4 py-2.5">
                              <span className="font-mono text-[var(--accent-strong)]">
                                700×1200
                              </span>{" "}
                              (7:12) {tr(locale, "或", "or", "または")}{" "}
                              <span className="font-mono text-[var(--accent-strong)]">
                                848×1264
                              </span>{" "}
                              (~2:3)
                              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                {tr(
                                  locale,
                                  "竖版宽高比推荐 0.55–0.70，同套牌请保持一致比例",
                                  "Portrait ratio 0.55–0.70, keep consistent across all cards",
                                  "縦長比率 0.55〜0.70 推奨（全カード同一比率で統一）"
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-2.5">
                              .webp / .png / .jpg
                              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                {tr(
                                  locale,
                                  "单张原图 < 2 MB（自动转 WebP + 缩略图）",
                                  "< 2 MB/card raw (auto WebP + thumbs)",
                                  "1枚 2 MB未満推奨（自動でWebP＋サムネ生成）"
                                )}
                              </div>
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                              {tr(locale, "专属牌背（可选）", "Custom Card Back (optional)", "専用カード裏面（任意）")}
                            </td>
                            <td className="px-4 py-2.5">
                              {tr(
                                locale,
                                "与同套牌面完全一致的宽高比",
                                "Exact same aspect ratio as the deck faces",
                                "表面カードと完全同一のアスペクト比"
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              <code className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] text-[var(--accent-strong)]">
                                card-back.webp
                              </code>{" "}
                              /{" "}
                              <code className="rounded bg-[var(--bg-base)]/70 px-1.5 py-0.5 text-[11px]">
                                back.png
                              </code>
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                              {tr(locale, "占卜桌布背景", "Reading Cloth Background", "占術クロス背景")}
                            </td>
                            <td className="px-4 py-2.5">
                              <span className="font-mono text-[var(--accent-strong)]">
                                1920×1080
                              </span>{" "}
                              (16:9) {tr(locale, "或", "or", "または")}{" "}
                              <span className="font-mono text-[var(--accent-strong)]">
                                1920×1200
                              </span>{" "}
                              (16:10)
                            </td>
                            <td className="px-4 py-2.5">
                              .webp / .png / .jpg ({"<"} 8 MB)
                              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                {tr(
                                  locale,
                                  "低噪点柔和纹理搭配遮罩效果最佳",
                                  "Subtle low-noise textures pair best with scrim",
                                  "落ち着いた低ノイズ質感＋遮光レイヤーが最適"
                                )}
                              </div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Detailed Guidelines Checklist */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                        <FileArchive className="h-3.5 w-3.5 text-[var(--accent)]" />
                        {tr(
                          locale,
                          "1. 卡组打包方式与文件命名规范",
                          "1. Deck Package & Filename Convention",
                          "1. デッキ梱包形式とファイル命名規則"
                        )}
                      </h4>
                      <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        <li>
                          •{" "}
                          {tr(
                            locale,
                            "支持单个 .zip 压缩包（可含子目录）、多张图片或整个文件夹直接上传。",
                            "Upload a single .zip (nested folders OK), multiple images, or an entire folder.",
                            "単一 .zip（サブフォルダ可）、複数画像、またはフォルダ一括選択に対応。"
                          )}
                        </li>
                        <li>
                          •{" "}
                          {tr(
                            locale,
                            "标准英文 Slug 命名：",
                            "Canonical slugs: ",
                            "標準スラグ形式："
                          )}
                          <code className="rounded bg-[var(--bg-base)]/75 px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent-strong)]">
                            00-the-fool.webp
                          </code>{" "}
                          …{" "}
                          <code className="rounded bg-[var(--bg-base)]/75 px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent-strong)]">
                            77-king-of-pentacles.webp
                          </code>
                        </li>
                        <li>
                          •{" "}
                          {tr(
                            locale,
                            "或使用纯数字编号命名：",
                            "Or numeric shorthand: ",
                            "または数字連番："
                          )}
                          <code className="rounded bg-[var(--bg-base)]/75 px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent-strong)]">
                            00.png
                          </code>{" "}
                          …{" "}
                          <code className="rounded bg-[var(--bg-base)]/75 px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent-strong)]">
                            77.png
                          </code>
                          {tr(
                            locale,
                            "（00–21 大阿卡纳，22–35 权杖，36–49 圣杯，50–63 宝剑，64–77 星币）。",
                            " (00–21 Major, 22–35 Wands, 36–49 Cups, 50–63 Swords, 64–77 Pentacles).",
                            "（00–21 大アルカナ、22–35 ワンド、36–49 カップ、50–63 ソード、64–77 ペンタクル）。"
                          )}
                        </li>
                        <li>
                          •{" "}
                          {tr(
                            locale,
                            "支持部分上传（例如仅制作 22 张大阿卡纳 00–21），未上传牌面自动回退至所选内置卡组。",
                            "Partial decks (e.g. 22 Major Arcana 00–21) are supported with graceful fallback to Rider-Waite or Mucha.",
                            "部分デッキ（例：大アルカナ22枚のみ）も対応。未収録カードは既定デッキで自動補完されます。"
                          )}
                        </li>
                        <li>
                          •{" "}
                          {tr(
                            locale,
                            "可选随包放入 manifest.json 自动指定卡组名称、副标题、牌框风格与回退卡组。",
                            "Include an optional manifest.json to prefill deck title, subtitle, frame style, and fallback deck.",
                            "任意の manifest.json を同梱すると、デッキ名・説明・フレーム・代替設定を自動反映できます。"
                          )}
                        </li>
                      </ul>
                    </div>

                    <div className="flex flex-col justify-between gap-3">
                      <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                          <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
                          {tr(
                            locale,
                            "2. 桌布构图与可读性建议",
                            "2. Cloth Composition & Readability Tips",
                            "2. クロス構図と視認性のコツ"
                          )}
                        </h4>
                        <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          <li>
                            •{" "}
                            {tr(
                              locale,
                              "优先选择横屏 1920×1080 或 1920×1200 的细腻织物、大理石、星空或羊皮纸纹理。",
                              "Prefer landscape 1920×1080 or 1920×1200 soft fabrics, starfields, marble, or parchment.",
                              "横長 1920×1080 / 1920×1200 の布地・星空・大理石・羊皮紙テクスチャがおすすめです。"
                            )}
                          </li>
                          <li>
                            •{" "}
                            {tr(
                              locale,
                              "避免高饱和噪点过密的图案，并配合 30%–55% 遮罩深度确保卡面与文字清晰易读。",
                              "Avoid busy high-contrast clutter; pair with a 30%–55% scrim for crisp card and text legibility.",
                              "コントラストが強すぎる柄は避け、30%〜55%の遮光レイヤーで文字とカードの視認性を保ちましょう。"
                            )}
                          </li>
                        </ul>
                      </div>

                      {/* Privacy & Local Storage Guarantee */}
                      <div className="rounded-2xl border border-[var(--border-accent)]/60 bg-[var(--accent-soft)] p-4">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-strong)]">
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                          {tr(
                            locale,
                            "隐私与本地存储说明",
                            "100% Local Privacy Guarantee",
                            "プライバシーとローカル保存について"
                          )}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {tr(
                            locale,
                            "所有自定义卡组与桌布均在浏览器内完成 WebP 转码并安全存储于本机 IndexedDB，绝不会上传至任何远程服务器，刷新或离线亦可随时使用。",
                            "All custom decks and cloths are WebP-transcoded in your browser and stored strictly in local IndexedDB. Nothing is ever uploaded to a remote server.",
                            "アップロードしたデッキやクロスはすべてブラウザ内でWebP変換され、端末のIndexedDBにのみ保存されます。外部サーバーへ送信されることはありません。"
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Jump Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 p-3.5">
                    <button
                      type="button"
                      onClick={handleDownloadManifestTemplate}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-base)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                    >
                      <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {tr(
                        locale,
                        "下载 manifest.json 模板",
                        "Download manifest.json Template",
                        "manifest.json テンプレートをダウンロード"
                      )}
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab("deck")}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {tr(locale, "去上传卡组", "Upload Deck", "デッキをアップロード")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("cloth")}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] transition hover:brightness-110"
                      >
                        <Palette className="h-3.5 w-3.5" />
                        {tr(locale, "去上传桌布", "Upload Cloth", "クロスをアップロード")}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
