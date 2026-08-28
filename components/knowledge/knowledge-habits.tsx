import { Clock, Globe } from 'lucide-react'
import { Empty, EmptyDescription, EmptyTitle } from '@/components/ui/empty'

export function KnowledgeHabits({
  sites,
  hours,
}: {
  sites: { site: string; count: number }[]
  hours: { label: string; count: number }[]
}) {
  const empty = sites.length === 0 && hours.length === 0

  return (
    <section className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/8">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium tracking-tight">收藏习惯</h2>
        <p className="text-[13px] text-muted-foreground">你的收藏，来自这些地方和时间。</p>
      </div>

      {empty ? (
        <Empty className="border border-border py-8">
          <EmptyTitle>习惯还在形成中</EmptyTitle>
          <EmptyDescription>收藏多了，这里会慢慢浮现你的节奏。</EmptyDescription>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {sites.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                <Globe className="size-3.5" />
                常收藏的网站
              </p>
              <ul className="flex flex-col gap-1.5">
                {sites.map((s) => (
                  <li key={s.site} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate">{s.site}</span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {s.count} 条
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {hours.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                <Clock className="size-3.5" />
                常收藏的时段
              </p>
              <ul className="flex flex-col gap-1.5">
                {hours.map((h) => (
                  <li key={h.label} className="flex items-center justify-between gap-3 text-sm">
                    <span>{h.label}</span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {h.count} 条
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
