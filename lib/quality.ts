import type { ExtractResult } from "@/lib/extract";
import type { SourceStatus } from "@/lib/types";

export interface QualityResult {
  status: SourceStatus;
  missingFields: string[];
  reason?: "blocked" | "short" | "incomplete" | "no_article" | "partial";
  message?: string;
}

const BLOCK_KEYWORDS = [
  "captcha",
  "验证码",
  "access denied",
  "403 forbidden",
  "forbidden",
  "please log in",
  "please login",
  "登录后",
  "登录才能",
  "rate limit",
  "too many requests",
  "are you a robot",
  "cloudflare",
  "checking your browser",
  "checking if the site connection is secure",
  "verify you are human",
  "human verification",
  "security check",
  "security verification",
  "browser check",
  "enable javascript",
  "please enable javascript",
  "javascript is disabled",
  "just a moment",
  "ddos-guard",
  "bot detection",
  "unusual traffic",
  "temporarily blocked",
  "cf_app_waf",
  "ac_opt",
  "requestinfo = {",
  "aliyun captcha",
  "安全验证",
  "人机验证",
  "安全检测",
  "访问安全",
  "正在进行安全检测",
  "为保障您的访问安全",
  "系统正在检测当前网络环境",
  "该过程通常需要几秒",
  "请耐心等待",
  "火山引擎正在进行安全检测",
  "机器人验证",
  "阿里云验证码",
  "阿里云验证",
  "验证码组件",
  "网页包含阿里云验证码组件",
  "用于人机识别，保护网站安全",
  "滑块验证",
  "无痕验证",
  "还在_费劲_爬数据",
  "机器之心数据服务已上线",
  "深入合作请联系",
  "zhaoyunfeng@jiqizhixin.com",
];

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function blockCount(md: string): number {
  return md
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean).length;
}

/** 质量评分：决定 sourceStatus + missingFields（不编造数据） */
export function assessQuality(r: ExtractResult): QualityResult {
  const missing: string[] = [];
  if (!r.title) missing.push("title");
  if (!r.contentMd) missing.push("content");

  const contentMd = r.contentMd ?? "";
  const text = normalize(r.plainText ?? contentMd);
  const combined = `${text.toLowerCase()} ${(r.title ?? "").toLowerCase()}`;

  // 命中验证码/拦截/登录墙关键词 → failed
  if (BLOCK_KEYWORDS.some((k) => combined.includes(k))) {
    return {
      status: "failed",
      missingFields: missing.length ? missing : ["content"],
      reason: "blocked",
      message: "网页可能触发反爬或安全检测，已降级为手动补全",
    };
  }

  if (!r.contentMd) {
    return {
      status: "failed",
      missingFields: missing.length ? missing : ["content"],
      reason: "no_article",
      message: "没有识别到可用正文，已降级为手动补全",
    };
  }

  const mdLen = contentMd.trim().length;
  const textLen = text.length;
  const blocks = blockCount(contentMd);

  // 正文过短 → failed
  if (mdLen < 80 || textLen < 80) {
    return {
      status: "failed",
      missingFields: missing.length ? missing : ["content"],
      reason: "short",
      message: "正文抓取结果过短，已降级为手动补全",
    };
  }

  // 标题缺失或正文偏短 → partial，前端提示用户可补全
  if (mdLen < 600 || textLen < 500 || blocks < 3 || !r.title) {
    return {
      status: "partial",
      missingFields: missing,
      reason: r.title ? "incomplete" : "partial",
      message: "正文可能只提取到一部分，可按需补充",
    };
  }

  return { status: "complete", missingFields: missing };
}
