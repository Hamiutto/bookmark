import { isIP } from "node:net";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import { cleanExtractedMarkdown, createMarkdownTurndown } from "@/lib/markdown";
import { cleanExtractedTitle } from "@/lib/title";

export interface ExtractResult {
  url: string;
  finalUrl: string;
  canonicalUrl: string | null;
  title: string | null;
  description: string | null;
  siteName: string | null;
  author: string | null;
  publishedAt: string | null;
  imageUrl: string | null;
  contentMd: string | null;
  plainText: string | null;
  excerpt: string | null;
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const FALLBACK_SELECTORS = [
  "article",
  "main",
  "[role='main']",
  ".main-page-content",
  ".article-content",
  ".article__content",
  ".post-content",
  ".post__content",
  ".entry-content",
  ".content",
  ".markdown-body",
  ".doc-content",
  ".documentation",
  "#content",
  "#main",
];

const REMOVE_SELECTORS = [
  "script",
  "style",
  "noscript",
  "nav",
  "aside",
  "footer",
  "form",
  "button",
  "svg",
  "canvas",
  "iframe",
  "[hidden]",
  "[aria-hidden='true']",
  ".advertisement",
  ".ads",
  ".ad",
  ".banner",
  ".breadcrumb",
  ".breadcrumbs",
  ".sidebar",
  ".toc",
  ".table-of-contents",
  ".pagination",
  ".related",
  ".share",
  ".social",
];

/** 判断点分十进制 IPv4 是否落在非公网 / 保留网段（回环、内网、链路本地、CGNAT、组播与保留段） */
function isNonPublicIPv4(ip: string): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  const octets = parts.map(Number);
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b, c] = octets;
  return (
    a === 0 || // 0.0.0.0/8
    a === 10 || // 10.0.0.0/8
    (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10（CGNAT）
    a === 127 || // 127.0.0.0/8 回环
    (a === 169 && b === 254) || // 169.254.0.0/16 链路本地（含云元数据）
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12 内网
    (a === 192 && b === 168) || // 192.168.0.0/16 内网
    (a === 192 && b === 0) || // 192.0.0.0/24、192.0.2.0/24
    (a === 198 && (b === 18 || b === 19)) || // 198.18.0.0/15 基准测试
    (a === 198 && b === 51 && c === 100) || // 198.51.100.0/24
    (a === 203 && b === 0 && c === 113) || // 203.0.113.0/24
    a >= 224 // 224.0.0.0/4 组播 + 240.0.0.0/4 保留
  );
}

/** 判断 IPv6 是否非公网：回环、未指定、IPv4 映射、链路本地、站点本地、ULA、组播 */
function isNonPublicIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::" || lower === "::1") return true;

  // IPv4 映射地址（::ffff:0:0/96）：取出内嵌 IPv4 再判断
  if (lower.startsWith("::ffff:")) {
    const rest = lower.slice(7);
    // URL 解析器会把内嵌 IPv4 规整成十六进制组（::ffff:7f00:1 → 127.0.0.1）
    const groups = rest.split(":");
    if (groups.length === 2) {
      const hi = parseInt(groups[0], 16);
      const lo = parseInt(groups[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        return isNonPublicIPv4(`${hi >> 8}.${hi & 0xff}.${lo >> 8}.${lo & 0xff}`);
      }
    }
    // 兜底：仍以点分形式出现时直接按 IPv4 判断
    if (rest.includes(".")) return isNonPublicIPv4(rest);
    return false;
  }

  // 链路本地 fe80::/10 与站点本地 fec0::/10（首段 fe80–feff）
  if (lower.startsWith("fe") && "89abcdef".includes(lower[2])) return true;
  // 组播 ff00::/8
  if (lower.startsWith("ff")) return true;
  // 唯一本地地址 ULA fc00::/7
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
  return false;
}

/** 校验 URL：仅 http/https，且拒绝内网/本机地址（防 SSRF） */
export function isValidPublicUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;

  // IPv6 字面量带方括号（如 [::1]），去掉后再判断
  let host = url.hostname.toLowerCase();
  if (host.startsWith("[") && host.endsWith("]")) host = host.slice(1, -1);

  // IANA 保留/特殊用途域名后缀，无需 DNS 即可拦截
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".localdomain") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    return false;
  }

  const kind = isIP(host);
  if (kind === 4) return !isNonPublicIPv4(host);
  if (kind === 6) return !isNonPublicIPv6(host);

  // 普通域名：不在此处做 DNS 反查（避免异步依赖与重绑定竞态），交给 fetch 解析
  return true;
}

