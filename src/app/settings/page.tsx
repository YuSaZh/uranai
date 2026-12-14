"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Palette,
  Layers,
  Volume2,
  Vibrate,
  Compass,
  RotateCcw,
  Sparkles,
  Eye,
  EyeOff,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  Mail,
  Lock,
  ShieldCheck,
  Sun,
  Moon,
  Filter,
  Globe,
  Download,
  Upload,
  Plus,
  BookOpen,
  Trash2,
  Wand2,
} from "lucide-react";
import { useUranai } from "@/context/UranaiProvider";
import { getCardImagePath, getCardThumbPath } from "@/data/decks";
import { TAROT_CARDS } from "@/data/tarot-cards";
import { IS_STATIC_EXPORT, withBasePath } from "@/lib/base-path";
import {
  CORS_FRIENDLY_PROVIDERS,
  testBrowserDirectConnection,
} from "@/lib/ai-reading";
import {
  deleteCustomCloth,
  deleteCustomDeck,
} from "@/lib/custom-assets";
import { soundEngine } from "@/lib/sound";
import { getPoolCardIds } from "@/lib/deck-pool";
import {
  exportReadingsToJson,
  getLocalDateKey,
  parseImportedReadings,
} from "@/lib/storage";
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  getDeckPoolSummary,
  localizeDeck,
  localizeTheme,
  tr,
} from "@/lib/i18n";
import { ClothDetailControls } from "@/components/settings/ClothDetailControls";
import {
  CustomStudioModal,
  type CustomStudioTab,
} from "@/components/custom/CustomStudioModal";
import { DeckPoolModal } from "@/components/tarot/DeckPoolModal";
import {
  getGyroDiagnostics,
  requestGyroPermission,
  type GyroPermissionResult,
} from "@/lib/gyroscope";
import type {
  AiConfig,
  CustomDeckId,
  CustomThemeId,
} from "@/types/tarot";

const MODEL_PRESETS = [
  "gpt-4o-mini",
  "deepseek-chat",
  "gemini-2.5-flash",
  "openai/gpt-4o-mini",
  "Qwen/Qwen2.5-72B-Instruct",
];

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  extra?: React.ReactNode;
}

