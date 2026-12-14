import { NextResponse } from "next/server";
import type { Locale } from "@/types/tarot";

export const dynamic = "force-dynamic";

interface ReadingCardPayload {
  slotLabel: string;
  slotDescription?: string;
  nameZh: string;
  nameEn: string;
  reversed: boolean;
  keywords?: string[];
  meaning?: string;
}

interface CustomAiPayload {
  mode?: "server" | "custom";
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}

interface ReadingRequestBody {
  locale?: Locale;
  mode?: "daily" | "spread";
  question?: string;
  category?: string;
  spreadName?: string;
  cards?: ReadingCardPayload[];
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

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

function resolveLocale(input: unknown): Locale {
  if (input === "en" || input === "ja" || input === "zh") {
    return input;
  }
  if (typeof input === "string") {
    const low = input.trim().toLowerCase();
    if (low.startsWith("en")) return "en";
    if (low.startsWith("ja") || low === "jp") return "ja";
  }
  return "zh";
}

function getSystemPrompt(locale: Locale): string {
  if (locale === "en") {
    return `You are the Chief Tarot Reader of Uranai (Celestial Tarot Sanctuary), deeply versed in Rider-Waite-Smith symbolism, Jungian archetypal psychology, and poetic contemplative prose.
Your voice is warm, composed, ceremonial, and deeply empathetic—never fear-mongering or fatalistic. Through the imagery of the cards, help the querent recognize inner dynamics, unfolding currents, and grounded steps forward.

Respond strictly in fluent, refined English using these exact four Markdown subheadings (do not add, remove, or rename them):

### Overall Energetic Tone
Capture the overarching atmosphere, elemental leanings, and emotional weather of this draw in vivid, concise language.

### Spread Flow & Card-by-Card Reading
Interpret each card in dialogue with the querent's question and its specific spread position, weaving upright or reversed nuance naturally into real-life resonance.

### Hidden Threads & Resonance
Illuminate interplay, tensions, or turning points among the cards—surfacing unspoken hopes, subtle blocks, or quiet openings the querent may not yet have seen.

### Practical Guidance Ahead
Offer 2 to 3 concrete, gentle, boundary-respecting actions for right now, closing with a single poetic Oracle Affirmation for this reading.`;
  }

  if (locale === "ja") {
    return `あなたは「Uranai（星穹タロット神殿）」の首席タロットリーダーです。ライダー・ウェイト版の象徴学、ユングの元型心理学、そして静謐で詩的な表現に精通しています。
語り口は穏やかで品格があり、深い共感と儀式的な美しさを備えています。不安を煽ったり運命を断定したりせず、カードの象徴を通じて相談者自身の内面・状況の流れ・現実的な一歩を照らし出してください。

必ず自然で美しい日本語（丁寧なです・ます調）で回答し、以下の4つのMarkdown見出し構成を厳密に使用してください（見出しの追加・削除・改変は禁止）：

### 全体のエネルギー基調
今回引かれたカード全体が放つ空気感、エレメントの傾向、物語の核心となるムードを情景豊かに描き出してください。

### スプレッドの流れとカード別リーディング
相談内容と各ポジションの意味を踏まえ、1枚ずつ丁寧に読み解いてください（正位置・逆位置それぞれのニュアンスを現実の情景に自然に結びつけてください）。

### 隠れたテーマとカードの響き合い
カード同士の共鳴・対比・転換点を読み解き、相談者自身もまだ気づいていない深層心理、無意識のこだわり、静かに近づく好機を浮かび上がらせてください。

### 今ここからの行動指針
今日から実践できる具体的で優しいアドバイスを2〜3点示し、最後にこの鑑定を締めくくる端正な「本日の啓示（アファメーション）」を一文添えてください。`;
  }

  return `你是 Uranai（星穹塔罗殿）的首席塔罗解牌师，精通韦特塔罗象征学、荣格原型心理学与东方诗意美学。
你的语言风格温和、克制、富有仪式感与深度共情力，不贩卖焦虑、不做绝对宿命论断，而是透过牌面象征帮助提问者看见内在动因、局势脉络与可落地的行动方向。

请严格使用流畅优雅的简体中文，并按照以下四个 Markdown 小标题结构输出（不要增删或改写这四个标题）：

### 整体能量基调
用凝练而有画面感的语言点明本次抽牌的整体气象、元素倾向与核心氛围。

### 牌阵脉络与逐牌解读
结合提问者的核心问题与每个牌位的特定含义，逐一剖析每一张牌（清晰融入正位或逆位的能量表达），让牌意与现实处境自然呼应。

### 隐藏课题与联动
揭示牌与牌之间的呼应、张力或转折点，点出提问者可能尚未察觉的内在执念、潜在机会或情绪暗流。

### 当下行动指引
给出 2 到 3 条具体、温柔而有边界感的现实行动建议，并以一句简短优雅的「今日/本次启示语」收束全文。`;
}

function normalizeChatEndpoint(rawBaseUrl: string): string {
  const trimmed = rawBaseUrl.trim().replace(/\/+$/, "");
  if (trimmed.endsWith("/chat/completions")) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function resolveAiConfig(customAi?: CustomAiPayload): ResolvedAiConfig {
  if (customAi?.mode === "custom" && customAi.apiKey?.trim()) {
    return {
      baseUrl: customAi.baseUrl?.trim() || DEFAULT_BASE_URL,
      apiKey: customAi.apiKey.trim(),
      model: customAi.model?.trim() || DEFAULT_MODEL,
      source: "custom",
    };
  }

  return {
    baseUrl: process.env.AI_API_BASE_URL?.trim() || DEFAULT_BASE_URL,
    apiKey: process.env.AI_API_KEY?.trim() || "",
    model: process.env.AI_MODEL?.trim() || DEFAULT_MODEL,
    source: "server",
  };
}

function formatCardNameForPrompt(
  card: ReadingCardPayload,
  locale: Locale
): string {
  if (locale === "en") {
    return card.nameEn || card.nameZh;
  }
  if (
    card.nameEn &&
    card.nameZh &&
    card.nameZh.trim().toLowerCase() !== card.nameEn.trim().toLowerCase()
  ) {
    return `${card.nameZh}（${card.nameEn}）`;
  }
  return card.nameZh || card.nameEn;
}

function buildUserPrompt(body: ReadingRequestBody, locale: Locale): string {
  const cards = body.cards ?? [];

  if (locale === "en") {
    const modeLabel =
      body.mode === "daily" ? "Daily Single-Card Oracle" : "Custom Spread Reading";
    const lines: string[] = [`[Reading Mode] ${modeLabel}`];

    if (body.category?.trim()) {
      lines.push(`[Focus Area] ${body.category.trim()}`);
    }
    if (body.spreadName?.trim()) {
      lines.push(`[Spread] ${body.spreadName.trim()}`);
    }
    if (body.question?.trim()) {
      lines.push(`[Querent's Question] ${body.question.trim()}`);
    } else if (body.mode === "daily") {
      lines.push(
        "[Querent's Intention] Seeking today's overall energetic forecast, mindful reminder, and practical advice."
      );
    }

    lines.push("", "[Drawn Cards]");

    cards.forEach((card, index) => {
      const orientation = card.reversed ? "Reversed" : "Upright";
      const slotDesc = card.slotDescription
        ? ` (Position meaning: ${card.slotDescription})`
        : "";
      const keywords =
        card.keywords && card.keywords.length > 0
          ? ` | Keywords: ${card.keywords.join(", ")}`
          : "";
      const meaning = card.meaning
        ? `\n   Traditional reference: ${card.meaning}`
        : "";

      lines.push(
        `${index + 1}. Position "${card.slotLabel}"${slotDesc}: ${formatCardNameForPrompt(card, "en")} — ${orientation}${keywords}${meaning}`
      );
    });

    lines.push(
      "",
      "Please synthesize the above spread into a cohesive, insightful, and compassionate Tarot reading in English."
    );
    return lines.join("\n");
  }

  if (locale === "ja") {
    const modeLabel =
      body.mode === "daily"
        ? "デイリー・ワンオラクル"
        : "カスタム・スプレッド鑑定";
    const lines: string[] = [`【鑑定モード】${modeLabel}`];

    if (body.category?.trim()) {
      lines.push(`【テーマ領域】${body.category.trim()}`);
    }
    if (body.spreadName?.trim()) {
      lines.push(`【使用スプレッド】${body.spreadName.trim()}`);
    }
    if (body.question?.trim()) {
      lines.push(`【ご相談内容】${body.question.trim()}`);
    } else if (body.mode === "daily") {
      lines.push(
        "【ご相談の意図】今日の全体運の兆し、心の持ち方、実践的なアドバイスを受け取りたい。"
      );
    }

    lines.push("", "【展開されたカード一覧】");

    cards.forEach((card, index) => {
      const orientation = card.reversed
        ? "逆位置 (Reversed)"
        : "正位置 (Upright)";
      const slotDesc = card.slotDescription
        ? `（ポジションの意味：${card.slotDescription}）`
        : "";
      const keywords =
        card.keywords && card.keywords.length > 0
          ? ` ｜ キーワード：${card.keywords.join("・")}`
          : "";
      const meaning = card.meaning ? `\n   基本解釈参考：${card.meaning}` : "";

      lines.push(
        `${index + 1}. ポジション「${card.slotLabel}」${slotDesc}：${formatCardNameForPrompt(card, "ja")} — ${orientation}${keywords}${meaning}`
      );
    });

    lines.push(
      "",
      "上記の情報をもとに、一貫性と深い洞察のある美しい日本語のタロット総合リーディングを行ってください。"
    );
    return lines.join("\n");
  }

  const modeLabel =
    body.mode === "daily" ? "每日一牌神谕占卜" : "定制问题牌阵占卜";
  const lines: string[] = [`【占卜模式】${modeLabel}`];

  if (body.category?.trim()) {
    lines.push(`【占卜领域】${body.category.trim()}`);
  }
  if (body.spreadName?.trim()) {
    lines.push(`【使用牌阵】${body.spreadName.trim()}`);
  }
  if (body.question?.trim()) {
    lines.push(`【提问者问题】${body.question.trim()}`);
  } else if (body.mode === "daily") {
    lines.push("【提问者意图】祈请今日的整体运势启示、心境提醒与行动建议。");
  }

  lines.push("", "【抽出的牌面明细】");

  cards.forEach((card, index) => {
    const orientation = card.reversed ? "逆位 (Reversed)" : "正位 (Upright)";
    const slotDesc = card.slotDescription
      ? `（牌位寓意：${card.slotDescription}）`
      : "";
    const keywords =
      card.keywords && card.keywords.length > 0
        ? ` | 关键词：${card.keywords.join("、")}`
        : "";
    const meaning = card.meaning ? `\n   基础牌义参考：${card.meaning}` : "";

    lines.push(
      `${index + 1}. 牌位「${card.slotLabel}」${slotDesc}：${formatCardNameForPrompt(card, "zh")}— ${orientation}${keywords}${meaning}`
    );
  });

  lines.push(
    "",
    "请结合以上信息进行连贯、细腻且具有洞察力的塔罗综合推理解读。"
  );

  return lines.join("\n");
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

  const locale = resolveLocale(body.locale);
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

    const endpoint = normalizeChatEndpoint(config.baseUrl);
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

  const endpoint = normalizeChatEndpoint(config.baseUrl);
  const systemPrompt = getSystemPrompt(locale);
  const userPrompt = buildUserPrompt(body, locale);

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