function meta(doc: Document, selector: string): string | null {
  const el = doc.querySelector(selector);
  if (!el) return null;
  const v = el.getAttribute("content") ?? el.getAttribute("property");
  return v?.trim() || null;
}

function parsePublishedAt(doc: Document): string | null {
  const candidates = [
    meta(doc, 'meta[property="article:published_time"]'),
    meta(doc, 'meta[name="date"]'),
    meta(doc, 'meta[name="publishdate"]'),
    meta(doc, 'meta[property="og:published_time"]'),
  ];
  for (const c of candidates) {
    if (c) {
      const t = Date.parse(c);
      if (!Number.isNaN(t)) return new Date(t).toISOString();
    }
  }
  return null;
}

function normalizeSpace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function collectJsonLdTitles(value: unknown, out: string[]): void {
  if (!value || out.length >= 8) return;
  if (Array.isArray(value)) {
    value.forEach((item) => collectJsonLdTitles(item, out));
    return;
  }
  if (typeof value !== "object") return;

  const record = value as Record<string, unknown>;
  for (const key of ["headline", "name"]) {
    const candidate = record[key];
    if (typeof candidate === "string") out.push(candidate);
  }
  collectJsonLdTitles(record["@graph"], out);
  collectJsonLdTitles(record.mainEntity, out);
}

function jsonLdTitles(doc: Document): string[] {
  const titles: string[] = [];
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
    const raw = script.textContent?.trim();
    if (!raw) return;
    try {
      collectJsonLdTitles(JSON.parse(raw), titles);
    } catch {
      /* ignore malformed JSON-LD */
    }
  });
  return titles;
}

function extractTitle(doc: Document, url: string): string | null {
  const candidates = [
    meta(doc, 'meta[property="og:title"]'),
    meta(doc, 'meta[name="twitter:title"]'),
    meta(doc, 'meta[name="parsely-title"]'),
    meta(doc, 'meta[name="sailthru.title"]'),
    meta(doc, 'meta[name="dc.title"]'),
    ...jsonLdTitles(doc),
    doc.querySelector("h1")?.textContent ?? null,
    doc.querySelector("title")?.textContent ?? null,
  ];

  for (const candidate of candidates) {
    const title = cleanExtractedTitle(candidate, url);
    if (title) return title;
  }
  return null;
}

function excerptFrom(text: string, fallback: string | null): string | null {
  const clean = normalizeSpace(text);
  if (clean) return clean.slice(0, 180);
  return fallback;
}

function cloneReadableElement(element: Element, baseUrl: string): Element {
  const clone = element.cloneNode(true) as Element;
  clone.querySelectorAll(REMOVE_SELECTORS.join(",")).forEach((el) => el.remove());
  clone.querySelectorAll("a[href]").forEach((el) => {
    const href = el.getAttribute("href");
    if (!href) return;
    try {
      el.setAttribute("href", new URL(href, baseUrl).toString());
    } catch {
      /* keep original */
    }
  });
  clone.querySelectorAll("img[src]").forEach((el) => {
    const src = el.getAttribute("src");
    if (!src) return;
    try {
      el.setAttribute("src", new URL(src, baseUrl).toString());
    } catch {
      /* keep original */
    }
  });
  return clone;
}

function linkDensity(element: Element): number {
  const textLen = normalizeSpace(element.textContent ?? "").length;
  if (textLen === 0) return 1;
  let linkTextLen = 0;
  element.querySelectorAll("a").forEach((link) => {
    linkTextLen += normalizeSpace(link.textContent ?? "").length;
  });
  return linkTextLen / textLen;
}

function candidateScore(element: Element, title: string | null): number {
  const text = normalizeSpace(element.textContent ?? "");
  const textLen = text.length;
  if (textLen < 80) return 0;

  const paragraphCount = element.querySelectorAll("p, li, blockquote, pre").length;
  const headingCount = element.querySelectorAll("h1, h2, h3").length;
  const density = linkDensity(element);
  const titleBonus = title && text.includes(title.slice(0, 24)) ? 200 : 0;
  const lengthScore = Math.min(textLen, 6000);
  const structureScore = Math.min(paragraphCount * 80 + headingCount * 40, 1200);
  const linkPenalty = density > 0.35 ? Math.round(density * 2500) : 0;

  return lengthScore + structureScore + titleBonus - linkPenalty;
}

