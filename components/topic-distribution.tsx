import Link from 'next/link'
import { ChevronRight, Layers } from 'lucide-react'
import { toneClass } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { UiTopic } from '@/lib/ui-types'

export function TopicDistribution({ topics }: { topics: UiTopic[] }) {
  const total = topics.reduce((sum, topic) => sum + topic.count, 0)

  if (topics.length === 0 || total === 0) {
    return (
      <section
        aria-labelledby="topic-distribution-heading"
        className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/8"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="topic-distribution-heading"
            className="text-sm font-medium tracking-tight"
          >
            主题分布
          </h2>
          <Link
            href="/topics"
            className="flex items-center gap-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
          >
            全部
            <ChevronRight className="size-3" />
          </Link>
        </div>

        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
          <Layers className="size-5 text-muted-foreground" />
          <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground">
            主题还在形成中——收藏多了，这里会浮现你的主题结构。
          </p>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="topic-distribution-heading"
      className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/8"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="topic-distribution-heading"
          className="text-sm font-medium tracking-tight"
        >
          主题分布
        </h2>
        <Link
          href="/topics"
          className="flex items-center gap-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
        >
          全部
          <ChevronRight className="size-3" />
        </Link>
      </div>

      <div
        className="flex h-1.5 gap-px overflow-hidden rounded-full"
        role="img"
        aria-label="各主题收藏占比"
      >
        {topics.map((topic) => (
          <span
            key={topic.name}
            className={cn('h-full', toneClass[topic.tone])}
            style={{ width: `${(topic.count / total) * 100}%` }}
          />
        ))}
      </div>

      <ul className="flex flex-col">
        {topics.map((topic) => (
          <li key={topic.name}>
            <Link
              href={`/bookmarks?topic=${encodeURIComponent(topic.name)}`}
              className="group flex items-center gap-2.5 border-b border-border py-2.5 last:border-0"
            >
              <span
                className={cn('size-1.5 shrink-0 rounded-full', toneClass[topic.tone])}
              />
              <span className="min-w-0 flex-1 truncate text-[13px] group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
                {topic.name}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                {Math.round((topic.count / total) * 100)}%
              </span>
              <span className="w-6 text-right font-mono text-[11px] tabular-nums">
                {topic.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
