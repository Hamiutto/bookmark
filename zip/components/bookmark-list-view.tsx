'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  BookmarkX,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { BookmarkCard, BookmarkRow } from '@/components/bookmark-card'
import { allTags, topics } from '@/lib/mock-data'
import type { Bookmark } from '@/lib/types'

type SortKey = 'saved' | 'viewed' | 'dormant' | 'reading'

const statusFilters = [
  { value: 'all', label: '全部' },
  { value: 'unread', label: '待阅读' },
  { value: 'reading', label: '阅读中' },
  { value: 'archived', label: '已读完' },
  { value: 'starred', label: '星标' },
]

export function BookmarkListView({
  items,
  initialStatus = 'all',
}: {
  items: Bookmark[]
  initialStatus?: string
}) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(initialStatus)
  const [topic, setTopic] = useState('all')
  const [sort, setSort] = useState<SortKey>('saved')
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [loadingMore, setLoadingMore] = useState(false)
  const [activeTag, setActiveTag] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const result = items.filter((bookmark) => {
      if (status === 'starred' && !bookmark.starred) return false
      if (status !== 'all' && status !== 'starred' && bookmark.readStatus !== status)
        return false
      if (topic !== 'all' && bookmark.topicId !== topic) return false
      if (activeTag && !bookmark.tags.includes(activeTag)) return false
      if (!normalized) return true
      return (
        bookmark.title.toLowerCase().includes(normalized) ||
        bookmark.summary.toLowerCase().includes(normalized) ||
        bookmark.site.toLowerCase().includes(normalized) ||
        bookmark.tags.some((tag) => tag.includes(normalized))
      )
    })

    return result.sort((a, b) => {
      if (sort === 'saved') return Date.parse(b.savedAt) - Date.parse(a.savedAt)
      if (sort === 'viewed') {
        return (
          Date.parse(b.lastViewedAt ?? b.savedAt) -
          Date.parse(a.lastViewedAt ?? a.savedAt)
        )
      }
      if (sort === 'dormant') {
        return (
          Date.parse(a.lastViewedAt ?? a.savedAt) -
          Date.parse(b.lastViewedAt ?? b.savedAt)
        )
      }
      return a.readingMinutes - b.readingMinutes
    })
  }, [items, query, status, topic, sort, activeTag])

  function loadMore() {
    setLoadingMore(true)
    window.setTimeout(() => setLoadingMore(false), 1400)
  }

  function reset() {
    setQuery('')
    setStatus('all')
    setTopic('all')
    setActiveTag(null)
  }

  const activeFilterCount = [status !== 'all', topic !== 'all', Boolean(activeTag)].filter(Boolean).length
  const activeFilterLabel = [
    status !== 'all' ? statusFilters.find((item) => item.value === status)?.label : null,
    topic !== 'all' ? topics.find((item) => item.id === topic)?.name : null,
    activeTag,
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/25 p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <InputGroup className="h-9 max-w-xs flex-1 bg-card">
            <InputGroupAddon>
              <Search className="text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="在 247 条收藏中搜索…"
              aria-label="搜索收藏"
            />
          </InputGroup>

          <Select value={topic} onValueChange={(value) => setTopic(value as string)}>
            <SelectTrigger size="sm" className="w-[10.5rem] bg-card">
              <SelectValue placeholder="全部 Topic" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">全部 Topic</SelectItem>
                {topics.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
            <SelectTrigger size="sm" className="w-[9.5rem] bg-card">
              <SelectValue placeholder="排序" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="saved">最近收藏</SelectItem>
                <SelectItem value="viewed">最近查看</SelectItem>
                <SelectItem value="dormant">最久未读</SelectItem>
                <SelectItem value="reading">阅读时长</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <div className="ml-auto flex items-center gap-2">
            <ToggleGroup
              value={[view]}
              onValueChange={(value) => {
                const next = value[value.length - 1]
                if (next === 'list' || next === 'grid') setView(next)
              }}
              className="bg-card"
            >
              <ToggleGroupItem value="list" size="sm" aria-label="列表视图">
                <List />
              </ToggleGroupItem>
              <ToggleGroupItem value="grid" size="sm" aria-label="网格视图">
                <LayoutGrid />
              </ToggleGroupItem>
            </ToggleGroup>
            <Button size="sm" nativeButton={false} render={<Link href="/new" />}>
              <Plus data-icon="inline-start" />
              添加
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1">
            {statusFilters.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setStatus(item.value)}
                aria-pressed={status === item.value}
                className={
                  status === item.value
                    ? 'h-7 rounded-md bg-accent px-2.5 text-xs font-medium text-accent-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none'
                    : 'h-7 rounded-md px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none'
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="h-4 w-px bg-border" />

          <div className="flex flex-wrap items-center gap-1">
            <SlidersHorizontal className="mr-0.5 size-3 text-muted-foreground" />
            {allTags.slice(0, 6).map((tag) => (
              <button
                key={tag.name}
                type="button"
                onClick={() =>
                  setActiveTag(activeTag === tag.name ? null : tag.name)
                }
              >
                <Badge
                  variant={activeTag === tag.name ? 'default' : 'outline'}
                  className="font-mono text-[10px] font-normal"
                >
                  {tag.name}
                  <span className="opacity-60">{tag.count}</span>
                </Badge>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:ml-auto">
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={reset}
                  className="text-[11px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
                >
                  清除筛选
                </button>
              ) : null}
              <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                {filtered.length} / {items.length} 条
              </span>
            </div>
        </div>
        {activeFilterCount > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
            <span className="mr-1 text-[11px] text-muted-foreground">当前筛选</span>
            {activeFilterLabel.map((label) => (
              <Badge key={label} variant="secondary" className="text-[10px] font-normal">
                {label}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <Empty className="rounded-xl border bg-card py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookmarkX />
            </EmptyMedia>
            <EmptyTitle>没有匹配的收藏</EmptyTitle>
            <EmptyDescription>
              当前筛选条件下没有内容。试着换个 Topic，或者直接把新网址粘进快速收藏框。
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="sm" onClick={reset}>
              清除筛选
            </Button>
          </EmptyContent>
        </Empty>
      ) : view === 'list' ? (
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border/70 bg-card shadow-none">
          {filtered.map((bookmark) => (
            <BookmarkRow key={bookmark.id} bookmark={bookmark} />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((bookmark) => (
            <BookmarkCard key={bookmark.id} bookmark={bookmark} />
          ))}
        </div>
      )}

      {filtered.length > 0 ? (
        <div className="flex flex-col gap-3">
          {loadingMore ? (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border/70 bg-card shadow-none">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex items-start gap-3.5 p-4 sm:px-6">
                  <Skeleton className="size-7 rounded-[5px]" />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-4/5" />
                    <Skeleton className="h-2.5 w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <div className="flex justify-center pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <Loader2 data-icon="inline-start" className="animate-spin" />
              ) : null}
              {loadingMore ? '正在加载' : '加载更多'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
