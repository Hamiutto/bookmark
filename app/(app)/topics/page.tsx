import Link from 'next/link'
import { Hash, Layers } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { getStats, getTags } from '@/lib/data'
import { toneClass } from '@/lib/format'
import { cn } from '@/lib/utils'

export default async function TopicsPage() {
  const user = await requireUser()
  const [stats, tags] = await Promise.all([getStats(user.id), getTags(user.id)])
  const topics = stats.topics
  const total = topics.reduce((sum, t) => sum + t.count, 0)

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">主题与标签</h1>
        <p className="text-sm text-muted-foreground">
          {topics.length} 个 Topic · {tags.length} 个标签 · 共 {stats.total} 条收藏
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-medium tracking-tight">Topic</h2>
        </div>

        {topics.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            还没有 Topic。收藏几篇文章后，AI 会自动归纳。
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => (
              <Link
                key={topic.name}
                href={`/bookmarks?topic=${encodeURIComponent(topic.name)}`}
                className="group flex items-center gap-3 rounded-xl border border-border/70 bg-card p-4 transition-all hover:border-foreground/16 hover:shadow-sm"
              >
                <span className={cn('size-2.5 shrink-0 rounded-full', toneClass[topic.tone])} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium decoration-border underline-offset-4 group-hover:underline">
                    {topic.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {topic.count} 条 · {total ? Math.round((topic.count / total) * 100) : 0}%
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Hash className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-medium tracking-tight">标签</h2>
        </div>

        {tags.length === 0 ? (
          <p className="text-sm text-muted-foreground">还没有标签。</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/bookmarks?q=${encodeURIComponent(tag.name)}`}
                className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs transition-colors hover:border-foreground/20 hover:bg-muted"
              >
                {tag.name}
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                  {tag.count}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
