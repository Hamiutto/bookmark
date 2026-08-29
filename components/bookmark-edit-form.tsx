'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { updateBookmark } from '@/lib/api'
import { htmlToMarkdown } from '@/lib/markdown'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { ReadStatus, UiBookmark, UiTopic } from '@/lib/ui-types'
import { cn } from '@/lib/utils'

const STATUSES: { value: ReadStatus; label: string }[] = [
  { value: 'unread', label: '待阅读' },
  { value: 'reading', label: '阅读中' },
  { value: 'archived', label: '已读完' },
]

export function BookmarkEditForm({
  bookmark,
  topics,
}: {
  bookmark: UiBookmark
  topics: UiTopic[]
}) {
  const router = useRouter()
  const [title, setTitle] = useState(bookmark.title)
  const [topic, setTopic] = useState(bookmark.topic ?? '')
  const [tagsText, setTagsText] = useState(bookmark.tags.join(', '))
  const [summary, setSummary] = useState(bookmark.summary)
  const [note, setNote] = useState(bookmark.note ?? '')
  const [content, setContent] = useState(bookmark.content)
  const [status, setStatus] = useState<ReadStatus>(bookmark.readStatus)
  const [saving, setSaving] = useState(false)
  const contentRef = useRef<HTMLTextAreaElement>(null)

  function insertContentAtSelection(text: string) {
    const textarea = contentRef.current
    const start = textarea?.selectionStart ?? content.length
    const end = textarea?.selectionEnd ?? content.length
    const prefix = content.slice(0, start)
    const suffix = content.slice(end)
    const spacerBefore = prefix && !prefix.endsWith('\n') ? '\n\n' : ''
    const spacerAfter = suffix && !suffix.startsWith('\n') ? '\n\n' : ''
    const next = `${prefix}${spacerBefore}${text}${spacerAfter}${suffix}`
    setContent(next)
    requestAnimationFrame(() => {
      const pos = prefix.length + spacerBefore.length + text.length
      textarea?.setSelectionRange(pos, pos)
      textarea?.focus()
    })
  }

  function handleContentPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const html = e.clipboardData.getData('text/html')
    if (!html) return
    const markdown = htmlToMarkdown(html).trim()
    if (!markdown) return
    e.preventDefault()
    insertContentAtSelection(markdown)
    toast.success('已清洗网页内容', {
      description: 'HTML 已转换为 Markdown，可继续调整后保存。',
    })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const tags = tagsText
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean)
    try {
      await updateBookmark(bookmark.id, {
        title: title.trim() || bookmark.title,
        topic: topic.trim() || null,
        ai_summary: summary.trim() || null,
        saved_reason: note.trim() || null,
        content_md: content,
        read_status: status,
        tags,
      })
      toast.success('已保存')
      router.push(`/bookmarks/${bookmark.id}`)
      router.refresh()
    } catch (err) {
      setSaving(false)
      toast.error('保存失败', {
        description: err instanceof Error ? err.message : '未知错误',
      })
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">编辑收藏</h1>
          <p className="text-sm text-muted-foreground">修改元数据、阅读状态或正文。</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={`/bookmarks/${bookmark.id}`} />}
          >
            取消
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Save data-icon="inline-start" />}
            保存
          </Button>
        </div>
      </div>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">基本信息</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-title">标题</FieldLabel>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Field>

            <Field>
              <FieldLabel>网址</FieldLabel>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-input bg-muted/40 px-2.5 py-1.5">
                <span className="truncate font-mono text-xs text-muted-foreground">
                  {bookmark.url}
                </span>
                <a
                  href={bookmark.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="打开原文"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-topic">主题</FieldLabel>
              <Input
                id="edit-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="例如：AI Agent"
                list="topic-options"
              />
              {topics.length > 0 ? (
                <datalist id="topic-options">
                  {topics.map((t) => (
                    <option key={t.name} value={t.name} />
                  ))}
                </datalist>
              ) : null}
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-tags">标签</FieldLabel>
              <Input
                id="edit-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="用逗号分隔，例如：前端, 工具"
              />
            </Field>

            <Field>
              <FieldLabel>阅读状态</FieldLabel>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                {STATUSES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStatus(s.value)}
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
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">摘要与笔记</CardTitle>
          <CardDescription className="text-xs">AI 生成的摘要可覆盖；笔记是写给你自己的。</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-summary">摘要</FieldLabel>
              <Textarea
                id="edit-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="min-h-20 text-sm"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-note">我的笔记</FieldLabel>
              <Textarea
                id="edit-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="为什么收藏它、何时想回来读…"
                className="min-h-20 text-sm"
              />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">正文</CardTitle>
          <CardDescription className="text-xs">Markdown 格式。可从原网页复制正文，粘贴时会自动清洗。</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            ref={contentRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onPaste={handleContentPaste}
            className="min-h-64 font-mono text-xs leading-relaxed"
            placeholder="# 正文…"
          />
        </CardContent>
      </Card>
    </form>
  )
}