function extractFallback(
  doc: Document,
  baseUrl: string,
  title: string | null,
  description: string | null,
): Pick<ExtractResult, "contentMd" | "plainText" | "excerpt"> | null {
  const seen = new Set<Element>();
  const candidates: { element: Element; score: number }[] = [];

  for (const selector of FALLBACK_SELECTORS) {
    doc.querySelectorAll(selector).forEach((element) => {
      if (seen.has(element)) return;
      seen.add(element);
      const clone = cloneReadableElement(element, baseUrl);
      const score = candidateScore(clone, title);
      if (score > 0) candidates.push({ element: clone, score });
    });
  }

  if (!candidates.length && doc.body) {
    const clone = cloneReadableElement(doc.body, baseUrl);
    const score = candidateScore(clone, title);
    if (score > 0) candidates.push({ element: clone, score });
  }

  const best = candidates.sort((a, b) => b.score - a.score)[0];
  if (!best) return null;

  const plainText = normalizeSpace(best.element.textContent ?? "");
  const contentMd = cleanExtractedMarkdown(createMarkdownTurndown().turndown(best.element.innerHTML));
  if (!contentMd || plainText.length < 80) return null;

  return {
    contentMd,
    plainText,
    excerpt: excerptFrom(plainText, description),
  };
}

function shouldUseFallback(
  readabilityText: string | null,
  readabilityMd: string | null,
  fallbackText: string | null,
): boolean {
  const readLen = normalizeSpace(readabilityText ?? readabilityMd ?? "").length;
  const fallbackLen = normalizeSpace(fallbackText ?? "").length;
  if (fallbackLen < 300) return false;
  if (readLen < 300) return true;
  return fallbackLen > readLen * 1.6 && fallbackLen - readLen > 800;
}

/** 核心抓取链路：fetch → jsdom → Readability/DOM fallback → Turndown */
export async function extractContent(url: string): Promise<ExtractResult> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
      "Upgrade-Insecure-Requests": "1",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(9000),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  // 重定向后的最终地址再校验一次：防公网 URL 被 302 到内网后仍被读取
  if (!isValidPublicUrl(res.url)) {
    throw new Error("重定向到非公网地址");
  }

  const finalUrl = res.url;
  const contentType = (res.headers.get("content-type") ?? "").toLowerCase();

  // 明显非 HTML（PDF/图片/音视频/下载）直接判失败，避免存进二进制垃圾
  if (/pdf|image\/|video\/|audio\/|octet-stream/.test(contentType)) {
    throw new Error("非 HTML 内容");
  }

  const html = await res.text();

  const dom = new JSDOM(html, { url: finalUrl });
  const doc = dom.window.document;

  const title = extractTitle(doc, finalUrl);
  const description =
    meta(doc, 'meta[name="description"]') ||
    meta(doc, 'meta[property="og:description"]');
  const siteName = meta(doc, 'meta[property="og:site_name"]');
  const author =
    meta(doc, 'meta[name="author"]') ||
    meta(doc, 'meta[property="article:author"]');
  const imageUrl =
    meta(doc, 'meta[property="og:image"]') ||
    meta(doc, 'meta[name="twitter:image"]');
  const canonicalUrl =
    doc.querySelector('link[rel="canonical"]')?.getAttribute("href") || null;
  const publishedAt = parsePublishedAt(doc);

  let contentMd: string | null = null;
  let plainText: string | null = null;
  let excerpt: string | null = null;

  const reader = new Readability(doc.cloneNode(true) as Document, {
    charThreshold: 140,
  });
  const article = reader.parse();

  if (article?.content) {
    const turndown = createMarkdownTurndown();
    contentMd = cleanExtractedMarkdown(turndown.turndown(article.content));
    plainText = article.textContent ?? null;
    excerpt = article.excerpt ?? description ?? null;
  }

  const fallback = extractFallback(doc, finalUrl, title, description);
  if (fallback && shouldUseFallback(plainText, contentMd, fallback.plainText)) {
    contentMd = fallback.contentMd;
    plainText = fallback.plainText;
    excerpt = fallback.excerpt;
  }

  return {
    url,
    finalUrl,
    canonicalUrl,
    title,
    description,
    siteName,
    author,
    publishedAt,
    imageUrl,
    contentMd,
    plainText,
    excerpt,
  };
}
