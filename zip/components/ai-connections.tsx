'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, RefreshCw, Sparkles, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SiteMark } from '@/components/bookmark-card'
import { bookmarks, connections } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export function AiConnections() {
  const [expanded, setExpanded] = useState<string | null>(connections[0].id)
  const [analyzing, setAnalyzing] = useState(false)
  const [confirmed, setConfirmed] = useState<string[]>([])
  const [dismissed, setDismissed] = useState<string[]>([])

  function reanalyze() {
    setAnalyzing(true)
    window.setTimeout(() => setAnalyzing(false), 1600)
  }

  const visible = connections.filter((item) => !dismissed.includes(item.id))

  return (
    <section
      id="connections"
      aria-labelledby="connections-heading"
      className="flex flex-col gap-4 scroll-mt-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h2
              id="connections-heading"
              className="text-sm font-medium tracking-tight"
            >
              AI Discovered Connections
            </h2>
          </div>
          <p className="max-w-xl text-[13px] leading-relaxed text-muted-foreground text-pretty">
            AI 在你的收藏之间找到了几条尚未被命名的线索。确认后它们会成为新的 Topic。
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={reanalyze} disabled={analyzing}>
          <RefreshCw
            data-icon="inline-start"
            className={cn(analyzing && 'animate-spin')}
          />
          重新分析
        </Button>
      </div>

      {analyzing ? (
        <div className="flex flex-col gap-3">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="flex flex-col gap-3 rounded-xl bg-card p-5 ring-1 ring-foreground/8"
            >
              <div className="flex items-center gap-2">
                <Skeleton className="size-4 rounded-full" />
                <Skeleton className="h-4 w-48" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
              <div className="flex gap-2 pt-1">
                <Skeleton className="h-8 w-40 rounded-lg" />
                <Skeleton className="h-8 w-40 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((connection) => {
            const related = connection.bookmarkIds
              .map((id) => bookmarks.find((item) => item.id === id))
              .filter((item): item is (typeof bookmarks)[number] => Boolean(item))
            const isOpen = expanded === connection.id
            const isConfirmed = confirmed.includes(connection.id)

            return (
              <li
                key={connection.id}
                className={cn(
                  'flex flex-col rounded-xl bg-card ring-1 transition-all',
                  isConfirmed
                    ? 'ring-primary/40'
                    : 'ring-foreground/8 hover:ring-foreground/16',
                )}
              >
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : connection.id)}
                  aria-expanded={isOpen}
                  className="flex items-start gap-3 p-5 text-left"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10">
                    <Sparkles className="size-3 text-primary" />
                  </span>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-medium tracking-tight">
                        {connection.theme}
                      </h3>
                      <Badge
                        variant="secondary"
                        className="font-mono text-[10px] font-normal"
                      >
                        {related.length} 条收藏
                      </Badge>
                      {isConfirmed ? (
                        <Badge className="text-[10px] font-normal">
                          <Check data-icon="inline-start" />
                          已成为 Topic
                        </Badge>
                      ) : null}
                    </div>

                    <p
                      className={cn(
                        'text-[13px] leading-relaxed text-muted-foreground text-pretty',
                        !isOpen && 'line-clamp-2',
                      )}
                    >
                      {connection.rationale}
                    </p>

                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                        关联强度
                      </span>
                      <span className="flex h-1 w-24 overflow-hidden rounded-full bg-muted">
                        <span
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${connection.strength}%` }}
                        />
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        {connection.strength}
                      </span>
                    </div>
                  </div>

                  <ChevronDown
                    className={cn(
                      'mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>

                {isOpen ? (
                  <div className="flex flex-col gap-3 border-t border-border px-5 py-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {related.map((bookmark) => (
                        <Link
                          key={bookmark.id}
                          href={`/bookmarks/${bookmark.slug}`}
                          className="group flex items-start gap-2.5 rounded-lg bg-muted/50 p-3 transition-colors hover:bg-muted"
                        >
                          <SiteMark bookmark={bookmark} className="bg-card" />
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="line-clamp-2 text-[13px] leading-snug font-medium group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
                              {bookmark.title}
                            </span>
                            <span className="truncate font-mono text-[10px] text-muted-foreground">
                              {bookmark.site}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                          共现标签
                        </span>
                        {connection.emergingTags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="font-mono text-[10px] font-normal text-muted-foreground"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setDismissed((prev) => [...prev, connection.id])
                          }
                        >
                          <X data-icon="inline-start" />
                          忽略
                        </Button>
                        <Button
                          size="sm"
                          disabled={isConfirmed}
                          onClick={() =>
                            setConfirmed((prev) => [...prev, connection.id])
                          }
                        >
                          <Check data-icon="inline-start" />
                          {isConfirmed ? '已创建' : '创建 Topic'}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      {!analyzing && visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-12 text-center">
          <Sparkles className="size-5 text-muted-foreground" />
          <p className="text-sm font-medium">暂时没有新的关联</p>
          <p className="max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            继续收藏内容，当同一主题下积累到 3 条以上时，AI 会重新给出线索。
          </p>
        </div>
      ) : null}
    </section>
  )
}
