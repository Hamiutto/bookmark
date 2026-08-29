import sanitizeHtml from "sanitize-html";
import TurndownService from "turndown";

let _turndown: TurndownService | null = null;

function turndown(): TurndownService {
  if (!_turndown) {
    _turndown = new TurndownService({
      headingStyle: "atx",
      codeBlockStyle: "fenced",
      bulletListMarker: "-",
    });
    _turndown.remove(["script", "style", "noscript"]);
  }
  return _turndown;
}

/** 清洗粘贴进来的 HTML 并转 Markdown（智能粘贴兜底） */
export function htmlToMarkdown(html: string): string {
  const clean = sanitizeHtml(html, {
    allowedTags: [
      "p", "h1", "h2", "h3", "h4", "h5", "h6",
      "ul", "ol", "li", "a", "blockquote", "pre", "code",
      "strong", "em", "b", "i", "img",
      "table", "thead", "tbody", "tr", "th", "td", "hr", "br",
    ],
    allowedAttributes: {
      a: ["href"],
      img: ["src", "alt"],
    },
  });
  return turndown().turndown(clean);
}

/** 清理自动抓取生成的 Markdown，避免保存巨大内联图片或追踪像素 */
export function cleanExtractedMarkdown(md: string): string {
  return md
    .replace(/!\[[^\]]*]\(\s*data:image\/[^)]*\)/gi, "")
    .replace(/!\[[^\]]*]\s*\n\s*\(\s*data:image\/[^\n)]*\)?/gi, "")
    .replace(/^.*data:image\/[^\n]+$/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Markdown 转纯文本（用于编辑后刷新搜索用的 plain_text） */
export function mdToPlainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ") // 代码块
    .replace(/[#>*_`~\[\]()!\-]/g, " ") // Markdown 语法符号
    .replace(/\s+/g, " ")
    .trim();
}
