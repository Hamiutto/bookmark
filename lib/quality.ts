import type { ExtractResult } from "@/lib/extract";
import type { SourceStatus } from "@/lib/types";

export interface QualityResult {
  status: SourceStatus;
  missingFields: string[];
}

const BLOCK_KEYWORDS = [
  "captcha",
  "验证码",
  "access denied",
  "403 forbidden",
  "please log in",
  "登录后",
  "登录才能",
  "rate limit",
  "too many requests",
  "are you a robot",
  "cloudflare",
  "安全验证",
  "人机验证",
];

/** 质量评分：决定 sourceStatus + missingFields（不编造数据） */
export function assessQuality(r: ExtractResult): QualityResult {
  const missing: string[] = [];
  if (!r.title) missing.push("title");
  if (!r.contentMd) missing.push("content");

  const combined = `${(r.plainText ?? "").toLowerCase()} ${(r.title ?? "").toLowerCase()}`;

  // 命中验证码/拦截/登录墙关键词 → failed
  if (BLOCK_KEYWORDS.some((k) => combined.includes(k))) {
    return { status: "failed", missingFields: missing.length ? missing : ["content"] };
  }

  const mdLen = (r.contentMd ?? "").trim().length;

  // 正文过短 → failed
  if (mdLen < 50) {
    return { status: "failed", missingFields: missing.length ? missing : ["content"] };
  }

  // 标题缺失或正文偏短 → partial
  if (mdLen < 200 || !r.title) {
    return { status: "partial", missingFields: missing };
  }

  return { status: "complete", missingFields: missing };
}
