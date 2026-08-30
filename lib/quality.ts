import type { ExtractResult } from "@/lib/extract";
import type { SourceStatus } from "@/lib/types";

export interface QualityResult {
  status: SourceStatus;
  missingFields: string[];
  reason?: "blocked" | "short" | "incomplete" | "no_article" | "partial";
  message?: string;
}

const DIRECT_BLOCK_KEYWORDS = [
  "403 forbidden",
  "access denied",
  "request blocked",
  "temporarily blocked",
  "too many requests",
  "rate limit exceeded",
  "please log in",
  "please login",
  "login required",
  "are you a robot",
  "checking your browser",
  "checking if the site connection is secure",
  "verify you are human",
  "human verification",
  "complete the security check",
  "security check",
  "security verification",
  "browser check",
  "enable javascript",
  "please enable javascript",
  "javascript is disabled",
  "enable cookies",
  "please enable cookies",
  "just a moment",
  "bot detection",
  "automated access",
  "unusual traffic",
  "suspicious activity",
  "verify your identity",
  "ddos-guard",
  "cf_app_waf",
  "cf-chl",
  "cf_clearance",
  "__cf_bm",
  "cf-browser-verification",
  "challenge-platform",
  "g-recaptcha",
  "h-captcha",
  "hcaptcha",
  "turnstile",
  "px-captcha",
  "datadome",
  "incapsula incident id",
  "aliyun captcha",
  "ac_opt",
  "requestinfo = {",
  "请完成安全验证",
  "请进行安全验证",
  "拖动滑块",
  "滑块验证",
  "无痕验证",
  "智能验证",
  "人机验证",
  "机器人验证",
  "验证码组件",
  "网页包含阿里云验证码组件",
  "用于人机识别，保护网站安全",
  "访问过于频繁",
  "当前访问疑似异常",
  "检测到异常流量",
  "存在异常访问行为",
  "请开启 javascript",
  "请开启 cookie",
  "请启用 cookie",
  "登录后",
  "登录才能",
  "正在进行安全检测",
  "为保障您的访问安全",
  "系统正在检测当前网络环境",
  "该过程通常需要几秒",
  "请耐心等待",
  "火山引擎正在进行安全检测",
  "还在_费劲_爬数据",
  "机器之心数据服务已上线",
  "深入合作请联系",
  "zhaoyunfeng@jiqizhixin.com",
];

const SECURITY_PROVIDERS = [
  "cloudflare",
  "akamai",
  "imperva",
  "incapsula",
  "datadome",
  "perimeterx",
  "human security",
  "distil networks",
  "sucuri",
  "mod_security",
  "reblaze",
  "aliyun",
  "alibaba cloud",
  "tencent cloud",
  "baidu security",
  "huawei cloud",
  "volcengine",
  "阿里云",
  "腾讯云",
  "百度安全",
  "华为云",
  "火山引擎",
  "360网站卫士",
  "360 网站卫士",
  "奇安信",
  "知道创宇",
];

const CHALLENGE_CONTEXT_KEYWORDS = [
  "captcha",
  "challenge",
  "blocked",
  "verification",
  "verify",
  "browser check",
  "security check",
  "enable javascript",
  "enable cookies",
  "bot",
  "robot",
  "suspicious",
  "unusual traffic",
  "安全验证",
  "安全检测",
  "人机验证",
  "机器人验证",
  "验证码",
  "滑块",
  "访问安全",
  "异常访问",
  "异常流量",
  "访问过于频繁",
  "风控",
  "防火墙",
];

const CHALLENGE_PATTERNS = [
  /\bwindow\._cf_chl_opt\b/i,
  /\bcf_chl_\w+/i,
  /\bcf-ray\b/i,
  /\bdata-callback=["']?on(?:captcha|recaptcha)/i,
  /\b(?:grecaptcha|hcaptcha|turnstile)\.(?:render|execute)\b/i,
  /\b_perimeterx\b|\bpxvid\b|\bpxhd\b/i,
  /\bakamai(?:ghost| bot manager| bm_|_abck| bm_sz)\b/i,
  /\b(?:incap_ses|visid_incap|reese84)\b/i,
  /\bdatadome(?:=|\.co|captcha)/i,
  /\bsucuri_cloudproxy_js\b/i,
  /\brequestinfo\s*=\s*\{/i,
  /\bac_opt\b/i,
  /\baliyun(?:captcha|waf)\b/i,
];

const SCRIPT_LINE_PATTERNS = [
  /<script\b|<\/script>/i,
  /\b(?:window|document|location|navigator)\./,
  /\b(?:var|let|const)\s+[$A-Z_a-z][\w$]*\s*=/,
  /\bfunction\s*[$A-Z_a-z][\w$]*\s*\(/,
  /\b(?:eval|setTimeout|setInterval)\s*\(/,
  /[{][^。！？.!?]{40,}[}]/,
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

function containsAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

function hasChallengeSignal(combined: string): boolean {
  if (containsAny(combined, DIRECT_BLOCK_KEYWORDS)) return true;
  if (CHALLENGE_PATTERNS.some((pattern) => pattern.test(combined))) return true;

  return (
    containsAny(combined, SECURITY_PROVIDERS) &&
    containsAny(combined, CHALLENGE_CONTEXT_KEYWORDS)
  );
}

function readableBlockCount(md: string): number {
  return md
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(
      (block) =>
        (/[\u4e00-\u9fff]{12}/.test(block) || /[A-Za-z]{24}/.test(block)) &&
        /[。！？.!?，,]/.test(block),
    ).length;
}

function looksScriptLike(md: string, text: string): boolean {
  const lines = md
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return false;

  const scriptLines = lines.filter((line) =>
    SCRIPT_LINE_PATTERNS.some((pattern) => pattern.test(line)),
  ).length;
  const scriptLineRatio = scriptLines / lines.length;
  const readableBlocks = readableBlockCount(md);
  const longTokens = text.match(/[A-Za-z0-9_./:=?&%+-]{96,}/g) ?? [];
  const wrappedJsonLike = /^[\[{].{300,}[\]}]$/.test(text);

  if (scriptLineRatio > 0.45 && readableBlocks < 3 && text.length > 300) {
    return true;
  }

  if (longTokens.length >= 3 && readableBlocks < 3 && scriptLines >= 2) {
    return true;
  }

  return wrappedJsonLike && readableBlocks < 2;
}

/** 质量评分：决定 sourceStatus + missingFields（不编造数据） */
export function assessQuality(r: ExtractResult): QualityResult {
  const missing: string[] = [];
  if (!r.title) missing.push("title");
  if (!r.contentMd) missing.push("content");

  const contentMd = r.contentMd ?? "";
  const text = normalize(r.plainText ?? contentMd);
  const combined = `${text.toLowerCase()} ${(r.title ?? "").toLowerCase()}`;

  // 命中验证码/拦截/登录墙/安全挑战信号 → failed
  if (hasChallengeSignal(combined) || looksScriptLike(contentMd, text)) {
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
