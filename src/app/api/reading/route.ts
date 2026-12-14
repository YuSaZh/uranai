import { NextResponse } from "next/server";
import type { Locale } from "@/types/tarot";
import {
  DEFAULT_AI_BASE_URL,
  DEFAULT_AI_MODEL,
  buildTarotReadingMessages,
  isValidHttpUrl,
  normalizeChatCompletionsEndpoint,
  resolveReadingLocale,
  type AiReadingCardPayload,
  type AiReadingRequestPayload,
} from "@/lib/ai-reading";

export const dynamic = "force-dynamic";

interface CustomAiPayload {
  mode?: "server" | "custom";
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}

interface ReadingRequestBody extends AiReadingRequestPayload {
  cards?: AiReadingCardPayload[];
  customAi?: CustomAiPayload;
  testOnly?: boolean;
}

interface ResolvedAiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  source: "custom" | "server";
}

interface OpenAiErrorBody {
  error?: {
    message?: string;
  };
  message?: string;
}

interface OpenAiStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string | null;
    };
    finish_reason?: string | null;
  }>;
  error?: {
    message?: string;
  };
}

function resolveAiConfig(customAi?: CustomAiPayload): ResolvedAiConfig {
  if (customAi?.mode === "custom" && customAi.apiKey?.trim()) {
    return {
      baseUrl: customAi.baseUrl?.trim() || DEFAULT_AI_BASE_URL,
      apiKey: customAi.apiKey.trim(),
      model: customAi.model?.trim() || DEFAULT_AI_MODEL,
      source: "custom",
    };
  }

  return {
    baseUrl: process.env.AI_API_BASE_URL?.trim() || DEFAULT_AI_BASE_URL,
    apiKey: process.env.AI_API_KEY?.trim() || "",
    model: process.env.AI_MODEL?.trim() || DEFAULT_AI_MODEL,
    source: "server",
  };
}

function localizedApiMsg(
  locale: Locale,
  zh: string,
  en: string,
  ja: string
): string {
  if (locale === "en") return en;
  if (locale === "ja") return ja;
  return zh;
}

async function extractUpstreamError(
  response: Response,
  locale: Locale
): Promise<string> {
  const fallback = localizedApiMsg(
    locale,
    `AI 接口返回异常状态（HTTP ${response.status}）`,
    `AI endpoint returned an error status (HTTP ${response.status})`,
    `AI API が異常ステータスを返しました（HTTP ${response.status}）`
  );
  try {
    const raw = await response.text();
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw) as OpenAiErrorBody;
      return parsed.error?.message || parsed.message || fallback;
    } catch {
      return raw.slice(0, 240);
    }
  } catch {
    return fallback;
  }
}

