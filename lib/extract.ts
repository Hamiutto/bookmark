import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import TurndownService from "turndown";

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

/** 校验 URL：仅 http/https，且拒绝内网/本机地址（防 SSRF） */
export function isValidPublicUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  const h = url.hostname.toLowerCase();
  if (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return false;
  }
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

/** 核心抓取链路：fetch → jsdom → Readability → Turndown */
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

  const finalUrl = res.url;
  const contentType = (res.headers.get("content-type") ?? "").toLowerCase();

  // 明显非 HTML（PDF/图片/音视频/下载）直接判失败，避免存进二进制垃圾
  if (/pdf|image\/|video\/|audio\/|octet-stream/.test(contentType)) {
    throw new Error("非 HTML 内容");
  }

  const html = await res.text();

  const dom = new JSDOM(html, { url: finalUrl });
  const doc = dom.window.document;

  const title =
    meta(doc, 'meta[property="og:title"]') ||
    meta(doc, 'meta[name="twitter:title"]') ||
    doc.querySelector("title")?.textContent?.trim() ||
    null;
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
    const turndown = new TurndownService({
      headingStyle: "atx",
      codeBlockStyle: "fenced",
      bulletListMarker: "-",
    });
    turndown.remove(["script", "style", "noscript"]);
    contentMd = turndown.turndown(article.content);
    plainText = article.textContent ?? null;
    excerpt = article.excerpt ?? description ?? null;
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
