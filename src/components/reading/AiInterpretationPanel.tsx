"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Square,
  KeyRound,
  AlertCircle,
  Wand2,
} from "lucide-react";
import { useUranai } from "@/context/UranaiProvider";
import { tr } from "@/lib/i18n";
import { IS_STATIC_EXPORT } from "@/lib/base-path";
import { AiReadingError, streamBrowserDirectReading } from "@/lib/ai-reading";

export interface AiReadingCardInput {
  slotLabel: string;
  slotDescription?: string;
  nameZh: string;
  nameEn: string;
  reversed: boolean;
  keywords?: string[];
  meaning?: string;
}

export interface AiCustomPayload {
  mode: "server" | "custom";
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AiInterpretationPanelProps {
  mode: "daily" | "spread";
  question?: string;
  category?: string;
  spreadName?: string;
  cards: AiReadingCardInput[];
  initialInterpretation?: string;
  customAi?: AiCustomPayload;
  disabled?: boolean;
  disabledHint?: string;
  onInterpretationComplete?: (fullText: string) => void;
  className?: string;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong
          key={`b-${keyCounter++}`}
          className="font-semibold text-[var(--uranai-text)] underline decoration-[var(--uranai-border-strong)] decoration-1 underline-offset-4"
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={`i-${keyCounter++}`} className="italic opacity-90">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={`c-${keyCounter++}`}
          className="rounded px-1.5 py-0.5 text-[0.85em] bg-[var(--uranai-accent-soft)] text-[var(--uranai-accent)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function TarotMarkdown({
  content,
  streaming = false,
}: {
  content: string;
  streaming?: boolean;
}) {
  const { locale } = useUranai();
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<div key={`hr-${blockKey++}`} className="gold-divider my-4 opacity-70" />);
      i += 1;
      continue;
    }

    // Headings (#, ##, ###, ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      blocks.push(
        <div
          key={`h-${blockKey++}`}
          className={
            level <= 2
              ? "mt-5 mb-2.5 flex items-center gap-2 border-b border-[var(--uranai-border)] pb-1.5 first:mt-0"
              : "mt-5 mb-2 flex items-center gap-2 first:mt-0"
          }
        >
          <span
            aria-hidden="true"
            className="text-xs text-[var(--uranai-accent)]"
          >
            ✦
          </span>
          <h4 className="font-display text-[0.98rem] font-semibold tracking-wide text-[var(--uranai-accent)]">
            {renderInlineMarkdown(headingText)}
          </h4>
        </div>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${blockKey++}`}
          className="my-3 rounded-r-xl border-l-2 border-[var(--uranai-accent)] bg-[var(--uranai-accent-soft)] px-4 py-2.5 text-[0.92rem] leading-relaxed text-[var(--uranai-text)]/95 italic"
        >
          {quoteLines.map((qLine, idx) => (
            <p key={idx} className={idx > 0 ? "mt-1.5" : ""}>
              {renderInlineMarkdown(qLine)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${blockKey++}`} className="my-2.5 space-y-2">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[0.92rem] leading-relaxed text-[var(--uranai-text)]/90"
            >
              <span
                aria-hidden="true"
                className="mt-[0.42rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--uranai-accent)]"
              />
              <span className="flex-1">{renderInlineMarkdown(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+[.．、)]\s+/.test(trimmed)) {
      const items: Array<{ num: string; text: string }> = [];
      while (i < lines.length && /^\d+[.．、)]\s+/.test(lines[i].trim())) {
        const m = /^(\d+)[.．、)]\s+(.+)$/.exec(lines[i].trim());
        if (m) {
          items.push({ num: m[1], text: m[2] });
        }
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${blockKey++}`} className="my-2.5 space-y-2.5">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[0.92rem] leading-relaxed text-[var(--uranai-text)]/90"
            >
              <span className="font-display mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--uranai-border-strong)] bg-[var(--uranai-accent-soft)] text-[0.7rem] font-semibold text-[var(--uranai-accent)]">
                {item.num}
              </span>
              <span className="flex-1">{renderInlineMarkdown(item.text)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph (merge consecutive plain lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        /^(#{1,4}\s+|>\s?|[-*•]\s+|\d+[.．、)]\s+|-{3,}|\*{3,}|_{3,})/.test(nextTrimmed)
      ) {
        break;
      }
      paraLines.push(nextTrimmed);
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${blockKey++}`}
        className="my-2.5 text-[0.93rem] leading-[1.82] text-[var(--uranai-text)]/90"
      >
        {renderInlineMarkdown(paraLines.join(" "))}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {blocks}
      {streaming && (
        <span
          aria-label={tr(
            locale,
            "正在推演解读",
            "Generating interpretation",
            "リーディングを生成中"
          )}
          className="ml-1 inline-flex items-center gap-1 align-middle text-[var(--uranai-accent)]"
        >
          <span className="inline-block h-3.5 w-1.5 animate-pulse rounded-full bg-[var(--uranai-accent)] shadow-[0_0_10px_var(--uranai-accent)]" />
        </span>
      )}
    </div>
  );
}

