'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Inbox, LayoutGrid, List, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { BookmarkCard, BookmarkRow } from '@/components/bookmark-card'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { deleteBookmark } from '@/lib/api'
import { toneClass } from '@/lib/format'
import type { UiBookmark, UiTopic } from '@/lib/ui-types'
import { cn } from '@/lib/utils'

const STATUS_FILTERS = [
  { value: '', label: '全部' },
  { value: 'unread', label: '待阅读' },
  { value: 'reading', label: '阅读中' },
  { value: 'archived', label: '已读完' },
  { value: 'starred', label: '星标' },
  { value: 'dormant', label: '沉睡' },
]

export function BookmarkListView({
  bookmarks,
  topics,
  query,
  status,
  topic,
  untagged,
  noreason,
  hasAny,
}: {
  bookmarks: UiBookmark[]
  topics: UiTopic[]
  query: string
  status: string
  topic: string
  untagged: boolean
  noreason: boolean
  hasAny: boolean
}) {
  const router = useRouter()
  const [view, setView] = useState<'grid' | 'list'>('list')
  const [draft, setDraft] = useState(query)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function makeHref(overrides: { q?: string; status?: string; topic?: string } = {}) {
    const params = new URLSearchParams()
    const q = overrides.q !== undefined ? overrides.q : query
    const s = overrides.status !== undefined ? overrides.status : status
    const t = overrides.topic !== undefined ? overrides.topic : topic
    if (q) params.set('q', q)
    if (s) params.set('status', s)
    if (t) params.set('topic', t)
    const str = params.toString()
    return str ? `/bookmarks?${str}` : '/bookmarks'
  }

  function submitSearch() {
    router.push(makeHref({ q: draft.trim() }))
  }

  function clearSearch() {
    setDraft('')
    router.push(makeHref({ q: '' }))
  }

  function clearFilters() {
    setDraft('')
    router.push('/bookmarks')
  }

  async function removeBookmark(bookmark: UiBookmark) {
    if (deletingId) return
    if (!window.confirm(`确定要删除「${bookmark.title}」吗？此操作不可撤销。`)) return
    setDeletingId(bookmark.id)
    try {
      await deleteBookmark(bookmark.id)
      toast.success('已删除')
      router.refresh()
    } catch (e) {
      toast.error('删除失败', {
        description: e instanceof Error ? e.message : '未知错误',
      })
    } finally {
      setDeletingId(null)
    }
  }

  const activeStatus = STATUS_FILTERS.find((s) => s.value === status)?.value

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">收藏</h1>
        <p className="text-sm text-muted-foreground">
          共 {bookmarks.length} 条
          {topic ? ` · 主题「${topic}」` : ''}
          {untagged ? ' · 无标签' : ''}
          {noreason ? ' · 无收藏原因' : ''}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <InputGroup className="h-9 flex-1 bg-card">
            <InputGroupAddon>
              <Search className="text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) submitSearch()
              }}
              placeholder="搜索标题、摘要、站点…"
              aria-label="搜索收藏"
            />
            <InputGroupAddon align="inline-end" className="gap-1.5">
              {draft ? (
                <InputGroupButton
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  onClick={clearSearch}
                  aria-label="清空搜索"
                >
                  <X className="size-3.5" />
                </InputGroupButton>
              ) : null}
              <InputGroupButton type="button" variant="default" onClick={submitSearch}>
                <Search data-icon="inline-start" />
                搜索
              </InputGroupButton>
              </InputGroupAddon>
          </InputGroup>

          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-border p-0.5">
            <button
              type="button"
              onClick={() => setView('list')}
              aria-label="列表视图"
              className={cn(
                'rounded-md p-1.5 transition-colors',
                view === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-label="网格视图"
              className={cn(
                'rounded-md p-1.5 transition-colors',
                view === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((s) => {
            const active = activeStatus === s.value
            return (
              <Button
                key={s.value || 'all'}
                variant={active ? 'secondary' : 'ghost'}
                size="xs"
                nativeButton={false}
                render={<Link href={makeHref({ status: s.value })} />}
              >
                {s.label}
              </Button>
            )
          })}
        </div>

        {topics.length > 0 ? (
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {topics.map((t) => {
              const active = topic === t.name
              return (
                <Link
                  key={t.name}
                  href={makeHref({ topic: active ? '' : t.name })}
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors',
                    active
                      ? 'border-foreground/20 bg-muted text-foreground'
                      : 'border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground',
                  )}
                >
                  <span className={cn('size-1.5 rounded-full', toneClass[t.tone])} />
                  {t.name}
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {t.count}
                  </span>
                </Link>
              )
            })}
          </div>
        ) : null}
      </div>

      {bookmarks.length === 0 ? (
        <Empty className="rounded-xl border bg-card py-16">
          <EmptyMedia variant="icon">
            <Inbox />
          </EmptyMedia>
          {hasAny ? (
            <>
              <EmptyTitle>没有找到匹配的收藏</EmptyTitle>
              <EmptyDescription>换个筛选条件试试。</EmptyDescription>
              <Button variant="outline" size="sm" onClick={clearFilters}>
                清除筛选
              </Button>
            </>
          ) : (
            <>
              <EmptyTitle>还没有收藏</EmptyTitle>
              <EmptyDescription>
                去
                <Link href="/" className="underline underline-offset-4">
                  阅览页
                </Link>
                粘贴第一个网址。
              </EmptyDescription>
            </>
          )}
        </Empty>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {bookmarks.map((bookmark) => (
            <BookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
              deleting={deletingId === bookmark.id}
              onDelete={removeBookmark}
            />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border/70 bg-card">
          {bookmarks.map((bookmark) => (
            <BookmarkRow
              key={bookmark.id}
              bookmark={bookmark}
              deleting={deletingId === bookmark.id}
              onDelete={removeBookmark}
            />
          ))}
        </div>
      )}
    </section>
  )
}
