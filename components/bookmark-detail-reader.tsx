'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FilePenLine,
  Link2,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { deleteBookmark, markBookmarkOpened, updateBookmark } from '@/lib/api'
import { SiteMark } from '@/components/bookmark-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { absoluteDate, readStatusLabel, toneClass, toneForTopic } from '@/lib/format'
import { compactMarkdownReferences } from '@/lib/markdown'
import type { ReadStatus, RelatedItem, UiBookmark } from '@/lib/ui-types'
import { cn } from '@/lib/utils'

/* ---------- 轻量 markdown 渲染（先转义 HTML，再生成安全标签） ---------- */

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeAttribute(s: string) {
  return escapeHtml(s).replace(/'/g, '&#39;')
}

function parseMarkdownDestination(raw: string): string {
  const value = raw.trim().replace(/&amp;/g, '&')
  if (!value) return ''
  if (value.startsWith('<')) {
    const end = value.indexOf('>')
    if (end > 0) return value.slice(1, end)
  }

  let splitAt = -1
  for (let i = 0; i < value.length; i += 1) {
    if (/\s/.test(value[i]) && value[i - 1] !== '\\') {
      splitAt = i
      break
    }
  }

  const url = splitAt === -1 ? value : value.slice(0, splitAt)
  return url.replace(/\\([\\()[\]<>])/g, '$1')
}

function safeHref(raw: string | null | undefined): string | null {
  if (!raw) return null
  const url = parseMarkdownDestination(raw)
  return /^(https?:\/\/|mailto:|#|\/)/i.test(url) ? url : null
}

function safeImageSrc(raw: string | null | undefined): string | null {
  if (!raw) return null
  const url = parseMarkdownDestination(raw)
  if (/^data:image\//i.test(url)) return null
  return /^(https?:\/\/|\/)/i.test(url) ? url : null
}

function parseReferenceDefinitions(content: string): {
  body: string
  references: Map<string, string>
} {
  const references = new Map<string, string>()
  const body: string[] = []

  content.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^\[([^\]]+)]:\s+(.+)$/)
    if (match) {
      references.set(match[1].toLowerCase(), match[2].trim())
      return
    }
    body.push(line)
  })

  return { body: body.join('\n'), references }
}

function refUrl(references: Map<string, string>, id: string): string | null {
  return references.get(id.toLowerCase()) ?? null
}

function renderInline(md: string, references: Map<string, string>): string {
  let html = escapeHtml(md)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
  html = html.replace(/!\[([^\]\n]*)]\[([^\]\n]+)]/g, (_m, alt, id) => {
    const safe = safeImageSrc(refUrl(references, id))
    if (!safe) return ''
    return `<img src="${escapeAttribute(safe)}" alt="${escapeAttribute(alt)}" loading="lazy" class="my-3 max-h-[420px] w-full rounded-lg border border-border bg-muted/20 object-contain" />`
  })
  html = html.replace(/!\[([^\]\n]*)]\(((?:\\.|[^)])*)\)/g, (_m, alt, url) => {
    const safe = safeImageSrc(url)
    if (!safe) return ''
    return `<img src="${escapeAttribute(safe)}" alt="${escapeAttribute(alt)}" loading="lazy" class="my-3 max-h-[420px] w-full rounded-lg border border-border bg-muted/20 object-contain" />`
  })
  html = html.replace(/\[([^\]]+)]\[([^\]\n]+)]/g, (_m, text, id) => {
    const safe = safeHref(refUrl(references, id))
    if (!safe) return text
    return `<a href="${escapeAttribute(safe)}" target="_blank" rel="noopener noreferrer">${text}</a>`
  })
  html = html.replace(/\[([^\]]+)]\(((?:\\.|[^)])*)\)/g, (_m, text, url) => {
    const safe = safeHref(url)
    if (!safe) return text
    return `<a href="${escapeAttribute(safe)}" target="_blank" rel="noopener noreferrer">${text}</a>`
  })
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
  return html
}

type ImageToken = {
  alt: string
  src: string
}

