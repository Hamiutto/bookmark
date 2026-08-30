const BAD_TITLE_PATTERNS = [
  /access denied/i,
  /attention required/i,
  /captcha/i,
  /checking your browser/i,
  /cloudflare/i,
  /ddos-guard/i,
  /enable javascript/i,
  /forbidden/i,
  /just a moment/i,
  /not acceptable/i,
  /please wait/i,
  /robot/i,
  /security check/i,
  /service unavailable/i,
  /verify you are human/i,
  /verification/i,
  /your request has been blocked/i,
  /安全验证/,
  /安全检测/,
  /人机验证/,
  /访问受限/,
  /访问被拒绝/,
  /请求被拦截/,
  /请稍候/,
  /请完成验证/,
  /验证/,
  /验证码/,
];

const SITE_NAMES: Array<[RegExp, string]> = [
  [/jiqizhixin\.com$/i, "机器之心"],
  [/(^|\.)volcengine\.com$/i, "火山引擎"],
  [/developer\.mozilla\.org$/i, "MDN"],
];

const SITE_BAD_TITLE_PATTERNS: Array<[RegExp, RegExp[]]> = [
  [
    /jiqizhixin\.com$/i,
    [
      /还在费劲爬数据/,
      /机器之心数据服务/,
      /数据服务已上线/,
      /直接获取数据/,
      /高效又稳定/,
    ],
  ],
  [
    /(^|\.)volcengine\.com$/i,
    [
      /火山引擎.*(安全|验证|检测|拦截)/,
      /(安全|验证|检测|拦截).*火山引擎/,
      /请求异常/,
      /访问异常/,
    ],
  ],
];

const GENERIC_SLUGS = new Set([
  "article",
  "articles",
  "blog",
  "content",
  "detail",
  "details",
  "news",
  "newsroom",
  "post",
  "posts",
  "story",
]);

export function hostFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function displaySiteFromHost(host: string): string {
  const hit = SITE_NAMES.find(([pattern]) => pattern.test(host));
  return hit?.[1] ?? host;
}

function hostMatches(rawUrl: string | null | undefined, pattern: RegExp): boolean {
  if (!rawUrl) return false;
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, "");
    return pattern.test(host);
  } catch {
    return false;
  }
}

function isBadTitleForSite(title: string, rawUrl: string | null | undefined): boolean {
  return SITE_BAD_TITLE_PATTERNS.some(
    ([hostPattern, titlePatterns]) =>
      hostMatches(rawUrl, hostPattern) &&
      titlePatterns.some((titlePattern) => titlePattern.test(title)),
  );
}

function isUsefulSlug(part: string): boolean {
  const slug = part.trim();
  if (GENERIC_SLUGS.has(slug.toLowerCase())) return false;
  if (!slug || /^\d+$/.test(slug)) return false;
  if (/^[a-z]$/i.test(slug)) return false;
  if (/^[a-z0-9]{2,3}$/i.test(slug)) return false;
  return /[\u4e00-\u9fa5]/.test(slug) ? slug.length >= 2 : slug.length >= 4;
}

export function cleanExtractedTitle(
  raw: string | null | undefined,
  rawUrl?: string,
): string | null {
  const title = raw
    ?.replace(/\s+/g, " ")
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .trim();
  if (!title || title.length < 2) return null;
  if (/^https?:\/\//i.test(title) || /^www\./i.test(title)) return null;
  if (BAD_TITLE_PATTERNS.some((pattern) => pattern.test(title))) return null;
  if (isBadTitleForSite(title, rawUrl)) return null;
  return title.slice(0, 180);
}

export function fallbackTitleFromUrl(rawUrl: string): string {
  const host = hostFromUrl(rawUrl);
  const site = displaySiteFromHost(host);
  try {
    const url = new URL(rawUrl);
    const parts = url.pathname
      .split("/")
      .map((part) => decodeURIComponent(part))
      .map((part) => part.replace(/\.[a-z0-9]{2,6}$/i, ""))
      .map((part) => part.replace(/[-_]+/g, " ").trim())
      .filter(isUsefulSlug);
    const slug = parts.at(-1);
    return slug ? `${site} · ${slug.slice(0, 80)}` : `${site} · 标题待补充`;
  } catch {
    return `${site} · 标题待补充`;
  }
}