function ToggleRow({
  icon,
  title,
  description,
  checked,
  onChange,
  extra,
}: ToggleRowProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
          {icon}
        </div>
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-[var(--text-primary)]">
            {title}
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
          {extra && <div className="pt-2">{extra}</div>}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 self-end items-center rounded-full border transition-colors sm:self-center ${
          checked
            ? "border-[var(--accent)] bg-[var(--accent)]"
            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full shadow-md transition-transform ${
            checked
              ? "translate-x-6 bg-[var(--accent-contrast)]"
              : "translate-x-1 bg-[var(--text-muted)]"
          }`}
        />
      </button>
    </div>
  );
}

interface TestConnectionResponse {
  ok?: boolean;
  model?: string;
  error?: string;
}

export default function SettingsPage() {
  const {
    locale,
    setLocale,
    prefs,
    theme,
    deck,
    customDecks,
    customCloths,
    allDecks,
    allThemes,
    aiConfig,
    readings,
    user,
    supabaseEnabled,
    syncState,
    syncError,
    setThemeId,
    setDeckId,
    updatePrefs,
    updateClothDetail,
    updateDeckPool,
    setAiConfig,
    refreshCustomAssets,
    importReadings,
    signIn,
    signUp,
    signOut,
    syncNow,
  } = useUranai();

  const [showApiKey, setShowApiKey] = useState(false);
  const [deckPoolOpen, setDeckPoolOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<CustomStudioTab | null>(null);
  const [deletingCustomId, setDeletingCustomId] = useState<string | null>(null);
  const [testingAi, setTestingAi] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [backupBanner, setBackupBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveAiMode: AiConfig["mode"] = IS_STATIC_EXPORT
    ? "custom"
    : aiConfig.mode;

  const localizedThemes = useMemo(
    () => allThemes.map((t) => localizeTheme(t, locale)),
    [allThemes, locale]
  );
  const localizedDecks = useMemo(
    () => allDecks.map((d) => localizeDeck(d, locale)),
    [allDecks, locale]
  );
  const poolSummary = useMemo(
    () => getDeckPoolSummary(prefs.deckPool, locale),
    [locale, prefs.deckPool]
  );
  const poolCardCount = useMemo(
    () => getPoolCardIds(prefs.deckPool, TAROT_CARDS).length,
    [prefs.deckPool]
  );

  const [gyroStatus, setGyroStatus] = useState<GyroPermissionResult | null>(null);
  const [requestingGyro, setRequestingGyro] = useState(false);
  const [liveGyroAngles, setLiveGyroAngles] = useState<{
    beta: number;
    gamma: number;
  } | null>(null);

  React.useEffect(() => {
    const diag = getGyroDiagnostics();
    if (!diag.isSecureContext) {
      setGyroStatus("insecure");
    }
  }, []);

  React.useEffect(() => {
    if (!prefs.gyroEnabled || typeof window === "undefined" || !window.isSecureContext) {
      setLiveGyroAngles(null);
      return;
    }
    const onOrient = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      setLiveGyroAngles({
        beta: Math.round(event.beta),
        gamma: Math.round(event.gamma),
      });
    };
    window.addEventListener("deviceorientation", onOrient, { passive: true });
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [prefs.gyroEnabled, gyroStatus]);

  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const updateAiField = <K extends keyof AiConfig>(key: K, value: AiConfig[K]) => {
    setAiConfig({
      ...aiConfig,
      ...(IS_STATIC_EXPORT ? { mode: "custom" as const } : {}),
      [key]: value,
    });
    setTestResult(null);
  };

  const handleDeleteCustomDeckQuick = async (id: CustomDeckId) => {
    setDeletingCustomId(id);
    try {
      await deleteCustomDeck(id);
      await refreshCustomAssets();
      if (deck.id === id) setDeckId("rider-waite");
      soundEngine.playHoverTick(prefs.soundEnabled);
    } finally {
      setDeletingCustomId(null);
    }
  };

  const handleDeleteCustomClothQuick = async (id: CustomThemeId) => {
    setDeletingCustomId(id);
    try {
      await deleteCustomCloth(id);
      await refreshCustomAssets();
      if (theme.id === id) setThemeId("celestial-velvet");
      soundEngine.playHoverTick(prefs.soundEnabled);
    } finally {
      setDeletingCustomId(null);
    }
  };

  const handleRequestGyro = async () => {
    setRequestingGyro(true);
    try {
      const result = await requestGyroPermission();
      setGyroStatus(result);
      if (result === "granted") {
        updatePrefs({ gyroEnabled: true });
        soundEngine.playChime(prefs.soundEnabled);
      }
    } finally {
      setRequestingGyro(false);
    }
  };

  const handleToggleGyro = async (next: boolean) => {
    updatePrefs({ gyroEnabled: next });
    if (next) {
      const result = await requestGyroPermission();
      setGyroStatus(result);
      if (result === "granted") {
        soundEngine.playChime(prefs.soundEnabled);
      }
    }
  };

  const handleTestAiConnection = async () => {
    setTestingAi(true);
    setTestResult(null);
    try {
      if (IS_STATIC_EXPORT || effectiveAiMode === "custom") {
        const result = await testBrowserDirectConnection(
          {
            baseUrl: aiConfig.baseUrl,
            apiKey: aiConfig.apiKey,
            model: aiConfig.model,
          },
          locale
        );
        if (result.ok) {
          soundEngine.playChime(prefs.soundEnabled);
        }
        setTestResult(result);
        return;
      }

      const res = await fetch("/api/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testOnly: true,
          locale,
          customAi: aiConfig,
        }),
      });
      const data = (await res.json()) as TestConnectionResponse;
      if (res.ok && data.ok) {
        soundEngine.playChime(prefs.soundEnabled);
        const resolvedModel = data.model || aiConfig.model;
        setTestResult({
          ok: true,
          message: tr(
            locale,
            `连接成功！模型「${resolvedModel}」响应正常。`,
            `Connected! Model "${resolvedModel}" responded normally.`,
            `接続成功！モデル「${resolvedModel}」の応答を確認しました。`
          ),
        });
      } else {
        setTestResult({
          ok: false,
          message:
            data.error ||
            tr(
              locale,
              `测试失败（HTTP ${res.status}）`,
              `Connection test failed (HTTP ${res.status})`,
              `接続テストに失敗しました（HTTP ${res.status}）`
            ),
        });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : tr(
                locale,
                "网络连接失败，请稍后重试。",
                "Network connection failed. Please try again later.",
                "ネットワーク接続に失敗しました。しばらくしてから再度お試しください。"
              ),
      });
    } finally {
      setTestingAi(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      setAuthMessage({
        type: "error",
        text: tr(
          locale,
          "请输入有效的邮箱地址，且密码长度不少于 6 位。",
          "Please enter a valid email address and a password of at least 6 characters.",
          "有効なメールアドレスと6文字以上のパスワードを入力してください。"
        ),
      });
      return;
    }

    setAuthLoading(true);
    setAuthMessage(null);
    try {
      if (authMode === "signin") {
        const res = await signIn(email, password);
        if (res.ok) {
          setAuthMessage({
            type: "success",
            text: tr(
              locale,
              "登录成功，正在同步云端记录…",
              "Signed in! Syncing cloud records…",
              "サインイン完了。クラウド履歴を同期しています…"
            ),
          });
          setPassword("");
        } else {
          setAuthMessage({
            type: "error",
            text:
              res.error ||
              tr(
                locale,
                "登录失败，请检查账号密码。",
                "Sign-in failed. Please check your email and password.",
                "サインインに失敗しました。メールアドレスとパスワードをご確認ください。"
              ),
          });
        }
      } else {
        const res = await signUp(email, password);
        if (res.ok) {
          setAuthMessage({
            type: "success",
            text: res.needsConfirmation
              ? tr(
                  locale,
                  "注册成功！请查收邮箱中的验证链接后登录。",
                  "Account created! Check your inbox for the verification link before signing in.",
                  "登録が完了しました。届いた確認メールのリンクから認証後、サインインしてください。"
                )
              : tr(
                  locale,
                  "注册并登录成功，云端同步已开启！",
                  "Account created and signed in—cloud sync is now active!",
                  "アカウント作成とサインインが完了し、クラウド同期が有効になりました！"
                ),
          });
          setPassword("");
        } else {
          setAuthMessage({
            type: "error",
            text:
              res.error ||
              tr(
                locale,
                "注册失败，请稍后重试。",
                "Sign-up failed. Please try again later.",
                "アカウント登録に失敗しました。しばらくしてから再度お試しください。"
              ),
          });
        }
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleExportBackup = () => {
    const json = exportReadingsToJson(readings);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `uranai-readings-${getLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    soundEngine.playHoverTick(prefs.soundEnabled);
    setBackupBanner({
      type: "success",
      text: tr(
        locale,
        `已导出 ${readings.length} 条占卜记录到本地 JSON 文件。`,
        `Exported ${readings.length} reading ${readings.length === 1 ? "record" : "records"} to JSON.`,
        `${readings.length}件の鑑定履歴をJSONファイルとして保存しました。`
      ),
    });
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseImportedReadings(text, locale);
      if (!parsed.ok) {
        setBackupBanner({
          type: "error",
          text: parsed.error,
        });
        return;
      }

      const importedCount = importReadings(parsed.readings);
      soundEngine.playChime(prefs.soundEnabled);
      setBackupBanner({
        type: "success",
        text: tr(
          locale,
          `成功导入并合并 ${importedCount} 条占卜记录。`,
          `Successfully imported and merged ${importedCount} reading ${importedCount === 1 ? "record" : "records"}.`,
          `${importedCount}件の鑑定履歴をインポート・統合しました。`
        ),
      });
    } catch {
      setBackupBanner({
        type: "error",
        text: tr(
          locale,
          "读取导入文件失败，请稍后重试。",
          "Failed to read the selected file. Please try again.",
          "ファイルの読み込みに失敗しました。もう一度お試しください。"
        ),
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="space-y-1.5">
        <p className="font-display text-xs tracking-[0.26em] text-[var(--accent)] uppercase">
          Sanctuary Preferences
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-wide text-[var(--text-primary)] sm:text-3xl">
          {tr(locale, "殿堂设置与偏好", "Sanctuary Preferences", "設定とカスタマイズ")}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {tr(
            locale,
            "定制你的界面语言、占卜桌布、典藏卡组、触感仪式、AI 推理接口与云端多端同步。",
            "Customize your display language, reading cloths, decks, tactile rituals, AI endpoints, and cloud sync.",
            "表示言語、占術クロス、デッキ、触覚演出、AI設定、クラウド同期を自在にカスタマイズできます。"
          )}
        </p>
      </header>

      {/* Section 0: Language / 语言 / 言語 */}
      <section className="uranai-glass gold-shimmer-border rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Globe className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                {tr(locale, "界面语言 · Language", "Display Language", "表示言語 · Language")}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {tr(
                  locale,
                  "支持简体中文、English 与日本語，全站牌义与 AI 解读语言同步切换",
                  "Switch interface, tarot card meanings, and AI readings between Chinese, English, and Japanese.",
                  "UI・タロット解説・AI鑑定の表示言語を日本語・英語・中国語から即時切り替えできます。"
                )}
              </p>
            </div>
          </div>

          {!prefs.locale && (
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-2.5 py-1 text-[11px] text-[var(--text-muted)]">
              {tr(locale, "已自动匹配浏览器语言", "Auto-detected from browser", "ブラウザ言語を自動検出")}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {SUPPORTED_LOCALES.map((code) => {
            const meta = LOCALE_META[code];
            const active = locale === code;
            const subtext =
              code === "zh"
                ? "Simplified Chinese"
                : code === "en"
                  ? "International English"
                  : "Japanese";

            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  soundEngine.playHoverTick(prefs.soundEnabled);
                  setLocale(code);
                }}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition active:scale-[0.99] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/60 shadow-[0_0_20px_var(--cloth-glow)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-accent)]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-bold ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-base)]/60 text-[var(--accent)]"
                    }`}
                  >
                    {meta.shortLabel}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display truncate text-sm font-semibold text-[var(--text-primary)]">
                      {meta.nativeLabel}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                      {subtext}
                    </div>
                  </div>
                </div>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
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
      </section>

      {/* Section 0.5: Custom Deck & Cloth Upload Studio */}
      <section
        id="custom-studio"
        className="uranai-glass gold-shimmer-border scroll-mt-24 rounded-3xl p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Wand2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                {tr(
                  locale,
                  "自定义卡组与桌布工坊",
                  "Custom Deck & Cloth Studio",
                  "カスタムデッキ＆クロス工房"
                )}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {tr(
                  locale,
                  "上传专属 .zip 塔罗卡组与占卜桌布图片，浏览器本地 WebP 优化并持久保存",
                  "Upload personal .zip tarot decks and reading cloth images—WebP-optimized and stored locally in your browser.",
                  "独自の.zipタロットデッキやクロス画像を登録可能。ブラウザ内でWebP最適化してローカル保存します。"
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent-strong)]">
              {tr(
                locale,
                `${customDecks.length} 套自定义卡组`,
                `${customDecks.length} Custom Deck${customDecks.length === 1 ? "" : "s"}`,
                `カスタムデッキ ${customDecks.length}`
              )}
            </span>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-2.5 py-0.5 text-[var(--text-secondary)]">
              {tr(
                locale,
                `${customCloths.length} 款自定义桌布`,
                `${customCloths.length} Custom Cloth${customCloths.length === 1 ? "" : "s"}`,
                `カスタムクロス ${customCloths.length}`
              )}
            </span>
          </div>
        </div>

        {/* Studio Launch Buttons */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            data-testid="settings-open-studio-deck"
            onClick={() => {
              soundEngine.playHoverTick(prefs.soundEnabled);
              setStudioTab("deck");
            }}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-accent)] bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] shadow-[0_6px_20px_var(--cloth-glow)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <Upload className="h-3.5 w-3.5" />
            {tr(locale, "上传自定义卡组", "Upload Custom Deck", "カスタムデッキを追加")}
          </button>

          <button
            type="button"
            data-testid="settings-open-studio-cloth"
            onClick={() => {
              soundEngine.playHoverTick(prefs.soundEnabled);
              setStudioTab("cloth");
            }}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-strong)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <Palette className="h-3.5 w-3.5" />
            {tr(locale, "上传自定义桌布", "Upload Custom Cloth", "カスタムクロスを追加")}
          </button>

          <button
            type="button"
            data-testid="settings-open-studio-spec"
            onClick={() => {
              soundEngine.playHoverTick(prefs.soundEnabled);
              setStudioTab("spec");
            }}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-4 py-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)] active:scale-[0.99]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
            {tr(locale, "查看上传规范", "View Upload Guide", "アップロード仕様を見る")}
          </button>
        </div>

        {/* Quick Use / Delete Chips for Uploaded Custom Assets */}
        {(customDecks.length > 0 || customCloths.length > 0) && (
          <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5">
            {customDecks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  {tr(locale, "我的卡组：", "My Decks:", "マイデッキ：")}
                </span>
                {customDecks.map((item) => {
                  const active = item.id === deck.id;
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex items-center gap-1 rounded-full border py-1 pr-1.5 pl-3 text-xs ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playCardFlip(prefs.soundEnabled);
                          setDeckId(item.id);
                        }}
                        className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--text-primary)]"
                      >
                        <Layers className="h-3 w-3 text-[var(--accent)]" />
                        <span className="max-w-[9rem] truncate">{item.nameZh}</span>
                        <span className="text-[10px] opacity-75">
                          {item.availableSlugs?.length ?? 0}/78
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingCustomId === item.id}
                        onClick={() =>
                          void handleDeleteCustomDeckQuick(item.id as CustomDeckId)
                        }
                        aria-label={tr(
                          locale,
                          `删除卡组 ${item.nameZh}`,
                          `Delete deck ${item.nameZh}`,
                          `デッキ ${item.nameZh} を削除`
                        )}
                        className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        {deletingCustomId === item.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {customCloths.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  {tr(locale, "我的桌布：", "My Cloths:", "マイクロス：")}
                </span>
                {customCloths.map((item) => {
                  const active = item.id === theme.id;
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex items-center gap-1 rounded-full border py-1 pr-1.5 pl-3 text-xs ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playHoverTick(prefs.soundEnabled);
                          setThemeId(item.id);
                        }}
                        className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--text-primary)]"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/30"
                          style={{ backgroundColor: item.swatches[2] }}
                        />
                        <span className="max-w-[9rem] truncate">{item.nameZh}</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingCustomId === item.id}
                        onClick={() =>
                          void handleDeleteCustomClothQuick(
                            item.id as CustomThemeId
                          )
                        }
                        aria-label={tr(
                          locale,
                          `删除桌布 ${item.nameZh}`,
                          `Delete cloth ${item.nameZh}`,
                          `クロス ${item.nameZh} を削除`
                        )}
                        className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        {deletingCustomId === item.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section 1: Cloth & Theme Presets */}
      <section className="uranai-glass rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Palette className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                {tr(locale, "占卜桌布与视觉主题", "Reading Cloth & Visual Themes", "占術クロスとビジュアルテーマ")}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {tr(
                  locale,
                  `${localizedThemes.length} 款专属织物与光影氛围，轻触即刻流转全局视觉`,
                  `${localizedThemes.length} signature fabrics & lighting atmospheres—tap to transform the entire sanctuary.`,
                  `${localizedThemes.length}種類の専用クロスと光影テーマ。タップで画面全体の雰囲気を切り替えられます。`
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playHoverTick(prefs.soundEnabled);
              setStudioTab("cloth");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            {tr(locale, "上传桌布", "Add Cloth", "クロス追加")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {localizedThemes.map((preset) => {
            const active = preset.id === theme.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  soundEngine.playHoverTick(prefs.soundEnabled);
                  setThemeId(preset.id);
                }}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border p-3.5 text-left transition active:scale-[0.99] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/60 shadow-[0_0_24px_var(--cloth-glow)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-accent)]"
                }`}
              >
                {/* Cloth fabric preview swatch banner (with custom image thumbnail when available) */}
                <div
                  className="relative mb-3 h-14 w-full overflow-hidden rounded-xl border border-white/15"
                  style={{ background: preset.cssVars["--cloth-gradient"] }}
                >
                  {preset.isCustom && preset.customBackgroundImage && (
                    <>
                      <img
                        src={preset.customBackgroundImage}
                        alt={preset.nameZh}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          backgroundColor: preset.isLight
                            ? `rgba(248,243,232,${(preset.customOverlayOpacity ?? 40) / 150})`
                            : `rgba(6,7,14,${(preset.customOverlayOpacity ?? 40) / 140})`,
                        }}
                      />
                    </>
                  )}
                  <div className="relative z-10 flex h-full items-center justify-between px-3">
                    <div className="flex items-center -space-x-1.5">
                      {preset.swatches.map((hex, idx) => (
                        <span
                          key={idx}
                          className="h-5 w-5 rounded-full border border-white/30 shadow"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      {preset.isCustom && (
                        <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-[#f5df94] backdrop-blur-sm">
                          {tr(locale, "自定义", "Custom", "カスタム")}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 text-[10px] text-white/90 backdrop-blur-sm">
                        {preset.isLight ? (
                          <>
                            <Sun className="h-2.5 w-2.5" />
                            {tr(locale, "日间", "Daylight", "昼光")}
                          </>
                        ) : (
                          <>
                            <Moon className="h-2.5 w-2.5" />
                            {tr(locale, "夜色", "Nocturne", "夜色")}
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {preset.nameZh}
                    </div>
                    <div className="text-[11px] text-[var(--accent)]">
                      {preset.clothNameZh}
                    </div>
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {preset.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Hyper-Realistic Reading Cloth Texture & Lighting Details */}
        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)]">
                {tr(
                  locale,
                  "桌布拟真材质与光影精调",
                  "Cloth Texture & Lighting Workshop",
                  "クロス質感・ライティング微調整"
                )}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {tr(
                  locale,
                  "自由组合丝绒 / 亚麻 / 提花锦缎 / 麂皮 / 织金星纱肌理、立体褶皱、金线刺绣与烛光氛围，全站及虚拟桌面实时生效",
                  "Combine velvet, linen, silk brocade, suede, or gilded twill with 3D drape folds, gold embroidery, and ambient lighting across every view.",
                  "ベルベット・リネン・錦織・スエード・金糸ツイルの質感、ドレープ陰影、金糸刺繍、照明を全画面とバーチャル卓にリアルタイム反映します。"
                )}
              </p>
            </div>
          </div>

          <ClothDetailControls
            theme={theme}
            detail={prefs.clothDetail}
            soundEnabled={prefs.soundEnabled}
            onChange={updateClothDetail}
            onApplyPreset={(settings) => updateClothDetail(settings)}
          />
        </div>
      </section>

      {/* Section 2: Tarot Deck Selection */}
      <section className="uranai-glass rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Layers className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                {tr(locale, "塔罗卡组选择", "Tarot Deck Selection", "タロットデッキ選択")}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {tr(
                  locale,
                  "数据驱动式卡组体系，随时切换内置典藏与自定义上传卡组",
                  "Switch full card artwork styles and custom card backs across all modes.",
                  "すべてのモードで使用するカードのアートワークと専用裏面をいつでも切り替えられます。"
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playHoverTick(prefs.soundEnabled);
              setStudioTab("deck");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            {tr(locale, "上传卡组", "Add Deck", "デッキ追加")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {localizedDecks.map((item) => {
            const active = item.id === deck.id;
            const defaultSlugs = ["00-the-fool", "02-the-high-priestess", "19-the-sun"];
            const sampleSlugs =
              item.isCustom && item.availableSlugs && item.availableSlugs.length > 0
                ? [
                    ...item.availableSlugs.slice(0, 3),
                    ...defaultSlugs.filter(
                      (s) => !item.availableSlugs?.includes(s)
                    ),
                  ].slice(0, 3)
                : defaultSlugs;
            const previewUrls = sampleSlugs.map(
              (slug) =>
                getCardThumbPath(item.id, slug) ||
                getCardImagePath(item.id, slug) ||
                withBasePath(`/decks/rws/${slug}.webp`)
            );

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip(prefs.soundEnabled);
                  setDeckId(item.id);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/60 shadow-[0_0_24px_var(--cloth-glow)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-accent)]"
                }`}
              >
                {/* Live miniature card fan preview */}
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="relative flex h-24 items-center pl-2">
                    {previewUrls.map((url, idx) => (
                      <div
                        key={`${item.id}-${idx}`}
                        className={`relative h-[86px] ${item.aspectClass} overflow-hidden rounded-lg border border-[var(--border-accent)] bg-black/30 shadow-lg transition-transform duration-300 group-hover:-translate-y-1`}
                        style={{
                          marginLeft: idx === 0 ? 0 : -16,
                          transform: `rotate(${(idx - 1) * 7}deg)`,
                          zIndex: idx + 1,
                          ...(item.aspectRatio
                            ? { aspectRatio: String(item.aspectRatio) }
                            : {}),
                        }}
                      >
                        <img
                          src={url}
                          alt={`${item.nameZh} ${tr(locale, "预览", "Preview", "プレビュー")} ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                    {item.backImage && (
                      <div
                        className={`relative h-[86px] ${item.aspectClass} overflow-hidden rounded-lg border border-[var(--accent)] bg-black/40 shadow-lg`}
                        style={{
                          marginLeft: -16,
                          transform: "rotate(12deg)",
                          zIndex: 4,
                          ...(item.aspectRatio
                            ? { aspectRatio: String(item.aspectRatio) }
                            : {}),
                        }}
                      >
                        <img
                          src={item.backImage}
                          alt={`${item.nameZh} ${tr(locale, "专属牌背", "Card Back", "専用裏面")}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    {active && <Check className="h-4 w-4" />}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {item.nameZh}
                    </span>
                    {item.isCustom && (
                      <span className="rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/20 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-strong)]">
                        {tr(locale, "自定义", "Custom", "カスタム")}
                      </span>
                    )}
                    <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--accent-strong)]">
                      {item.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--accent)]">
                    {locale === "en" || item.isCustom
                      ? item.subtitle
                      : `${item.nameEn} · ${item.subtitle}`}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Tactile & Ritual Settings */}
      <section className="uranai-glass rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
            <Compass className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
              {tr(locale, "拟真触感与仪式设置", "Tactile & Ritual Settings", "触覚演出と占術ルール")}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {tr(
                locale,
                "调节洗牌纸张声效、触觉震动、手机陀螺仪追光与逆位抽牌规则",
                "Configure card shuffle audio, haptics, gyroscope foil sheen, reversed cards, and deck pool.",
                "シャッフル音・バイブレーション・ジャイロ光沢・逆位置ルール・デッキ構成を設定します。"
              )}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <ToggleRow
            icon={<Volume2 className="h-4 w-4" />}
            title={tr(locale, "Web Audio 拟真音效", "Procedural Web Audio SFX", "Web Audio リアル効果音")}
            description={tr(
              locale,
              "洗牌叠纸摩挲声、扇形滑牌轻响、3D 翻牌共鸣与成阵星铃。",
              "Tactile cardstock shuffles, fan glides, 3D card flips, and spread completion chimes.",
              "紙の擦れるシャッフル音、扇状のスライド音、3Dカード反転と星鈴の響きを再生します。"
            )}
            checked={prefs.soundEnabled}
            onChange={(next) => {
              updatePrefs({ soundEnabled: next });
              if (next) soundEngine.playChime(true);
            }}
          />

          <ToggleRow
            icon={<Vibrate className="h-4 w-4" />}
            title={tr(locale, "手机触觉震动反馈", "Mobile Haptic Feedback", "触覚バイブレーション")}
            description={tr(
              locale,
              "在支持震动的移动设备上，于切牌、选牌与翻牌瞬间给予轻柔触感。",
              "Subtle tactile pulse on supported mobile devices when cutting, drawing, or flipping cards.",
              "対応モバイル端末でカット・ドロー・カード反転時に繊細な振動フィードバックを行います。"
            )}
            checked={prefs.hapticsEnabled}
            onChange={(next) => {
              updatePrefs({ hapticsEnabled: next });
              if (next && typeof navigator !== "undefined" && "vibrate" in navigator) {
                navigator.vibrate(14);
              }
            }}
          />

          <ToggleRow
            icon={<Compass className="h-4 w-4" />}
            title={tr(locale, "陀螺仪烫金追光", "Gyroscope Specular Foil Sheen", "ジャイロ連動・箔押し光沢")}
            description={tr(
              locale,
              "轻晃手机即可令 3D 塔罗牌随角度倾斜并折射细腻的金箔光泽。",
              "Tilt your phone to gently angle 3D tarot cards and catch shimmering metallic foil highlights.",
              "スマホを傾けるだけで3Dタロットカードが傾き、繊細な金箔の光沢がリアルタイムに反射します。"
            )}
            checked={prefs.gyroEnabled}
            onChange={(next) => {
              void handleToggleGyro(next);
            }}
            extra={
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRequestGyro}
                    disabled={requestingGyro}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95 disabled:opacity-50"
                  >
                    {requestingGyro ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Compass className="h-3.5 w-3.5" />
                    )}
                    {tr(locale, "授权手机陀螺仪", "Authorize Gyroscope", "ジャイロセンサーを許可")}
                  </button>
                  {liveGyroAngles && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                      {tr(locale, "实时传感", "Live", "センサー")} β {liveGyroAngles.beta}° · γ {liveGyroAngles.gamma}°
                    </span>
                  )}
                </div>
                {gyroStatus === "granted" && (
                  <span className="text-xs text-emerald-400">
                    {tr(
                      locale,
                      "✦ 已授权陀螺仪追光，轻晃手机即可在卡面看到动态反光",
                      "✦ Gyroscope authorized—tilt your device to see dynamic foil reflections on cards.",
                      "✦ ジャイロセンサーが許可されました。端末を傾けるとカードに光沢が反射します。"
                    )}
                  </span>
                )}
                {gyroStatus === "insecure" && (
                  <span className="text-xs leading-relaxed text-amber-300">
                    {tr(
                      locale,
                      "当前通过 HTTP 打开，iOS 与现代浏览器仅允许 HTTPS 安全域名访问陀螺仪传感器；为站点配置 HTTPS 后即可开启，当前自动使用触控倾斜追光。",
                      "Currently opened over HTTP. Modern browsers require HTTPS for gyroscope access; touch/pointer tilt sheen is active automatically.",
                      "現在HTTPで開いています。iOSや最新ブラウザではHTTPS環境でのみジャイロセンサーが利用可能です（現在はタッチ傾き光沢が自動有効です）。"
                    )}
                  </span>
                )}
                {gyroStatus === "denied" && (
                  <span className="text-xs leading-relaxed text-amber-300">
                    {tr(
                      locale,
                      "系统未授权方向传感器（若此前点过拒绝，请完全关闭后重新打开网页或在系统设置中重置网站权限）。",
                      "Orientation sensor permission denied. Reopen the site or reset motion permissions in browser settings to re-enable.",
                      "モーションセンサーの権限が拒否されています。ブラウザを再起動するか、サイト設定から権限をリセットしてください。"
                    )}
                  </span>
                )}
                {gyroStatus === "unsupported" && (
                  <span className="text-xs text-[var(--text-muted)]">
                    {tr(
                      locale,
                      "当前浏览器未暴露方向传感器接口，已自动启用鼠标/触控倾斜追光",
                      "Device orientation sensor unavailable in this browser—pointer/touch tilt sheen is enabled automatically.",
                      "このブラウザではジャイロAPIが利用できないため、マウス・タッチによる光沢演出が自動で有効になっています。"
                    )}
                  </span>
                )}
              </div>
            }
          />

          <ToggleRow
            icon={<RotateCcw className="h-4 w-4" />}
            title={tr(locale, "允许逆位抽牌", "Allow Reversed Cards", "逆位置カードを有効にする")}
            description={tr(
              locale,
              "开启后每张牌将以经典概率呈现正位或逆位；关闭则仅抽取正位牌。",
              "When enabled, cards may appear upright or reversed with traditional probabilities; disable for upright-only draws.",
              "オンにすると伝統的な確率で正位置・逆位置が出現します。オフにすると正位置のみになります。"
            )}
            checked={prefs.allowReversed}
            onChange={(next) => updatePrefs({ allowReversed: next })}
          />

          {/* Deck Pool / Divination Rules Card */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <Filter className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                  <span>{tr(locale, "洗牌牌池与占卜规则", "Deck Pool & Draw Rules", "シャッフル構成・デッキプール")}</span>
                  <span className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-strong)]">
                    {poolSummary.label} ·{" "}
                    {tr(
                      locale,
                      `${poolCardCount} 张`,
                      `${poolCardCount} cards`,
                      `${poolCardCount}枚`
                    )}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {tr(
                    locale,
                    "决定哪些牌参与洗牌、揉搓与摊牌（支持 78 张全副、仅 22 张大阿卡纳、仅小牌、四花色组合及单张精细剔除）。",
                    "Choose which cards enter your shuffle & spread (Full 78, 22 Major Arcana, Minor only, suit combinations, or individual exclusions).",
                    "シャッフルや展開に使うカードを選択できます（全78枚・大アルカナ22枚のみ・小アルカナのみ・スート指定・個別除外に対応）。"
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playHoverTick(prefs.soundEnabled);
                setDeckPoolOpen(true);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95"
            >
              <Filter className="h-3.5 w-3.5" />
              {tr(locale, "配置洗牌牌池", "Configure Deck Pool", "デッキ構成を編集")}
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: AI Reading Configuration */}
      <section
        id="ai-config"
        className="uranai-glass gold-shimmer-border scroll-mt-24 rounded-3xl p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
              {tr(locale, "AI 推理解读配置", "AI Reading Configuration", "AI リーディング設定")}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {tr(
                locale,
                "支持 OpenAI 兼容协议（OpenAI / DeepSeek / Gemini / OpenRouter 等）",
                "Supports OpenAI-compatible endpoints (OpenAI / DeepSeek / Gemini / OpenRouter, etc.)",
                "OpenAI互換API（OpenAI / DeepSeek / Gemini / OpenRouter など）に対応"
              )}
            </p>
          </div>
        </div>

        {/* Mode Radio Cards or Static Browser-Direct Mode Banner */}
        {IS_STATIC_EXPORT ? (
          <div
            data-testid="static-browser-direct-banner"
            className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-soft)] p-3.5"
          >
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/20 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-strong)]">
                  {tr(
                    locale,
                    "静态站点 / GitHub Pages 浏览器直连模式",
                    "Static / GitHub Pages Browser-Direct Mode",
                    "静的サイト / GitHub Pages ブラウザ直結モード"
                  )}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {tr(
                  locale,
                  "当前部署为纯静态页面，AI 解读将由浏览器直接流式请求你配置的 OpenAI 兼容接口（密钥仅存本地）。",
                  "Running as a static build—AI readings stream directly from your browser to your configured OpenAI-compatible provider (key stays local).",
                  "静的サイトとして動作中のため、AIリーディングはブラウザから設定したOpenAI互換APIへ直接ストリーミング接続します（キーは端末内保存）。"
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => updateAiField("mode", "server")}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                effectiveAiMode === "server"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-accent)]"
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  effectiveAiMode === "server"
                    ? "border-[var(--accent)] bg-[var(--accent)]"
                    : "border-[var(--border-accent)]"
                }`}
              >
                {effectiveAiMode === "server" && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-contrast)]" />
                )}
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {tr(locale, "服务端默认接口", "Server Default Endpoint", "サーバー既定エンドポイント")}
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {tr(
                    locale,
                    "使用部署服务器环境变量中配置的统一 AI 密钥与模型。",
                    "Use the shared AI API key and model configured on the server.",
                    "サーバー環境変数に設定された共有APIキーとモデルを使用します。"
                  )}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => updateAiField("mode", "custom")}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                effectiveAiMode === "custom"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-accent)]"
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  effectiveAiMode === "custom"
                    ? "border-[var(--accent)] bg-[var(--accent)]"
                    : "border-[var(--border-accent)]"
                }`}
              >
                {effectiveAiMode === "custom" && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-contrast)]" />
                )}
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {tr(locale, "自定义浏览器直连 API", "Custom Browser-Direct API", "カスタム ブラウザ直結 API")}
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {tr(
                    locale,
                    "密钥仅存于本地浏览器，请求时直连你指定的 CORS 兼容模型服务。",
                    "Your API key stays in local browser storage and streams directly to your chosen CORS-friendly provider.",
                    "APIキーはこのブラウザ内にのみ保存され、CORS対応モデルプロバイダーへ直接ストリーミング接続します。"
                  )}
                </p>
              </div>
            </button>
          </div>
        )}

        {/* Custom AI Inputs */}
        {effectiveAiMode === "custom" && (
          <div className="mb-4 space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
            {/* Quick CORS-Friendly Provider Presets */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {tr(
                  locale,
                  "一键填充推荐浏览器直连服务商（支持 CORS）",
                  "1-Click CORS-Friendly Provider Presets",
                  "ブラウザ直結対応プロバイダー（CORS対応・ワンクリック入力）"
                )}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CORS_FRIENDLY_PROVIDERS.map((preset) => {
                  const selected =
                    aiConfig.baseUrl.replace(/\/+$/, "") ===
                    preset.baseUrl.replace(/\/+$/, "");
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setAiConfig({
                          ...aiConfig,
                          mode: "custom",
                          baseUrl: preset.baseUrl,
                          model: preset.defaultModel,
                        });
                        setTestResult(null);
                      }}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 text-[var(--text-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                {tr(
                  locale,
                  "提示：浏览器直连需要目标接口允许跨域（CORS）。上述 OpenRouter、DeepSeek、硅基流动、Gemini 与 Groq 均支持浏览器直连。",
                  "Tip: Browser-direct requests require CORS support on the provider endpoint. OpenRouter, DeepSeek, SiliconFlow, Gemini, and Groq above work directly from the browser.",
                  "ヒント：ブラウザ直結にはCORS対応エンドポイントが必要です。上記の OpenRouter・DeepSeek・SiliconFlow・Gemini・Groq はブラウザから直接接続できます。"
                )}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-base-url"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                API Base URL
              </label>
              <input
                id="ai-base-url"
                type="url"
                value={aiConfig.baseUrl}
                onChange={(e) => updateAiField("baseUrl", e.target.value)}
                placeholder="https://api.openai.com/v1"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-api-key"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                API Key
              </label>
              <div className="relative">
                <input
                  id="ai-api-key"
                  type={showApiKey ? "text" : "password"}
                  value={aiConfig.apiKey}
                  onChange={(e) => updateAiField("apiKey", e.target.value)}
                  placeholder="sk-..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 py-2.5 pr-11 pl-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((v) => !v)}
                  aria-label={
                    showApiKey
                      ? tr(locale, "隐藏 API Key", "Hide API Key", "APIキーを非表示")
                      : tr(locale, "显示 API Key", "Show API Key", "APIキーを表示")
                  }
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                >
                  {showApiKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                {tr(
                  locale,
                  "仅保存于当前设备的 LocalStorage，不会同步至 Supabase 云端数据库。",
                  "Stored exclusively in this device's LocalStorage—never synced to Supabase cloud.",
                  "この端末のLocalStorageにのみ保存され、Supabaseクラウドには同期されません。"
                )}
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="ai-model"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {tr(locale, "模型名称 (Model)", "Model Name", "モデル名 (Model)")}
              </label>
              <input
                id="ai-model"
                type="text"
                value={aiConfig.model}
                onChange={(e) => updateAiField("model", e.target.value)}
                placeholder="gpt-4o-mini"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {MODEL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateAiField("model", preset)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                      aiConfig.model === preset
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-secondary)] hover:border-[var(--border-accent)]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Test connection bar */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleTestAiConnection}
            disabled={testingAi}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-accent)] bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] shadow-[0_6px_22px_var(--cloth-glow)] transition hover:brightness-110 active:scale-95 disabled:opacity-50"
          >
            {testingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {testingAi
              ? tr(locale, "正在测试连通性…", "Testing connection…", "接続テスト中…")
              : tr(locale, "测试连接", "Test Connection", "接続テスト")}
          </button>

          {testResult && (
            <div
              className={`flex items-center gap-1.5 text-xs ${
                testResult.ok ? "text-emerald-400" : "text-rose-300"
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>
      </section>

      {/* Section 5: Supabase Cloud Multi-Device Sync & JSON Backup */}
      <section className="uranai-glass rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              {supabaseEnabled ? (
                <Cloud className="h-4 w-4" />
              ) : (
                <CloudOff className="h-4 w-4" />
              )}
            </span>
            <div>
              <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                {tr(
                  locale,
                  "Supabase 云端多端同步与数据备份",
                  "Cloud Sync & Data Backup",
                  "クラウド同期とデータバックアップ"
                )}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {supabaseEnabled
                  ? tr(
                      locale,
                      "登录后自动跨设备同步桌布偏好与全部历史占卜记录",
                      "Sign in to sync your cloth preferences and all reading history across devices.",
                      "サインインするとクロス設定や全鑑定履歴が端末間で自動同期されます。"
                    )
                  : tr(
                      locale,
                      "当前使用零配置本地存储，记录安全保存于本设备浏览器",
                      "Zero-config local storage active—your readings stay safely on this device.",
                      "設定不要のローカル保存が有効です。履歴はこの端末のブラウザに安全に保管されます。"
                    )}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-strong)]">
            {syncState === "synced"
              ? tr(locale, "云端已同步", "Cloud Synced", "同期済み")
              : syncState === "syncing"
                ? tr(locale, "同步中…", "Syncing…", "同期中…")
                : syncState === "error"
                  ? tr(locale, "同步异常", "Sync Error", "同期エラー")
                  : tr(locale, "本地模式", "Local Mode", "ローカル")}
          </span>
        </div>

        {supabaseEnabled ? (
          user ? (
            <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {tr(locale, "当前登录账号", "Signed-in Account", "サインイン中のアカウント")}
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                    {user.email}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void syncNow()}
                    disabled={syncState === "syncing"}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        syncState === "syncing" ? "animate-spin" : ""
                      }`}
                    />
                    {tr(locale, "立即云端同步", "Sync Now", "今すぐ同期")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-400/50 hover:text-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {tr(locale, "退出登录", "Sign Out", "サインアウト")}
                  </button>
                </div>
              </div>
              {syncError && (
                <p className="text-xs text-rose-300">
                  {tr(locale, "同步提示：", "Sync notice: ", "同期エラー：")}
                  {syncError}
                </p>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleAuthSubmit}
              className="space-y-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4"
            >
              <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-base)]/60 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthMessage(null);
                  }}
                  className={`rounded-full px-4 py-1 text-xs font-medium transition ${
                    authMode === "signin"
                      ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {tr(locale, "邮箱登录", "Sign In", "サインイン")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthMessage(null);
                  }}
                  className={`rounded-full px-4 py-1 text-xs font-medium transition ${
                    authMode === "signup"
                      ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {tr(locale, "注册新账号", "Create Account", "新規登録")}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={tr(locale, "邮箱地址", "Email address", "メールアドレス")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 py-2.5 pr-3.5 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tr(locale, "密码（至少 6 位）", "Password (min 6 chars)", "パスワード（6文字以上）")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)]/75 py-2.5 pr-3.5 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:brightness-110 active:scale-95 disabled:opacity-50"
                >
                  {authLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {authMode === "signin"
                    ? tr(locale, "登录并同步", "Sign In & Sync", "サインインして同期")
                    : tr(locale, "创建同步账号", "Create Sync Account", "同期アカウントを作成")}
                </button>
                {authMessage && (
                  <span
                    className={`text-xs ${
                      authMessage.type === "success"
                        ? "text-emerald-400"
                        : "text-rose-300"
                    }`}
                  >
                    {authMessage.text}
                  </span>
                )}
              </div>
            </form>
          )
        ) : (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)]">
              {tr(
                locale,
                "✦ 本地浏览器存储已就绪 — 无需任何云端配置即可完整使用全部功能",
                "✦ Local browser storage ready — all features work out of the box without cloud setup.",
                "✦ ローカルブラウザ保存が有効です — クラウド設定なしですべての機能をご利用いただけます。"
              )}
            </p>
            <p className="mt-2">
              {tr(
                locale,
                "如需开启多设备云端同步，可在部署环境 ",
                "To enable multi-device cloud sync, configure ",
                "複数端末でのクラウド同期を有効にするには、環境ファイル "
              )}
              <code className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-strong)]">.env</code>
              {tr(locale, " 中填写 ", " with ", " に ")}
              <code className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-strong)]">NEXT_PUBLIC_SUPABASE_URL</code>
              {tr(locale, " 与 ", " and ", " と ")}
              <code className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-strong)]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>
              {tr(
                locale,
                "，并在 Supabase SQL Editor 中执行 ",
                ", then run ",
                " を設定し、Supabase SQL Editor で "
              )}
              <code className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-strong)]">supabase/migrations/001_init.sql</code>
              {tr(locale, " 建表脚本。", " in the Supabase SQL Editor.", " を実行してください。")}
            </p>
          </div>
        )}

        {/* Local JSON Backup & Restore */}
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              {tr(locale, "本地 JSON 备份与恢复", "Local JSON Backup & Restore", "ローカル JSON バックアップ・復元")}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {tr(
                locale,
                `当前本地存有 ${readings.length} 条占卜记录，可随时导出或合并备份文件。`,
                `${readings.length} local reading ${readings.length === 1 ? "record" : "records"} stored. Export or merge a JSON backup anytime.`,
                `現在ローカルに${readings.length}件の鑑定履歴があります。いつでもJSON形式で出力・復元できます。`
              )}
            </p>
            {backupBanner && (
              <p
                className={`pt-1 text-xs ${
                  backupBanner.type === "success"
                    ? "text-emerald-400"
                    : "text-rose-300"
                }`}
              >
                {backupBanner.text}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              disabled={readings.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-base)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              {tr(locale, "导出 JSON", "Export JSON", "JSON出力")}
            </button>
            <button
              type="button"
              onClick={() => backupFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-strong)] transition hover:brightness-110 active:scale-95"
            >
              <Upload className="h-3.5 w-3.5" />
              {tr(locale, "导入备份", "Import Backup", "バックアップ読込")}
            </button>
            <input
              ref={backupFileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </div>
        </div>
      </section>

      <DeckPoolModal
        open={deckPoolOpen}
        value={prefs.deckPool}
        soundEnabled={prefs.soundEnabled}
        onApply={updateDeckPool}
        onClose={() => setDeckPoolOpen(false)}
      />

      <CustomStudioModal
        open={studioTab !== null}
        initialTab={studioTab ?? "deck"}
        onClose={() => setStudioTab(null)}
      />
    </div>
  );
}