function parseStandaloneImages(block: string, references: Map<string, string>): ImageToken[] {
  const source = block
    .replace(/\[!\[([^\]\n]*)]\(((?:\\.|[^)])*)\)]\(((?:\\.|[^)])*)\)/g, '![$1]($2)')
    .replace(/\[!\[([^\]\n]*)]\[([^\]\n]+)]\]\[([^\]\n]+)]/g, '![$1][$2]')

  const images: ImageToken[] = []
  const rest = source.replace(
    /!\[([^\]\n]*)]\(((?:\\.|[^)])*)\)|!\[([^\]\n]*)]\[([^\]\n]+)]/g,
    (_match, inlineAlt: string | undefined, inlineUrl: string | undefined, refAlt: string | undefined, refId: string | undefined) => {
      const src = inlineUrl
        ? safeImageSrc(inlineUrl)
        : refId
          ? safeImageSrc(refUrl(references, refId))
          : null
      if (src) {
        images.push({ alt: inlineAlt ?? refAlt ?? '', src })
      }
      return ''
    },
  )

  if (!images.length) return []
  return rest.replace(/[\s|,，;；]/g, '') ? [] : images
}

function splitMarkdownBlocks(content: string): string[] {
  const blocks: string[] = []
  const current: string[] = []
  let fence: string | null = null

  function flush() {
    const block = current.join('\n').trim()
    if (block) blocks.push(block)
    current.length = 0
  }

  content.replace(/\r\n/g, '\n').split('\n').forEach((line) => {
    const fenceMatch = line.match(/^(```|~~~)/)
    if (fenceMatch) {
      if (fence === fenceMatch[1]) {
        fence = null
      } else if (!fence) {
        fence = fenceMatch[1]
      }
      current.push(line)
      return
    }

    if (!fence && !line.trim()) {
      flush()
      return
    }

    current.push(line)
  })

  flush()
  return blocks
}

function MarkdownContent({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="text-sm text-muted-foreground">
        没有抓取到正文。可点击「编辑」补充内容，或直接打开原文阅读。
      </p>
    )
  }

  const { body, references } = parseReferenceDefinitions(content)

  const blocks = splitMarkdownBlocks(body)

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-4 [overflow-wrap:anywhere]">
      {blocks.map((block, i) => {
        if (block.startsWith('```')) {
          const code = block.replace(/^```[^\n]*\n?/, '').replace(/```$/, '')
          return (
            <pre
              key={i}
              className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed"
            >
              <code>{code}</code>
            </pre>
          )
        }
        const images = parseStandaloneImages(block, references)
        if (images.length) {
          return (
            <div
              key={i}
              className={cn('my-4 grid gap-3', images.length > 1 && 'sm:grid-cols-2')}
            >
              {images.map((image, j) => (
                <figure key={`${image.src}-${j}`} className="overflow-hidden rounded-lg border border-border bg-muted/20">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Markdown images can come from arbitrary remote hosts. */}
                  <img
                    src={image.src}
                    alt={image.alt}
                    loading="lazy"
                    className="max-h-[520px] w-full object-contain"
                  />
                </figure>
              ))}
            </div>
          )
        }
        if (/^\|.+\|\n\|[-:\s|]+\|/.test(block)) {
          const [head, , ...rows] = block.split('\n')
          const headers = head.split('|').slice(1, -1).map((cell) => cell.trim())
          const body = rows.map((row) =>
            row.split('|').slice(1, -1).map((cell) => cell.trim()),
          )
          return (
            <div key={i} className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    {headers.map((header, j) => (
                      <th key={j} className="border-b border-border px-3 py-2 text-left font-medium">
                        <span dangerouslySetInnerHTML={{ __html: renderInline(header, references) }} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {body.map((row, j) => (
                    <tr key={j} className="border-b border-border last:border-0">
                      {row.map((cell, k) => (
                        <td key={k} className="px-3 py-2 text-muted-foreground">
                          <span dangerouslySetInnerHTML={{ __html: renderInline(cell, references) }} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (/^#{1,6}\s/.test(block)) {
          const level = block.match(/^#+/)![0].length
          const text = block.replace(/^#+\s*/, '')
          const Tag = (level <= 3 ? `h${level}` : 'h3') as 'h1' | 'h2' | 'h3'
          const cls =
            level === 1
              ? 'text-xl font-semibold tracking-tight'
              : level === 2
                ? 'text-lg font-semibold tracking-tight'
                : 'text-base font-semibold'
          return (
            <Tag
              key={i}
              className={cls}
              dangerouslySetInnerHTML={{ __html: renderInline(text, references) }}
            />
          )
        }
        if (block.startsWith('>')) {
          return (
            <blockquote
              key={i}
              className="border-l-2 border-border pl-3 text-sm text-muted-foreground"
              dangerouslySetInnerHTML={{
                __html: renderInline(
                  block
                    .split('\n')
                    .map((l) => l.replace(/^>\s?/, ''))
                    .join(' '),
                  references,
                ),
              }}
            />
          )
        }
        if (/^[-*]\s/.test(block)) {
          return (
            <ul key={i} className="flex flex-col gap-1.5 pl-1">
              {block
                .split('\n')
                .map((l) => l.replace(/^[-*]\s/, ''))
                .map((item, j) => (
                  <li key={j} className="flex min-w-0 gap-2 text-sm leading-relaxed [overflow-wrap:anywhere]">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-foreground/40" />
                    <span className="min-w-0" dangerouslySetInnerHTML={{ __html: renderInline(item, references) }} />
                  </li>
                ))}
            </ul>
          )
        }
        if (/^\d+\.\s/.test(block)) {
          return (
            <ol key={i} className="flex flex-col gap-1.5 pl-5">
              {block.split('\n').map((item, j) => (
                <li key={j} className="list-decimal text-sm leading-relaxed [overflow-wrap:anywhere]">
                  <span
                    className="min-w-0"
                    dangerouslySetInnerHTML={{ __html: renderInline(item.replace(/^\d+\.\s/, ''), references) }}
                  />
                </li>
              ))}
            </ol>
          )
        }
        return (
          <p
            key={i}
            className="text-[15px] leading-[1.8] [overflow-wrap:anywhere]"
            dangerouslySetInnerHTML={{ __html: renderInline(block.replace(/\n/g, ' '), references) }}
          />
        )
      })}
    </div>
  )
}

function SourceStatusPanel({ bookmark }: { bookmark: UiBookmark }) {
  if (bookmark.sourceStatus === 'complete' || bookmark.sourceStatus === 'manual') {
    return null
  }

  const failed = bookmark.sourceStatus === 'failed'
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-xl border p-4',
        failed
          ? 'border-destructive/25 bg-destructive/5'
          : 'border-dormant/25 bg-dormant-surface/45',
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className={cn(
            'mt-0.5 size-4 shrink-0',
            failed ? 'text-destructive' : 'text-dormant-foreground',
          )}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm font-medium">
            {failed ? '正文需要手动补充' : '正文可能不完整'}
          </p>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {failed
              ? '这个网页可能限制服务端抓取。可以打开原文复制正文，再回到编辑页粘贴保存。'
              : '已保存当前能提取到的内容；如果发现缺段落、图片或章节，可以继续补充正文。'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-6">
        <Button size="sm" variant="secondary" nativeButton={false} render={<Link href={`/bookmarks/${bookmark.id}/edit`} />}>
          <FilePenLine data-icon="inline-start" />
          补充正文
        </Button>
        <Button size="sm" variant="outline" nativeButton={false} render={<a href={bookmark.url} target="_blank" rel="noopener noreferrer" />}>
          <ExternalLink data-icon="inline-start" />
          打开原文
        </Button>
      </div>
    </div>
  )
}

/* ---------- 阅读生命周期状态切换 ---------- */

const STATUSES: { value: ReadStatus; label: string }[] = [
  { value: 'unread', label: '待阅读' },
  { value: 'reading', label: '阅读中' },
  { value: 'archived', label: '已读完' },
]

function filenameFromTitle(title: string) {
  const base = title
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48)
  return `${base || 'bookmark'}.md`
}

export function BookmarkDetailReader({
  bookmark,
  related,
}: {
  bookmark: UiBookmark
  related: RelatedItem[]
}) {
  const router = useRouter()
  const [starred, setStarred] = useState(bookmark.starred)
  const [status, setStatus] = useState<ReadStatus>(bookmark.readStatus)
  const [progress, setProgress] = useState(bookmark.progress)
  const [note, setNote] = useState(bookmark.note ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const tone = bookmark.topic ? toneForTopic(bookmark.topic) : null
  const sourceMarkdown = compactMarkdownReferences(bookmark.content)

  useEffect(() => {
    const key = `bookmark-opened:${bookmark.id}`
    const lastOpened = Number(sessionStorage.getItem(key))
    if (lastOpened && Date.now() - lastOpened < 5000) return
    sessionStorage.setItem(key, String(Date.now()))
    markBookmarkOpened(bookmark.id).catch(() => {
      sessionStorage.removeItem(key)
    })
  }, [bookmark.id])

  async function patch(patch: Record<string, unknown>) {
    setSaving(true)
    try {
      await updateBookmark(bookmark.id, patch)
      router.refresh()
    } catch (e) {
      toast.error('操作失败', {
        description: e instanceof Error ? e.message : '未知错误',
      })
    } finally {
      setSaving(false)
    }
  }

  async function toggleStar() {
    const next = !starred
    setStarred(next)
    await patch({ starred: next })
  }

  async function setReadStatus(next: ReadStatus) {
    setStatus(next)
    if (next === 'archived') setProgress(100)
    await patch(
      next === 'archived'
        ? { read_status: next, progress: 100 }
        : { read_status: next },
    )
  }

  async function saveNote() {
    await patch({ saved_reason: note })
    toast.success('笔记已保存')
  }

  async function remove() {
    if (!window.confirm('确定要删除这条收藏吗？此操作不可撤销。')) return
    setDeleting(true)
    try {
      await deleteBookmark(bookmark.id)
      toast.success('已删除')
      router.push('/bookmarks')
      router.refresh()
    } catch (e) {
      setDeleting(false)
      toast.error('删除失败', {
        description: e instanceof Error ? e.message : '未知错误',
      })
    }
  }

  async function copyMarkdown() {
    if (!bookmark.content.trim()) return
    try {
      await navigator.clipboard.writeText(sourceMarkdown)
      toast.success('Markdown 已复制')
    } catch (e) {
      toast.error('复制失败', {
        description: e instanceof Error ? e.message : '浏览器未允许访问剪贴板',
      })
    }
  }

  function downloadMarkdown() {
    if (!bookmark.content.trim()) return
    const blob = new Blob([sourceMarkdown], { type: 'text/markdown;charset=utf-8' })
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = filenameFromTitle(bookmark.title)
    document.body.append(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(href)
  }

  function renderReadingStatusCard() {
    return (
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">阅读状态</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setReadStatus(s.value)}
                className={cn(
                  'rounded-md px-1 py-1.5 text-xs font-medium transition-colors',
                  status === s.value
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          <Progress value={progress}>
            <ProgressLabel className="text-xs text-muted-foreground">
              阅读进度
            </ProgressLabel>
            <ProgressValue />
          </Progress>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5" />
              约 {bookmark.readingMinutes} 分钟
            </span>
            <span className="font-mono tabular-nums">{readStatusLabel[status]}</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  function renderNoteCard() {
    return (
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">我的笔记</CardTitle>
          <CardDescription className="text-xs">记下为什么收藏它、何时想回来读。</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：这篇讲的是 agent 编排的三种模式，下周汇报前重读…"
            className="max-h-[34svh] min-h-32 resize-y overflow-y-auto text-sm xl:max-h-[30svh]"
          />
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" disabled={saving} onClick={saveNote}>
              <Check data-icon="inline-start" />
              保存笔记
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  function renderRelatedCard() {
    return (
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">它与什么有关</CardTitle>
          <CardDescription className="text-xs">
            同一主题 / 标签 / 站点下的相关收藏。
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col">
          {related.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              暂时没有相关收藏，积累同类内容后会显示关联。
            </p>
          ) : (
            related.map((item) => (
              <Link
                key={item.bookmark.id}
                href={`/bookmarks/${item.bookmark.id}`}
                className="group flex items-start gap-2.5 border-b border-border py-2.5 last:border-0"
              >
                <SiteMark bookmark={item.bookmark} />
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="line-clamp-2 text-[13px] leading-snug decoration-border underline-offset-4 group-hover:underline">
                    {item.bookmark.title}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Link2 className="size-3" />
                    {item.reason}
                  </span>
                </div>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-8 min-[1120px]:pr-[20rem]">
      {/* 正文区 */}
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/bookmarks" />}>
            <ArrowLeft data-icon="inline-start" />
            返回
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={starred ? '取消星标' : '星标'}
              onClick={toggleStar}
            >
              <Star className={starred ? 'fill-dormant text-dormant' : undefined} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="编辑"
              nativeButton={false}
              render={<Link href={`/bookmarks/${bookmark.id}/edit`} />}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="删除"
              disabled={deleting}
              onClick={remove}
            >
              <Trash2 />
            </Button>
          </div>
        </div>

        <header className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <SiteMark bookmark={bookmark} className="mt-1 size-9 text-[11px]" />
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-xl leading-snug font-semibold tracking-tight text-balance">
                {bookmark.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
                <span>{bookmark.site}</span>
                <span className="flex items-center gap-1">
                  <Clock className="size-3" />
                  {absoluteDate(bookmark.savedAt)} 收藏
                </span>
                <a
                  href={bookmark.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-foreground/70 transition-colors hover:text-foreground"
                >
                  <ExternalLink className="size-3" />
                  打开原文
                </a>
              </div>
            </div>
          </div>

          {bookmark.topic || bookmark.tags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {tone && bookmark.topic ? (
                <span className="flex items-center gap-1.5 text-xs text-foreground/80">
                  <span className={cn('size-1.5 rounded-full', toneClass[tone])} />
                  {bookmark.topic}
                </span>
              ) : null}
              {bookmark.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="font-mono text-[10px] font-normal text-muted-foreground"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}

          <p className="text-sm leading-relaxed text-muted-foreground">
            {bookmark.summary}
          </p>
        </header>

        <Separator />

        <SourceStatusPanel bookmark={bookmark} />

        <Tabs defaultValue="read">
          <TabsList>
            <TabsTrigger value="read">
              <BookOpen data-icon="inline-start" />
              阅读
            </TabsTrigger>
            <TabsTrigger value="source">原文</TabsTrigger>
          </TabsList>

          <TabsContent value="read" className="pt-4">
            <div className="prose-reader min-w-0 max-w-full [overflow-wrap:anywhere]">
              <MarkdownContent content={bookmark.content} />
            </div>
          </TabsContent>

          <TabsContent value="source" className="pt-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  抓取到的 Markdown 原文（可到「编辑」页修改）。
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!bookmark.content.trim()}
                    onClick={copyMarkdown}
                  >
                    <Copy data-icon="inline-start" />
                    复制
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!bookmark.content.trim()}
                    onClick={downloadMarkdown}
                  >
                    <Download data-icon="inline-start" />
                    下载
                  </Button>
                </div>
              </div>
              <pre className="max-w-full overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
                {sourceMarkdown || '（无原文）'}
              </pre>
            </div>
          </TabsContent>
        </Tabs>

        <div className="hidden pt-4 min-[1120px]:block">{renderRelatedCard()}</div>
      </div>

      {/* 侧栏 */}
      <aside className="flex w-full flex-col gap-4 min-[1120px]:fixed min-[1120px]:top-20 min-[1120px]:right-6 min-[1120px]:z-20 min-[1120px]:w-72">
        {renderReadingStatusCard()}
        {renderNoteCard()}
        <div className="min-[1120px]:hidden">{renderRelatedCard()}</div>
      </aside>
    </div>
  )
}
