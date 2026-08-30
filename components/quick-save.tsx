'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Link2, Loader2, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { deleteBookmark, saveBookmark } from '@/lib/api'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Kbd } from '@/components/ui/kbd'

export function QuickSave() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    const url = value.trim()
    if (!url || busy) return
    setBusy(true)
    try {
      const res = await saveBookmark(url)
      router.push(`/bookmarks/${res.bookmark.id}`)
      router.refresh()

      if (res.existing) {
        toast.info('已收藏过', {
          description: '这篇之前已经收藏，为你打开原来的条目。',
        })
      } else if (res.fetchError) {
        toast.warning('已收藏，但正文需要补充', {
          description: '网页可能有反爬或安全检测，可以到详情页编辑补充正文。',
        })
      } else {
        toast.success('已收藏', {
          description: res.suggestedTags?.length
            ? 'AI 已生成摘要，并匹配了标签。'
            : 'AI 已生成摘要与主题。',
          action: {
            label: '撤销',
            onClick: () => {
              deleteBookmark(res.bookmark.id)
                .then(() => {
                  router.push('/')
                  router.refresh()
                })
                .catch(() => null)
            },
          },
        })
      }
    } catch (e) {
      setBusy(false)
      toast.error('收藏失败', {
        description: e instanceof Error ? e.message : '未知错误',
      })
    }
  }

  function clearValue() {
    setValue('')
    inputRef.current?.focus()
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <InputGroup className="h-10 bg-card">
        <InputGroupAddon>
          <Link2 className="text-muted-foreground" />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              !event.nativeEvent.isComposing &&
              event.keyCode !== 229
            ) {
              submit()
            }
          }}
          placeholder="粘贴任意网址，AI 会自动抓取标题、摘要与主题…"
          aria-label="快速收藏网址"
          className="text-sm"
        />
        <InputGroupAddon align="inline-end" className="gap-1.5">
          {value ? (
            <InputGroupButton
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={clearValue}
              aria-label="清空网址"
              disabled={busy}
            >
              <X className="size-3.5" />
            </InputGroupButton>
          ) : null}
          <Kbd className="hidden sm:inline-flex">⌘</Kbd>
          <Kbd className="hidden sm:inline-flex">V</Kbd>
          <InputGroupButton
            onClick={submit}
            disabled={!value.trim() || busy}
            variant="default"
            className="ml-1"
          >
            {busy ? (
              <Loader2 className="animate-spin" data-icon="inline-start" />
            ) : (
              <Plus data-icon="inline-start" />
            )}
            收藏
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}
