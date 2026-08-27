'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Link2, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { saveBookmark, updateBookmark } from '@/lib/api'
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

export default function NewBookmarkPage() {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim() || saving) return
    setSaving(true)
    try {
      const res = await saveBookmark(url.trim())
      if (note.trim()) {
        await updateBookmark(res.bookmark.id, { saved_reason: note.trim() })
      }
      if (res.fetchError) {
        toast.warning('已收藏，但正文抓取失败', {
          description: '可以到详情页编辑补充正文。',
        })
      } else {
        toast.success('已加入知识库')
      }
      router.push(`/bookmarks/${res.bookmark.id}`)
      router.refresh()
    } catch (err) {
      setSaving(false)
      toast.error('收藏失败', {
        description: err instanceof Error ? err.message : '未知错误',
      })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">手动添加</h1>
        <p className="text-sm text-muted-foreground">
          粘贴网址，AI 会自动抓取标题、摘要与 Topic。
        </p>
      </div>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">新收藏</CardTitle>
          <CardDescription className="text-xs">抓取失败时会降级保存为手动条目。</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="new-url">网址</FieldLabel>
                <Input
                  id="new-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="new-note">笔记（可选）</FieldLabel>
                <Textarea
                  id="new-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="为什么收藏它…"
                  className="min-h-20 text-sm"
                />
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={!url.trim() || saving} className="w-full">
              {saving ? (
                <Loader2 className="animate-spin" data-icon="inline-start" />
              ) : (
                <Plus data-icon="inline-start" />
              )}
              收藏
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link2 className="size-3.5" />
        也可以直接在顶栏搜索框旁的「收藏」按钮快速添加。
      </p>
    </div>
  )
}
