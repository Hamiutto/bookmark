import type { ExtractResult } from "@/lib/extract";

export interface AiResult {
  aiSummary: string | null;
  topic: string | null;
  suggestedTags: string[];
}

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const MODEL = "deepseek-chat";
const EMPTY: AiResult = { aiSummary: null, topic: null, suggestedTags: [] };

export function isAiConfigured(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY);
}

/**
 * 增强层：LLM 生成摘要 + 主题 + 建议标签。
 * 失败/超时/未配 key 一律返回空结果，绝不阻塞收藏。
 */
export async function generateAiMetadata(r: ExtractResult): Promise<AiResult> {
  if (!isAiConfigured()) return EMPTY;

  const text = (r.plainText ?? r.contentMd ?? "").slice(0, 4000);
  const prompt = `你是一个「网址收藏夹」助手。根据网页标题和正文，输出严格 JSON：
{
  "aiSummary": "一句话中文摘要（80 字内）",
  "topic": "一个粗粒度主题词（如：AI 开发 / 产品设计 / 前端技术，尽量简短）",
  "suggestedTags": ["3-6 个中文或英文标签"]
}
只输出 JSON，不要输出其他内容。

标题：${r.title ?? ""}
正文（节选）：
${text}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 300,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!res.ok) return EMPTY;

    const data = await res.json();
    const content: unknown = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content) return EMPTY;

    const parsed = JSON.parse(content);
    return {
      aiSummary: typeof parsed.aiSummary === "string" ? parsed.aiSummary : null,
      topic: typeof parsed.topic === "string" ? parsed.topic : null,
      suggestedTags: Array.isArray(parsed.suggestedTags)
        ? parsed.suggestedTags.filter((t: unknown) => typeof t === "string").slice(0, 8)
        : [],
    };
  } catch {
    return EMPTY;
  }
}