interface StreamDeltaEvent {
  delta?: string;
  error?: string;
}

interface ApiErrorPayload {
  error?: string;
  message?: string;
}

export function AiInterpretationPanel({
  mode,
  question,
  category,
  spreadName,
  cards,
  initialInterpretation = "",
  customAi,
  disabled = false,
  disabledHint,
  onInterpretationComplete,
  className = "",
}: AiInterpretationPanelProps) {
  const { locale } = useUranai();
  const [content, setContent] = useState<string>(initialInterpretation);
  const [streaming, setStreaming] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noApiKey, setNoApiKey] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const isStreamingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isStreamingRef.current) {
      setContent(initialInterpretation);
      setErrorMessage(null);
      setNoApiKey(false);
    }
  }, [initialInterpretation]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    isStreamingRef.current = false;
    setStreaming(false);
  }, []);

  const handleCopy = useCallback(async () => {
    if (!content.trim()) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored on restricted clipboard contexts
    }
  }, [content]);

  const hasCustomApiKey = Boolean(customAi?.apiKey?.trim());
  const useBrowserDirect = IS_STATIC_EXPORT || customAi?.mode === "custom";

  const handleGenerate = useCallback(async () => {
    if (disabled || cards.length === 0) return;

    if (useBrowserDirect && !hasCustomApiKey) {
      setNoApiKey(true);
      setErrorMessage(
        IS_STATIC_EXPORT
          ? tr(
              locale,
              "当前为纯静态（GitHub Pages）版本，AI 解读由浏览器直连你的 OpenAI 兼容接口完成（密钥仅保存在本地浏览器）。请前往「设置」填入支持浏览器直连的 API Key（推荐 OpenRouter / DeepSeek / SiliconFlow / Gemini / Groq）。",
              "This static edition streams AI readings directly from your browser using your own API key (stored locally in your browser only). Visit Settings to configure a CORS-friendly key (OpenRouter, DeepSeek, SiliconFlow, Gemini, or Groq).",
              "現在の静的版では、ブラウザから AI API へ直接接続してリーディングを生成します（API キーはお使いのブラウザのみに保存されます）。「設定」画面で OpenRouter・DeepSeek・SiliconFlow・Gemini・Groq などのキーをご入力ください。"
            )
          : tr(
              locale,
              "你已选择「自定义 API」模式，但尚未填写 API Key。请前往「设置」填写你的浏览器本地密钥，或切换回服务器代理模式。",
              "Custom API mode is enabled, but no API key is saved yet. Visit Settings to enter your browser-local API key or switch back to Server Proxy mode.",
              "カスタム API モードが選択されていますが、API キーが未入力です。「設定」画面でローカル API キーを入力するか、サーバープロキシモードへ切り替えてください。"
            )
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    isStreamingRef.current = true;

    setStreaming(true);
    setErrorMessage(null);
    setNoApiKey(false);
    setContent("");

    let accumulated = "";

    try {
      if (useBrowserDirect) {
        const finalText = await streamBrowserDirectReading({
          payload: {
            mode,
            question,
            category,
            spreadName,
            cards,
            locale,
          },
          config: {
            baseUrl: customAi?.baseUrl || "",
            apiKey: customAi?.apiKey || "",
            model: customAi?.model || "",
          },
          signal: controller.signal,
          onDelta: (chunk) => {
            accumulated += chunk;
            setContent(accumulated);
          },
        });

        const trimmed = (finalText || accumulated).trim();
        if (trimmed) {
          setContent(trimmed);
          onInterpretationComplete?.(trimmed);
        }
        return;
      }

      const response = await fetch("/api/reading", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode,
          question,
          category,
          spreadName,
          cards,
          customAi,
          locale,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let payload: ApiErrorPayload = {};
        try {
          payload = (await response.json()) as ApiErrorPayload;
        } catch {
          // ignore
        }

        if (payload.error === "NO_API_KEY") {
          setNoApiKey(true);
          setErrorMessage(
            payload.message ||
              tr(
                locale,
                "尚未配置 AI API Key。你可以在「设置」页面填写自定义 OpenAI 兼容接口密钥，或在服务器 .env 中配置 AI_API_KEY。",
                "No AI API Key configured yet. Add your OpenAI-compatible key in Settings, or set AI_API_KEY in the server environment.",
                "AI APIキーが未設定です。「設定」画面でカスタムAPIキーを入力するか、サーバー環境変数 AI_API_KEY を設定してください。"
              )
          );
        } else {
          setErrorMessage(
            payload.message ||
              tr(
                locale,
                `AI 解读请求失败（HTTP ${response.status}），请检查配置后重试。`,
                `AI reading request failed (HTTP ${response.status}). Check your settings and try again.`,
                `AIリーディングの取得に失敗しました（HTTP ${response.status}）。設定をご確認のうえ再試行してください。`
              )
          );
        }
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        setErrorMessage(
          tr(
            locale,
            "未收到有效的流式解读数据。",
            "No valid streaming response received.",
            "有効なストリーム応答を受信できませんでした。"
          )
        );
        return;
      }

      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      const processLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line || !line.startsWith("data:")) return;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === "[DONE]") return;

        try {
          const parsed = JSON.parse(dataStr) as StreamDeltaEvent;
          if (parsed.error) {
            setErrorMessage(parsed.error);
          } else if (typeof parsed.delta === "string" && parsed.delta.length > 0) {
            accumulated += parsed.delta;
            setContent(accumulated);
          }
        } catch {
          // Ignore non-JSON keep-alive lines
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          processLine(line);
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        for (const line of buffer.split(/\r?\n/)) {
          processLine(line);
        }
      }

      if (accumulated.trim()) {
        onInterpretationComplete?.(accumulated.trim());
      }
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        if (accumulated.trim()) {
          onInterpretationComplete?.(accumulated.trim());
        }
        return;
      }
      if (err instanceof AiReadingError && err.code === "NO_API_KEY") {
        setNoApiKey(true);
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : tr(
              locale,
              "连接 AI 推理解读服务失败，请稍后重试。",
              "Failed to connect to the AI reading service. Please try again shortly.",
              "AIリーディングサービスへの接続に失敗しました。しばらくしてから再試行してください。"
            )
      );
    } finally {
      isStreamingRef.current = false;
      setStreaming(false);
      abortRef.current = null;
    }
  }, [
    cards,
    category,
    customAi,
    disabled,
    hasCustomApiKey,
    locale,
    mode,
    onInterpretationComplete,
    question,
    spreadName,
    useBrowserDirect,
  ]);

  const hasContent = content.trim().length > 0;

  return (
    <section
      className={`uranai-glass gold-shimmer-border relative overflow-hidden rounded-2xl p-4 sm:p-5 ${className}`}
    >
      {/* Ambient top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 right-8 h-32 w-48 rounded-full opacity-25 blur-3xl"
        style={{ background: "var(--uranai-accent)" }}
      />

      {/* Header */}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--uranai-border-strong)] bg-[var(--uranai-accent-soft)] text-[var(--uranai-accent)]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold tracking-wide text-[var(--uranai-text)]">
              {tr(
                locale,
                "AI 深度推理解读",
                "AI Deep Interpretation",
                "AI 総合リーディング"
              )}
            </h3>
            <p className="text-xs text-[var(--uranai-text-muted)]">
              {streaming
                ? tr(
                    locale,
                    "正在编织牌阵象征与星象脉络…",
                    "Weaving spread symbolism and celestial currents…",
                    "カードの象徴と星の巡りを紡いでいます…"
                  )
                : hasContent
                  ? tr(
                      locale,
                      "已结合问题、牌位与正逆位生成综合解析",
                      "Synthesized from your question, positions & orientations",
                      "問い・配置・正逆位置を踏まえた総合解説"
                    )
                  : tr(
                      locale,
                      "结合提问语境与所有牌位联动，呈现定制化洞察",
                      "Tailored insight weaving your question with every drawn card",
                      "あなたの問いと全てのカードの響き合いから深い洞察を導きます"
                    )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasContent && !streaming && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--uranai-border)] bg-[var(--uranai-surface)] px-3 py-1.5 text-xs font-medium text-[var(--uranai-text-muted)] transition hover:border-[var(--uranai-border-strong)] hover:text-[var(--uranai-text)] active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--uranai-accent)]" />
                  {tr(locale, "已复制", "Copied", "コピー済み")}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  {tr(locale, "复制", "Copy", "コピー")}
                </>
              )}
            </button>
          )}

          {streaming ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--uranai-border-strong)] bg-[var(--uranai-accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--uranai-accent)] transition hover:brightness-110 active:scale-95"
            >
              <Square className="h-3 w-3 fill-current" />
              {tr(locale, "停止生成", "Stop", "停止")}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={disabled || cards.length === 0}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--uranai-border-strong)] bg-[var(--uranai-accent)] px-4 py-2 text-xs font-semibold tracking-wide text-[var(--accent-contrast)] shadow-[0_6px_22px_var(--uranai-accent-glow)] transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {hasContent ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr(locale, "重新解读", "Regenerate", "再解釈する")}
                </>
              ) : (
                <>
                  <Wand2 className="h-3.5 w-3.5" />
                  {tr(
                    locale,
                    "开启 AI 深度推理解读",
                    "Generate AI Reading",
                    "AI 総合リーディングを開始"
                  )}
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {disabled && disabledHint && !hasContent && (
        <p className="mt-3 rounded-xl border border-[var(--uranai-border)] bg-[var(--uranai-accent-soft)]/50 px-3.5 py-2 text-xs text-[var(--uranai-text-muted)]">
          ✦ {disabledHint}
        </p>
      )}

      {/* Static export friendly notice when no browser-local API key is set yet */}
      {IS_STATIC_EXPORT &&
        !hasCustomApiKey &&
        !hasContent &&
        !noApiKey &&
        !disabled &&
        !streaming && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--uranai-border)] bg-[var(--uranai-accent-soft)]/45 px-3.5 py-2.5 text-xs text-[var(--uranai-text-muted)]">
            <span className="flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-[var(--uranai-accent)]" />
              {tr(
                locale,
                "静态模式支持浏览器直连 AI 解读，先在设置中填写本地 API Key 即可使用。",
                "Static mode streams AI readings directly from your browser—add a local API key in Settings to begin.",
                "静的版ではブラウザ直結で AI 鑑定を行います。設定でローカル API キーを登録してご利用ください。"
              )}
            </span>
            <Link
              href="/settings#ai-config"
              className="whitespace-nowrap font-medium text-[var(--uranai-accent)] underline underline-offset-4 transition hover:brightness-110"
            >
              {tr(locale, "前往设置 →", "Open Settings →", "設定を開く →")}
            </Link>
          </div>
        )}

      {/* No API Key inline golden prompt */}
      {noApiKey && (
        <div className="mt-4 rounded-xl border border-[var(--uranai-border-strong)] bg-[var(--uranai-accent-soft)] p-4">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[var(--uranai-accent)]" />
            <div className="flex-1 space-y-2.5">
              <p className="text-sm font-medium text-[var(--uranai-text)]">
                {tr(
                  locale,
                  "尚未配置 AI 推理密钥",
                  "AI API Key Not Configured",
                  "AI APIキーが未設定です"
                )}
              </p>
              <p className="text-xs leading-relaxed text-[var(--uranai-text-muted)]">
                {errorMessage}
              </p>
              <Link
                href="/settings#ai-config"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--uranai-border-strong)] bg-[var(--uranai-accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] transition hover:brightness-110"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {tr(
                  locale,
                  "前往设置配置 AI 接口 →",
                  "Configure AI in Settings →",
                  "設定でAI APIを構成する →"
                )}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Other errors */}
      {errorMessage && !noApiKey && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-950/25 p-3.5 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
          <div className="space-y-1">
            <p className="font-medium">
              {tr(
                locale,
                "解牌传输遇到小波折",
                "Reading Interrupted",
                "リーディング中にエラーが発生しました"
              )}
            </p>
            <p className="opacity-85 leading-relaxed">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Streaming placeholder before first token */}
      {streaming && !hasContent && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--uranai-border)] bg-[var(--uranai-surface)] px-4 py-5">
          <div className="h-2.5 w-2.5 animate-ping rounded-full bg-[var(--uranai-accent)]" />
          <span className="text-sm text-[var(--uranai-text-muted)]">
            {tr(
              locale,
              "星穹正在凝聚牌面意象，请稍候片刻…",
              "The sanctuary is gathering your reading, please hold on…",
              "星々の啓示を紡いでいます。少々お待ちください…"
            )}
          </span>
        </div>
      )}

      {/* Rendered Markdown output */}
      {hasContent && (
        <div className="mt-4 border-t border-[var(--uranai-border)] pt-4">
          <TarotMarkdown content={content} streaming={streaming} />
        </div>
      )}
    </section>
  );
}