export async function POST(request: Request): Promise<Response> {
  let body: ReadingRequestBody;
  try {
    body = (await request.json()) as ReadingRequestBody;
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const locale = resolveReadingLocale(body.locale);
  const config = resolveAiConfig(body.customAi);

  if (body.testOnly) {
    if (!config.apiKey) {
      return NextResponse.json(
        {
          ok: false,
          error: localizedApiMsg(
            locale,
            "尚未检测到可用的 API Key。请填写自定义密钥，或在服务器 .env 中配置 AI_API_KEY。",
            "No API key detected. Enter a custom key in Settings or configure AI_API_KEY on the server.",
            "利用可能な API キーが見つかりません。設定画面でキーを入力するか、サーバーに AI_API_KEY を設定してください。"
          ),
        },
        { status: 400 }
      );
    }

    if (!isValidHttpUrl(config.baseUrl)) {
      return NextResponse.json(
        {
          ok: false,
          error: localizedApiMsg(
            locale,
            "Base URL 格式无效，请以 http:// 或 https:// 开头。",
            "Invalid Base URL format. It must start with http:// or https://.",
            "Base URL の形式が無効です。http:// または https:// で始めてください。"
          ),
        },
        { status: 400 }
      );
    }

    const endpoint = normalizeChatCompletionsEndpoint(config.baseUrl);
    try {
      const testRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [{ role: "user", content: "Say OK" }],
          max_tokens: 12,
          stream: false,
        }),
        signal: AbortSignal.timeout(20_000),
      });

      if (!testRes.ok) {
        const errorMsg = await extractUpstreamError(testRes, locale);
        return NextResponse.json(
          { ok: false, error: errorMsg },
          { status: 502 }
        );
      }

      return NextResponse.json(
        { ok: true, model: config.model },
        { status: 200 }
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : localizedApiMsg(
              locale,
              "连接 AI 接口超时或网络不可达。",
              "Connection to the AI endpoint timed out or failed.",
              "AI エンドポイントへの接続がタイムアウトしたか到達できませんでした。"
            );
      return NextResponse.json({ ok: false, error: message }, { status: 502 });
    }
  }

  if (!config.apiKey) {
    return NextResponse.json(
      {
        error: "NO_API_KEY",
        message: localizedApiMsg(
          locale,
          "尚未配置 AI API Key。你可以在「设置」页面填写自定义 OpenAI 兼容接口密钥，或在服务器 .env 中配置 AI_API_KEY。",
          "No AI API key configured. You can add an OpenAI-compatible key in Settings or set AI_API_KEY on the server.",
          "AI API キーが設定されていません。「設定」ページで OpenAI 互換 API キーを入力するか、サーバー環境変数 AI_API_KEY を構成してください。"
        ),
      },
      { status: 400 }
    );
  }

  if (!isValidHttpUrl(config.baseUrl)) {
    return NextResponse.json(
      {
        error: "INVALID_BASE_URL",
        message: localizedApiMsg(
          locale,
          "AI API Base URL 格式无效，请检查设置中的接口地址。",
          "Invalid AI API Base URL. Please verify the endpoint address in Settings.",
          "AI API の Base URL が無効です。設定画面のアドレスをご確認ください。"
        ),
      },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.cards) || body.cards.length === 0) {
    return NextResponse.json(
      {
        error: "NO_CARDS",
        message: localizedApiMsg(
          locale,
          "请先完成抽牌后再开启 AI 深度解读。",
          "Please draw your cards before requesting an AI reading.",
          "AI リーディングを開始する前にカードを引いてください。"
        ),
      },
      { status: 400 }
    );
  }

  const endpoint = normalizeChatCompletionsEndpoint(config.baseUrl);
  const { systemPrompt, userPrompt } = buildTarotReadingMessages({
    ...body,
    locale,
  });

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.78,
        max_tokens: 2000,
        stream: true,
      }),
      signal: request.signal,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : localizedApiMsg(
            locale,
            "请求 AI 服务失败，请稍后重试。",
            "Failed to reach the AI service. Please try again shortly.",
            "AI サービスへのリクエストに失敗しました。しばらくしてから再度お試しください。"
          );
    return NextResponse.json(
      { error: "UPSTREAM_FETCH_ERROR", message },
      { status: 502 }
    );
  }

  if (!upstreamResponse.ok) {
    const message = await extractUpstreamError(upstreamResponse, locale);
    return NextResponse.json(
      { error: "UPSTREAM_ERROR", message },
      { status: upstreamResponse.status >= 400 ? upstreamResponse.status : 502 }
    );
  }

  const upstreamBody = upstreamResponse.body;
  if (!upstreamBody) {
    return NextResponse.json(
      {
        error: "EMPTY_STREAM",
        message: localizedApiMsg(
          locale,
          "AI 服务未返回有效流式响应。",
          "The AI service returned an empty stream.",
          "AI サービスから有効なストリーム応答が得られませんでした。"
        ),
      },
      { status: 502 }
    );
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8");

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstreamBody.getReader();
      let buffer = "";
      let finished = false;

      const emitEvent = (payload: string) => {
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
      };

      const processLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line || line.startsWith(":")) return;
        if (!line.startsWith("data:")) return;

        const dataStr = line.slice(5).trim();
        if (!dataStr) return;

        if (dataStr === "[DONE]") {
          if (!finished) {
            finished = true;
            emitEvent("[DONE]");
          }
          return;
        }

        try {
          const parsed = JSON.parse(dataStr) as OpenAiStreamChunk;
          if (parsed.error?.message) {
            emitEvent(JSON.stringify({ error: parsed.error.message }));
            return;
          }
          const delta = parsed.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            emitEvent(JSON.stringify({ delta }));
          }
        } catch {
          // Ignore malformed or keep-alive partial frames
        }
      };

      try {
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

        if (!finished) {
          finished = true;
          emitEvent("[DONE]");
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : localizedApiMsg(
                locale,
                "流式解读传输中断。",
                "Reading stream was interrupted.",
                "リーディングのストリーム通信が中断されました。"
              );
        emitEvent(JSON.stringify({ error: message }));
      } finally {
        reader.releaseLock();
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
