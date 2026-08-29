'use client'

import Link from 'next/link'
import { Clock, Eye, EyeOff, Star, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { relativeTime, readStatusLabel, toneClass, toneForTopic } from '@/lib/format'
import type { UiBookmark } from '@/lib/ui-types'
import { cn } from '@/lib/utils'

export function SiteMark({
  bookmark,
  className,
}: {
  bookmark: UiBookmark
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-[5px] bg-muted font-mono text-[9px] font-medium tracking-tight text-muted-foreground',
        className,
      )}
    >
      {bookmark.favicon}
    </span>
  )
}

function TopicDot({ topic, className }: { topic: string | null; className?: string }) {
  if (!topic) return null
  return (
    <span className={cn('flex items-center gap-1.5', className)}>
      <span className={cn('size-1.5 rounded-full', toneClass[toneForTopic(topic)])} />
      <span className="truncate">{topic}</span>
    </span>
  )
}

function SourceBadge({ bookmark }: { bookmark: UiBookmark }) {
  if (bookmark.sourceStatus === 'complete' || bookmark.sourceStatus === 'manual') {
    return null
  }
  const failed = bookmark.sourceStatus === 'failed'
  return (
    <Badge
      variant={failed ? 'destructive' : 'outline'}
      className="text-[10px] font-normal"
    >
      {failed ? '需补充' : '部分提取'}
    </Badge>
  )
}

type BookmarkItemProps = {
  bookmark: UiBookmark
  deleting?: boolean
  onDelete?: (bookmark: UiBookmark) => void
}

/** 垂直卡片：Recently Saved 与网格视图 */
export function BookmarkCard({ bookmark, deleting, onDelete }: BookmarkItemProps) {
  return (
    <article className="group flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-foreground/16 hover:shadow-sm">
      <div className="flex items-start gap-2.5">
        <Link
          href={`/bookmarks/${bookmark.id}`}
          className="flex min-w-0 flex-1 items-start gap-2.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <SiteMark bookmark={bookmark} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h3 className="line-clamp-2 text-sm leading-snug font-medium text-balance decoration-border underline-offset-4 group-hover:underline">
              {bookmark.title}
            </h3>
            <p className="truncate font-mono text-[10px] text-muted-foreground">
              {bookmark.site}
            </p>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          {bookmark.starred ? (
            <Star className="size-3.5 fill-dormant text-dormant" />
          ) : null}
          {onDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`删除 ${bookmark.title}`}
              disabled={deleting}
              onClick={() => onDelete(bookmark)}
              className="text-muted-foreground opacity-100 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <Trash2 />
            </Button>
          ) : null}
        </div>
      </div>

      <Link
        href={`/bookmarks/${bookmark.id}`}
        className="rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
          {bookmark.summary}
        </p>
      </Link>

      <div className="mt-auto flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <TopicDot topic={bookmark.topic} className="text-[11px] text-foreground/70" />
          <SourceBadge bookmark={bookmark} />
          {bookmark.tags.slice(0, 2).map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              className="font-mono text-[10px] font-normal text-muted-foreground"
            >
              {tag}
            </Badge>
          ))}
        </div>

        <div className="flex items-center gap-3 border-t border-border pt-2.5 font-mono text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="size-3" />
            {relativeTime(bookmark.savedAt)}收藏
          </span>
          <span className="flex items-center gap-1">
            {bookmark.lastViewedAt ? (
              <Eye className="size-3" />
            ) : (
              <EyeOff className="size-3" />
            )}
            {bookmark.lastViewedAt
              ? `${relativeTime(bookmark.lastViewedAt)}查看`
              : '未读'}
          </span>
        </div>
      </div>
    </article>
  )
}

/** 横排行：Bookmark List 页面 */
export function BookmarkRow({ bookmark, deleting, onDelete }: BookmarkItemProps) {
  return (
    <article className="group flex items-start gap-3.5 px-4 py-4 transition-colors hover:bg-accent/40 sm:px-6">
      <Link
        href={`/bookmarks/${bookmark.id}`}
        className="mt-0.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <SiteMark bookmark={bookmark} className="size-7 text-[10px]" />
      </Link>

      <Link
        href={`/bookmarks/${bookmark.id}`}
        className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 text-sm leading-snug font-medium text-pretty decoration-border underline-offset-4 group-hover:underline">
            {bookmark.title}
          </h3>
          {bookmark.starred ? (
            <Star className="mt-0.5 size-3.5 shrink-0 fill-dormant text-dormant" />
          ) : null}
          <SourceBadge bookmark={bookmark} />
        </div>

        <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
          {bookmark.summary}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 font-mono text-[10px] text-muted-foreground">
          <span className="text-foreground/60">{bookmark.site}</span>
          <TopicDot topic={bookmark.topic} className="gap-1.5" />
          <span>{relativeTime(bookmark.savedAt)}收藏</span>
          <span>
            {bookmark.lastViewedAt
              ? `${relativeTime(bookmark.lastViewedAt)}查看`
              : '从未查看'}
          </span>
          <span>{bookmark.readingMinutes} 分钟</span>
        </div>
      </Link>

      <div className="hidden w-28 shrink-0 flex-col items-end gap-2 sm:flex">
        <Badge
          variant={bookmark.readStatus === 'unread' ? 'secondary' : 'outline'}
          className="text-[10px] font-normal"
        >
          {readStatusLabel[bookmark.readStatus]}
        </Badge>
        {bookmark.progress > 0 && bookmark.progress < 100 ? (
          <div className="flex w-full flex-col items-end gap-1">
            <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
              阅读 {bookmark.progress}%
            </span>
            <span
              className="h-1 w-16 overflow-hidden rounded-full bg-muted"
              aria-label={`阅读进度 ${bookmark.progress}%`}
            >
              <span
                className="block h-full rounded-full bg-foreground/50"
                style={{ width: `${bookmark.progress}%` }}
              />
            </span>
          </div>
        ) : null}
      </div>
      {onDelete ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`删除 ${bookmark.title}`}
          disabled={deleting}
          onClick={() => onDelete(bookmark)}
          className="shrink-0 text-muted-foreground opacity-100 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          <Trash2 />
        </Button>
      ) : null}
    </article>
  )
}
