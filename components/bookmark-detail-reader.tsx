'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  Link2,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { deleteBookmark, updateBookmark } from '@/lib/api'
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

function renderInline(md: string): string {
  let html = escapeHtml(md)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text, url) => {
    const safe = /^(https?:\/\/|mailto:|#|\/)/i.test(url) ? url : '#'
    return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${text}</a>`
  })
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
  return html
}

function MarkdownContent({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="text-sm text-muted-foreground">
        没有抓取到正文。可点击「编辑」补充内容，或直接打开原文阅读。
      </p>
    )
  }

  // 按空行切块，code fence 整体保留
  const blocks = content
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)

  return (
    <div className="flex flex-col gap-4">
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
            <Tag key={i} className={cls}>
              {text}
            </Tag>
          )
        }
        if (block.startsWith('>')) {
          return (
            <blockquote
              key={i}
              className="border-l-2 border-border pl-3 text-sm text-muted-foreground"
            >
              {block
                .split('\n')
                .map((l) => l.replace(/^>\s?/, ''))
                .join(' ')}
            </blockquote>
          )
        }
        if (/^[-*]\s/.test(block)) {
          return (
            <ul key={i} className="flex flex-col gap-1.5 pl-1">
              {block
                .split('\n')
                .map((l) => l.replace(/^[-*]\s/, ''))
                .map((item, j) => (
                  <li key={j} className="flex gap-2 text-sm leading-relaxed">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-foreground/40" />
                    <span dangerouslySetInnerHTML={{ __html: renderInline(item) }} />
                  </li>
                ))}
            </ul>
          )
        }
        if (/^\d+\.\s/.test(block)) {
          return (
            <ol key={i} className="flex flex-col gap-1.5 pl-5">
              {block.split('\n').map((item, j) => (
                <li key={j} className="list-decimal text-sm leading-relaxed">
                  <span
                    dangerouslySetInnerHTML={{ __html: renderInline(item.replace(/^\d+\.\s/, '')) }}
                  />
                </li>
              ))}
            </ol>
          )
        }
        return (
          <p
            key={i}
            className="text-[15px] leading-[1.8]"
            dangerouslySetInnerHTML={{ __html: renderInline(block.replace(/\n/g, ' ')) }}
          />
        )
      })}
    </div>
  )
}

/* ---------- 阅读生命周期状态切换 ---------- */

const STATUSES: { value: ReadStatus; label: string }[] = [
  { value: 'unread', label: '待阅读' },
  { value: 'reading', label: '阅读中' },
  { value: 'archived', label: '已读完' },
]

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

  async function patch(patch: Record<string, unknown>) {
    setSaving(true)
    try {
      await updateBookmark(bookmark.id, patch)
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

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* 正文区 */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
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

        <Tabs defaultValue="read">
          <TabsList>
            <TabsTrigger value="read">
              <BookOpen data-icon="inline-start" />
              阅读
            </TabsTrigger>
            <TabsTrigger value="source">原文</TabsTrigger>
          </TabsList>

          <TabsContent value="read" className="pt-4">
            <div className="prose-reader">
              <MarkdownContent content={bookmark.content} />
            </div>
          </TabsContent>

          <TabsContent value="source" className="pt-4">
            <div className="flex flex-col gap-3">
              <p className="text-xs text-muted-foreground">
                抓取到的 Markdown 原文（可到「编辑」页修改）。
              </p>
              <pre className="no-scrollbar max-h-[60vh] overflow-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                {bookmark.content || '（无原文）'}
              </pre>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* 侧栏 */}
      <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-80">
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
              className="min-h-20 text-sm"
            />
            <div className="flex justify-end">
              <Button size="sm" variant="secondary" disabled={saving} onClick={saveNote}>
                <Check data-icon="inline-start" />
                保存笔记
              </Button>
            </div>
          </CardContent>
        </Card>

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
      </aside>
    </div>
  )
}
