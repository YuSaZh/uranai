import type { Locale } from "@/types/tarot";

export interface AiReadingCardPayload {
  slotLabel: string;
  slotDescription?: string;
  nameZh: string;
  nameEn: string;
  reversed: boolean;
  keywords?: string[];
  meaning?: string;
}

export interface AiReadingRequestPayload {
  locale?: Locale;
  mode?: "daily" | "spread";
  question?: string;
  category?: string;
  spreadName?: string;
  cards?: AiReadingCardPayload[];
}

export interface BrowserDirectAiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface CorsFriendlyProvider {
  id: string;
  name: string;
  baseUrl: string;
  defaultModel: string;
}

export const DEFAULT_AI_BASE_URL = "https://api.openai.com/v1";
export const DEFAULT_AI_MODEL = "gpt-4o-mini";

export const CORS_FRIENDLY_PROVIDERS: readonly CorsFriendlyProvider[] = [
  {
    id: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
  },
  {
    id: "siliconflow",
    name: "SiliconFlow",
    baseUrl: "https://api.siliconflow.cn/v1",
    defaultModel: "deepseek-ai/DeepSeek-V3",
  },
  {
    id: "gemini",
    name: "Google Gemini (OpenAI API)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash",
  },
  {
    id: "groq",
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
  },
];

export type AiReadingErrorCode =
  | "NO_API_KEY"
  | "INVALID_BASE_URL"
  | "NO_CARDS"
  | "CORS_OR_NETWORK"
  | "UPSTREAM_ERROR"
  | "EMPTY_RESPONSE";

export class AiReadingError extends Error {
  code: AiReadingErrorCode;

  constructor(code: AiReadingErrorCode, message: string) {
    super(message);
    this.name = "AiReadingError";
    this.code = code;
  }
}

