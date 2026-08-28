'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  MoonStar,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SiteMark } from '@/components/bookmark-card'
import { absoluteDate, dormantLabel, toneClass, toneForTopic } from '@/lib/format'
import type { UiBookmark } from '@/lib/ui-types'
import { cn } from '@/lib/utils'

export function RediscoverStrip({ items }: { items: UiBookmark[] }) {
  const scroller = useRef<HTMLDivElement>(null)
  const [dismissed, setDismissed] = useState<string[]>([])

  const visible = items.filter((item) => !dismissed.includes(item.id))

  function scrollBy(direction: -1 | 1) {
    scroller.current?.scrollBy({ left: direction * 320, behavior: 'smooth' })
  }

  return (
    <section
      aria-labelledby="rediscover-heading"
      className="flex flex-col gap-4 rounded-xl bg-dormant-surface/60 p-5 ring-1 ring-dormant/20"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <MoonStar className="size-4 text-dormant-foreground" />
            <h2 id="rediscover-heading" className="text-sm font-medium tracking-tight">
              重新发现
            </h2>
            <Badge
              variant="outline"
              className="border-dormant/40 bg-background/60 font-mono text-[10px] font-normal text-dormant-foreground"
            >
              {visible.length} 条沉睡
            </Badge>
          </div>
          <p className="max-w-lg text-[13px] leading-relaxed text-muted-foreground text-pretty">
            这些收藏已经很久没有回到你的视野里。它们不会消失，只是在等一个被重新读起的时刻。
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="向左滚动"
            className="bg-background/60"
            onClick={() => scrollBy(-1)}
          >
            <ArrowLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="向右滚动"
            className="bg-background/60"
            onClick={() => scrollBy(1)}
          >
            <ArrowRight />
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-dormant/30 py-10 text-center">
          <Compass className="size-5 text-dormant-foreground" />
          {items.length === 0 ? (
            <>
              <p className="text-sm font-medium">还没有需要重新发现的收藏</p>
              <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground">
                收藏一段时间后，这里会出现值得重读的内容。
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium">全部处理完了</p>
              <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground">
                沉睡超过 30 天的收藏都看过了。
              </p>
            </>
          )}
        </div>
      ) : (
        <div
          ref={scroller}
          className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1"
        >
          {visible.map((bookmark) => {
            const tone = bookmark.topic ? toneForTopic(bookmark.topic) : null
            return (
              <article
                key={bookmark.id}
                className="group flex w-[19rem] shrink-0 snap-start flex-col gap-3 rounded-lg bg-card p-4 ring-1 ring-foreground/8 transition-all hover:ring-dormant/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-wide text-dormant-foreground uppercase">
                    <MoonStar className="size-3" />
                    {dormantLabel(bookmark.lastViewedAt ?? bookmark.savedAt)}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {absoluteDate(bookmark.savedAt)}
                  </span>
                </div>

                <Link
                  href={`/bookmarks/${bookmark.id}`}
                  className="flex items-start gap-2.5"
                >
                  <SiteMark bookmark={bookmark} />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className="line-clamp-2 text-sm leading-snug font-medium text-pretty decoration-border underline-offset-4 group-hover:underline">
                      {bookmark.title}
                    </h3>
                    <span className="truncate font-mono text-[10px] text-muted-foreground">
                      {bookmark.site}
                    </span>
                  </div>
                </Link>

                <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                  {bookmark.summary}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-foreground/70">
                    {tone ? (
                      <>
                        <span
                          className={cn('size-1.5 shrink-0 rounded-full', toneClass[tone])}
                        />
                        <span className="truncate">{bookmark.topic}</span>
                      </>
                    ) : null}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label="不再提醒这条收藏"
                      onClick={() => setDismissed((prev) => [...prev, bookmark.id])}
                    >
                      <Trash2 />
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      nativeButton={false}
                      render={<Link href={`/bookmarks/${bookmark.id}`} />}
                    >
                      <BookOpen data-icon="inline-start" />
                      重读
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
