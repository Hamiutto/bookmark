import { Empty, EmptyDescription, EmptyTitle } from '@/components/ui/empty'
import { toneClass } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { UiTopic } from '@/lib/ui-types'

export function KnowledgeTopics({ topics }: { topics: UiTopic[] }) {
  const total = topics.reduce((sum, t) => sum + t.count, 0)

  return (
    <section className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/8">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium tracking-tight">知识主题</h2>
        <p className="text-[13px] text-muted-foreground">
          你长期收藏的内容，正在形成这些主题。
        </p>
      </div>

      {topics.length === 0 ? (
        <Empty className="border border-border py-8">
          <EmptyTitle>主题还在积累中</EmptyTitle>
          <EmptyDescription>收藏几篇内容后，这里会浮现你的主题结构。</EmptyDescription>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {topics.map((topic, i) => (
            <li key={topic.name} className="flex items-center gap-3">
              <span className="w-5 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className={cn('size-2 shrink-0 rounded-full', toneClass[topic.tone])} />
              <span className="min-w-0 flex-1 truncate text-sm">{topic.name}</span>
              <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-muted sm:w-40">
                <span
                  className={cn('block h-full rounded-full', toneClass[topic.tone])}
                  style={{ width: `${(topic.count / total) * 100}%` }}
                />
              </div>
              <span className="w-10 shrink-0 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                {topic.count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