export function resolveReadingLocale(input: unknown): Locale {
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

function localizedMsg(
  locale: Locale,
  zh: string,
  en: string,
  ja: string
): string {
  if (locale === "en") return en;
  if (locale === "ja") return ja;
  return zh;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeChatCompletionsEndpoint(baseUrl: string): string {
  const cleaned = (baseUrl || DEFAULT_AI_BASE_URL).trim().replace(/\/+$/, "");
  if (!cleaned) {
    return `${DEFAULT_AI_BASE_URL}/chat/completions`;
  }
  if (/\/chat\/completions$/i.test(cleaned)) {
    return cleaned;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.pathname === "/" || parsed.pathname === "") {
      return `${cleaned}/v1/chat/completions`;
    }
  } catch {
    // Fall through to simple suffix append for non-standard inputs
  }
  return `${cleaned}/chat/completions`;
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

function formatCardNameForPrompt(
  card: AiReadingCardPayload,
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

function buildUserPrompt(
  payload: AiReadingRequestPayload,
  locale: Locale
): string {
  const cards = payload.cards ?? [];

  if (locale === "en") {
    const modeLabel =
      payload.mode === "daily"
        ? "Daily Single-Card Oracle"
        : "Custom Spread Reading";
    const lines: string[] = [`[Reading Mode] ${modeLabel}`];

    if (payload.category?.trim()) {
      lines.push(`[Focus Area] ${payload.category.trim()}`);
    }
    if (payload.spreadName?.trim()) {
      lines.push(`[Spread] ${payload.spreadName.trim()}`);
    }
    if (payload.question?.trim()) {
      lines.push(`[Querent's Question] ${payload.question.trim()}`);
    } else if (payload.mode === "daily") {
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
      payload.mode === "daily"
        ? "デイリー・ワンオラクル"
        : "カスタム・スプレッド鑑定";
    const lines: string[] = [`【鑑定モード】${modeLabel}`];

    if (payload.category?.trim()) {
      lines.push(`【テーマ領域】${payload.category.trim()}`);
    }
    if (payload.spreadName?.trim()) {
      lines.push(`【使用スプレッド】${payload.spreadName.trim()}`);
    }
    if (payload.question?.trim()) {
      lines.push(`【ご相談内容】${payload.question.trim()}`);
    } else if (payload.mode === "daily") {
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
    payload.mode === "daily" ? "每日一牌神谕占卜" : "定制问题牌阵占卜";
  const lines: string[] = [`【占卜模式】${modeLabel}`];

  if (payload.category?.trim()) {
    lines.push(`【占卜领域】${payload.category.trim()}`);
  }
  if (payload.spreadName?.trim()) {
    lines.push(`【使用牌阵】${payload.spreadName.trim()}`);
  }
  if (payload.question?.trim()) {
    lines.push(`【提问者问题】${payload.question.trim()}`);
  } else if (payload.mode === "daily") {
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

export function buildTarotReadingMessages(payload: AiReadingRequestPayload): {
  systemPrompt: string;
  userPrompt: string;
} {
  const locale = resolveReadingLocale(payload.locale);
  return {
    systemPrompt: getSystemPrompt(locale),
    userPrompt: buildUserPrompt(payload, locale),
  };
}

interface ContentPart {
  type?: string;
  text?: string;
}

interface OpenAiPayload {
  choices?: Array<{
    delta?: {
      content?: string | ContentPart[] | null;
    };
    message?: {
      content?: string | ContentPart[] | null;
    };
    text?: string | null;
  }>;
  error?: {
    message?: string;
  };
  message?: string;
}

function extractTextContent(
  value: string | ContentPart[] | null | undefined
): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("");
  }
  return "";
}

function extractNonStreamText(parsed: OpenAiPayload): string {
  const choice = parsed.choices?.[0];
  if (!choice) return "";
  return (
    extractTextContent(choice.message?.content) ||
    extractTextContent(choice.delta?.content) ||
    (typeof choice.text === "string" ? choice.text : "")
  );
}

function formatCorsHint(locale: Locale): string {
  return localizedMsg(
    locale,
    "无法从浏览器直接访问该 AI 接口（可能由网络异常或目标接口未开启浏览器 CORS 跨域导致）。建议在「设置」中改用支持浏览器直连的服务商（如 OpenRouter、DeepSeek、SiliconFlow、Gemini 或 Groq），并核对 Base URL。",
    "Could not reach the AI endpoint directly from your browser (likely a network issue or missing CORS headers on the provider). Try a browser-direct CORS-friendly provider in Settings (such as OpenRouter, DeepSeek, SiliconFlow, Gemini, or Groq) and verify your Base URL.",
    "ブラウザから AI エンドポイントへ直接接続できませんでした（ネットワーク障害、または提供元がブラウザの CORS に対応していない可能性があります）。「設定」で OpenRouter・DeepSeek・SiliconFlow・Gemini・Groq など CORS 対応プロバイダーを選び、Base URL をご確認ください。"
  );
}

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

async function extractHttpErrorMessage(
  response: Response,
  locale: Locale
): Promise<string> {
  const status = response.status;
  let upstream = "";

  try {
    const raw = await response.text();
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as OpenAiPayload;
        upstream = parsed.error?.message || parsed.message || "";
      } catch {
        upstream = raw.trim().slice(0, 220);
      }
    }
  } catch {
    // Ignore body read error
  }

  if (status === 401 || status === 403) {
    const base = localizedMsg(
      locale,
      `API Key 鉴权失败（HTTP ${status}），请核对密钥是否填写正确或已过期。`,
      `API key authentication failed (HTTP ${status}). Please verify your key is valid and active.`,
      `API キーの認証に失敗しました（HTTP ${status}）。キーの内容や有効期限をご確認ください。`
    );
    return upstream ? `${base} (${upstream})` : base;
  }

  if (status === 404) {
    const base = localizedMsg(
      locale,
      `未找到目标接口或模型（HTTP 404），请检查 Base URL 与模型名称。`,
      `Endpoint or model not found (HTTP 404). Please check your Base URL and model name.`,
      `エンドポイントまたはモデルが見つかりません（HTTP 404）。Base URL とモデル名をご確認ください。`
    );
    return upstream ? `${base} (${upstream})` : base;
  }

  if (status === 429) {
    const base = localizedMsg(
      locale,
      `请求触发速率限制或额度不足（HTTP 429），请稍后重试或检查账户余额。`,
      `Rate limit exceeded or insufficient quota (HTTP 429). Please retry later or check your provider balance.`,
      `レート制限または残高不足です（HTTP 429）。しばらく待つか、アカウントのクレジット残高をご確認ください。`
    );
    return upstream ? `${base} (${upstream})` : base;
  }

  if (upstream) {
    return `${upstream} (HTTP ${status})`;
  }

  return localizedMsg(
    locale,
    `AI 接口返回异常状态（HTTP ${status}）。`,
    `AI endpoint returned an error status (HTTP ${status}).`,
    `AI エンドポイントがエラーを返しました（HTTP ${status}）。`
  );
}

export async function streamBrowserDirectReading(params: {
  payload: AiReadingRequestPayload;
  config: BrowserDirectAiConfig;
  signal?: AbortSignal;
  onDelta: (chunk: string) => void;
}): Promise<string> {
  const { payload, config, signal, onDelta } = params;
  const locale = resolveReadingLocale(payload.locale);
  const apiKey = config.apiKey?.trim() || "";
  const baseUrl = config.baseUrl?.trim() || DEFAULT_AI_BASE_URL;
  const model = config.model?.trim() || DEFAULT_AI_MODEL;

  if (!apiKey) {
    throw new AiReadingError(
      "NO_API_KEY",
      localizedMsg(
        locale,
        "尚未配置浏览器本地 AI API Key。请前往「设置」填入支持浏览器直连的 OpenAI 兼容接口密钥。",
        "No browser-local AI API key configured yet. Visit Settings to add an OpenAI-compatible API key.",
        "ブラウザローカルの AI API キーが未設定です。「設定」画面で OpenAI 互換 API キーを入力してください。"
      )
    );
  }

  if (!isValidHttpUrl(baseUrl)) {
    throw new AiReadingError(
      "INVALID_BASE_URL",
      localizedMsg(
        locale,
        "AI API Base URL 格式无效，请以 http:// 或 https:// 开头。",
        "Invalid AI API Base URL. It must start with http:// or https://.",
        "AI API の Base URL が無効です。http:// または https:// で始めてください。"
      )
    );
  }

  if (!Array.isArray(payload.cards) || payload.cards.length === 0) {
    throw new AiReadingError(
      "NO_CARDS",
      localizedMsg(
        locale,
        "请先完成抽牌后再开启 AI 深度解读。",
        "Please draw your cards before requesting an AI reading.",
        "AI リーディングを開始する前にカードを引いてください。"
      )
    );
  }

  const endpoint = normalizeChatCompletionsEndpoint(baseUrl);
  const { systemPrompt, userPrompt } = buildTarotReadingMessages(payload);
  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        temperature: 0.8,
      }),
      signal,
    });
  } catch (err) {
    if (isAbortError(err) || signal?.aborted) {
      throw err;
    }
    if (err instanceof TypeError) {
      throw new AiReadingError("CORS_OR_NETWORK", formatCorsHint(locale));
    }
    throw new AiReadingError(
      "CORS_OR_NETWORK",
      err instanceof Error
        ? err.message
        : localizedMsg(
            locale,
            "连接 AI 服务失败，请稍后重试。",
            "Failed to reach the AI service. Please try again shortly.",
            "AI サービスへの接続に失敗しました。しばらくしてから再度お試しください。"
          )
    );
  }

  if (!response.ok) {
    const errorMessage = await extractHttpErrorMessage(response, locale);
    throw new AiReadingError("UPSTREAM_ERROR", errorMessage);
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();

  // Fallback for providers that return a standard non-streaming JSON completion
  if (contentType.includes("application/json") || !response.body) {
    let parsed: OpenAiPayload;
    try {
      parsed = (await response.json()) as OpenAiPayload;
    } catch {
      throw new AiReadingError(
        "EMPTY_RESPONSE",
        localizedMsg(
          locale,
          "AI 接口返回了无法解析的响应内容。",
          "The AI endpoint returned an unreadable response.",
          "AI エンドポイントから解析できない応答が返されました。"
        )
      );
    }

    if (parsed.error?.message) {
      throw new AiReadingError("UPSTREAM_ERROR", parsed.error.message);
    }

    const fullText = extractNonStreamText(parsed);
    if (!fullText.trim()) {
      throw new AiReadingError(
        "EMPTY_RESPONSE",
        localizedMsg(
          locale,
          "AI 接口未返回有效解读文本，请更换模型或稍后重试。",
          "The AI endpoint returned an empty interpretation. Try another model or retry shortly.",
          "AI エンドポイントから有効なテキストが得られませんでした。モデル変更または再試行をお試しください。"
        )
      );
    }

    onDelta(fullText);
    return fullText;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let lineBuffer = "";
  let rawFallback = "";
  let sawSseData = false;
  let accumulated = "";
  let streamError: string | null = null;

  const processLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line || line.startsWith(":")) return;
    if (!line.startsWith("data:")) return;

    sawSseData = true;
    const dataStr = line.slice(5).trim();
    if (!dataStr || dataStr === "[DONE]") return;

    try {
      const parsed = JSON.parse(dataStr) as OpenAiPayload;
      if (parsed.error?.message) {
        streamError = parsed.error.message;
        return;
      }

      const choice = parsed.choices?.[0];
      const deltaText =
        extractTextContent(choice?.delta?.content) ||
        extractTextContent(choice?.message?.content) ||
        (typeof choice?.text === "string" ? choice.text : "");

      if (deltaText.length > 0) {
        accumulated += deltaText;
        onDelta(deltaText);
      }
    } catch {
      // Ignore partial or non-JSON SSE keep-alive frames
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const decoded = decoder.decode(value, { stream: true });
      if (!sawSseData && rawFallback.length < 131_072) {
        rawFallback += decoded;
      }
      lineBuffer += decoded;

      const lines = lineBuffer.split(/\r?\n/);
      lineBuffer = lines.pop() ?? "";
      for (const line of lines) {
        processLine(line);
        if (streamError) {
          throw new AiReadingError("UPSTREAM_ERROR", streamError);
        }
      }
    }

    const tail = decoder.decode();
    if (tail) {
      if (!sawSseData && rawFallback.length < 131_072) {
        rawFallback += tail;
      }
      lineBuffer += tail;
    }

    if (lineBuffer.trim()) {
      for (const line of lineBuffer.split(/\r?\n/)) {
        processLine(line);
        if (streamError) {
          throw new AiReadingError("UPSTREAM_ERROR", streamError);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  // Secondary fallback: provider ignored stream=true and sent JSON with an unusual Content-Type
  if (!accumulated && !sawSseData && rawFallback.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(rawFallback.trim()) as OpenAiPayload;
      if (parsed.error?.message) {
        throw new AiReadingError("UPSTREAM_ERROR", parsed.error.message);
      }
      const text = extractNonStreamText(parsed);
      if (text) {
        accumulated = text;
        onDelta(text);
      }
    } catch (err) {
      if (err instanceof AiReadingError) throw err;
    }
  }

  if (!accumulated.trim()) {
    throw new AiReadingError(
      "EMPTY_RESPONSE",
      localizedMsg(
        locale,
        "未收到有效的 AI 流式解读内容，请检查模型名称与接口配置。",
        "No valid AI streaming content was received. Please verify your model name and endpoint configuration.",
        "有効な AI ストリーム応答を受信できませんでした。モデル名とエンドポイント設定をご確認ください。"
      )
    );
  }

  return accumulated;
}

export async function testBrowserDirectConnection(
  config: BrowserDirectAiConfig,
  locale: Locale
): Promise<{ ok: boolean; message: string }> {
  const resolvedLocale = resolveReadingLocale(locale);
  const apiKey = config.apiKey?.trim() || "";
  const baseUrl = config.baseUrl?.trim() || DEFAULT_AI_BASE_URL;
  const model = config.model?.trim() || DEFAULT_AI_MODEL;

  if (!apiKey) {
    return {
      ok: false,
      message: localizedMsg(
        resolvedLocale,
        "请先填写 API Key 再进行连接测试。",
        "Please enter an API key before testing the connection.",
        "接続テストを行う前に API キーを入力してください。"
      ),
    };
  }

  if (!isValidHttpUrl(baseUrl)) {
    return {
      ok: false,
      message: localizedMsg(
        resolvedLocale,
        "Base URL 格式无效，请以 http:// 或 https:// 开头。",
        "Invalid Base URL format. It must start with http:// or https://.",
        "Base URL の形式が無効です。http:// または https:// で始めてください。"
      ),
    };
  }

  const endpoint = normalizeChatCompletionsEndpoint(baseUrl);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Say OK" }],
        max_tokens: 8,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorMessage = await extractHttpErrorMessage(
        response,
        resolvedLocale
      );
      return { ok: false, message: errorMessage };
    }

    try {
      const data = (await response.json()) as OpenAiPayload;
      if (data?.error?.message) {
        return { ok: false, message: data.error.message };
      }
    } catch {
      // Some compatible endpoints may return empty or non-JSON 200 on tiny test calls
    }

    return {
      ok: true,
      message: localizedMsg(
        resolvedLocale,
        `浏览器直连成功！模型「${model}」响应正常。`,
        `Browser-direct connection succeeded! Model "${model}" responded normally.`,
        `ブラウザ直結テスト成功！モデル「${model}」の応答を確認しました。`
      ),
    };
  } catch (err) {
    if (isAbortError(err)) {
      return {
        ok: false,
        message: localizedMsg(
          resolvedLocale,
          "连接 AI 接口超时（超过 20 秒），请检查网络或服务商状态。",
          "Connection timed out after 20 seconds. Please check your network or provider status.",
          "AI エンドポイントへの接続がタイムアウトしました（20秒超過）。ネットワークやサービス状況をご確認ください。"
        ),
      };
    }

    if (err instanceof TypeError) {
      return {
        ok: false,
        message: formatCorsHint(resolvedLocale),
      };
    }

    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : localizedMsg(
              resolvedLocale,
              "浏览器直连测试失败，请稍后重试。",
              "Browser-direct connection test failed. Please try again later.",
              "ブラウザ直結テストに失敗しました。しばらくしてから再度お試しください。"
            ),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
