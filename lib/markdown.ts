import sanitizeHtml from "sanitize-html";
import TurndownService from "turndown";

let _turndown: TurndownService | null = null;

function parseMarkdownDestination(raw: string): { url: string; title: string | null } {
  const value = raw.trim();
  if (!value) return { url: "", title: null };

  if (value.startsWith("<")) {
    const end = value.indexOf(">");
    if (end > 0) {
      return {
        url: value.slice(1, end),
        title: cleanReferenceTitle(value.slice(end + 1)),
      };
    }
  }

  let splitAt = -1;
  for (let i = 0; i < value.length; i += 1) {
    if (/\s/.test(value[i]) && value[i - 1] !== "\\") {
      splitAt = i;
      break;
    }
  }

  if (splitAt === -1) {
    return { url: unescapeMarkdownUrl(value), title: null };
  }

  return {
    url: unescapeMarkdownUrl(value.slice(0, splitAt)),
    title: cleanReferenceTitle(value.slice(splitAt + 1)),
  };
}

function cleanReferenceTitle(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const quoted = value.match(/^["'(](.*)["')]$/);
  return quoted ? quoted[1] : value;
}

function unescapeMarkdownUrl(value: string): string {
  return value.replace(/\\([\\()[\]<>])/g, "$1");
}

function formatReferenceDestination(url: string, title: string | null): string {
  const destination = /[\s<>]/.test(url) ? `<${url.replace(/>/g, "\\>")}>` : url;
  if (!title) return destination;
  return `${destination} "${title.replace(/"/g, '\\"')}"`;
}

function collectReferenceIds(md: string): Set<string> {
  const ids = new Set<string>();
  md.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^\[([^\]]+)]:\s+\S+/);
    if (match) ids.add(match[1].toLowerCase());
  });
  return ids;
}

function nextReferenceId(prefix: string, used: Set<string>): string {
  let i = 1;
  while (used.has(`${prefix}-${i}`)) i += 1;
  const id = `${prefix}-${i}`;
  used.add(id);
  return id;
}

function rewriteMarkdownSegment(segment: string, used: Set<string>): { md: string; refs: string[] } {
  const refs: string[] = [];
  const byTarget = new Map<string, string>();

  function refFor(prefix: "img" | "ref", inner: string): string | null {
    const { url, title } = parseMarkdownDestination(inner);
    if (!url || /^data:image\//i.test(url)) return null;

    const key = `${prefix}\n${url}\n${title ?? ""}`;
    const existing = byTarget.get(key);
    if (existing) return existing;

    const id = nextReferenceId(prefix, used);
    byTarget.set(key, id);
    refs.push(`[${id}]: ${formatReferenceDestination(url, title)}`);
    return id;
  }

  const rewritten = segment
    .replace(/\[!\[([^\]\n]*)]\(((?:\\.|[^)])*)\)]\(((?:\\.|[^)])*)\)/g, "![$1]($2)")
    .replace(/\[!\[([^\]\n]*)]\[([^\]\n]+)]\]\[([^\]\n]+)]/g, "![$1][$2]")
    .replace(/!\[([^\]\n]*)]\(((?:\\.|[^)])*)\)/g, (_match, alt: string, inner: string) => {
      const id = refFor("img", inner);
      return id ? `![${alt}][${id}]` : "";
    })
    .replace(/(^|[^!])\[([^\]\n]+)]\(((?:\\.|[^)])*)\)/g, (_match, prefix: string, text: string, inner: string) => {
      const id = refFor("ref", inner);
      return id ? `${prefix}[${text}][${id}]` : `${prefix}${text}`;
    });

  return { md: rewritten, refs };
}

export function compactMarkdownReferences(md: string): string {
  const used = collectReferenceIds(md);
  const refs: string[] = [];
  const parts = md.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
  const body = parts
    .map((part, index) => {
      if (index % 2 === 1) return part;
      const rewritten = rewriteMarkdownSegment(part, used);
      refs.push(...rewritten.refs);
      return rewritten.md;
    })
    .join("");

  const compact = body.replace(/\n{3,}/g, "\n\n").trim();
  if (!refs.length) return compact;
  return `${compact}\n\n${refs.join("\n")}`.trim();
}

export function createMarkdownTurndown(): TurndownService {
  const turndown = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    linkStyle: "referenced",
    linkReferenceStyle: "full",
  });
  turndown.remove(["script", "style", "noscript"]);
  return turndown;
}

function turndown(): TurndownService {
  if (!_turndown) {
    _turndown = createMarkdownTurndown();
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
  return cleanExtractedMarkdown(turndown().turndown(clean));
}

/** 清理自动抓取生成的 Markdown，避免保存巨大内联图片或追踪像素 */
export function cleanExtractedMarkdown(md: string): string {
  const clean = md
    .replace(/!\[[^\]]*]\(\s*data:image\/[^)]*\)/gi, "")
    .replace(/!\[[^\]]*]\s*\n\s*\(\s*data:image\/[^\n)]*\)?/gi, "")
    .replace(/^.*data:image\/[^\n]+$/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return compactMarkdownReferences(clean);
}

/** Markdown 转纯文本（用于编辑后刷新搜索用的 plain_text） */
export function mdToPlainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ") // 代码块
    .replace(/^\[[^\]]+]:\s+\S+.*$/gm, " ") // 引用式链接定义
    .replace(/!\[([^\]]*)]\[[^\]]+]/g, " $1 ") // 引用式图片
    .replace(/!\[([^\]]*)]\(((?:\\.|[^)])*)\)/g, " $1 ") // 内联图片
    .replace(/\[([^\]]+)]\[[^\]]+]/g, " $1 ") // 引用式链接
    .replace(/\[([^\]]+)]\(((?:\\.|[^)])*)\)/g, " $1 ") // 内联链接
    .replace(/[#>*_`~\[\]()!\-]/g, " ") // Markdown 语法符号
    .replace(/\s+/g, " ")
    .trim();
}
