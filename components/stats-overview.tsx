import { BookOpen, Layers, MoonStar, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { StatsData } from '@/lib/data'

export function StatsOverview({ stats }: { stats: StatsData }) {
  const items = [
    {
      label: 'Total Bookmarks',
      value: stats.total,
      icon: Layers,
      hint: '累计收藏',
    },
    {
      label: '本周新增',
      value: stats.thisWeek,
      icon: Plus,
      hint: '近 7 天',
      trend: true,
    },
    {
      label: '待阅读',
      value: stats.unread,
      icon: BookOpen,
      hint: `已读完 ${stats.archived} 篇`,
    },
    {
      label: '沉睡收藏',
      value: stats.dormant,
      icon: MoonStar,
      hint: '超过 30 天未查看',
      dormant: true,
    },
  ]

  const max = Math.max(...stats.weeklyTrend, 1)

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-border ring-1 ring-foreground/8 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col gap-3 bg-card p-4 transition-colors hover:bg-accent/30"
        >
          <div className="flex items-center gap-2">
            <item.icon
              className={cn(
                'size-3.5',
                item.dormant ? 'text-dormant' : 'text-muted-foreground',
              )}
            />
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              {item.label}
            </span>
          </div>

          <div className="flex items-end gap-2">
            <span className="text-3xl leading-none font-medium tracking-tight tabular-nums">
              {item.value}
            </span>
          </div>

          {item.trend ? (
            <div className="flex h-6 items-end gap-1">
              {stats.weeklyTrend.map((point, index) => (
                <span
                  key={index}
                  className="flex-1 rounded-t-[2px] bg-primary/25 last:bg-primary"
                  style={{ height: `${(point / max) * 100}%` }}
                />
              ))}
            </div>
          ) : (
            <p className="text-[11px] leading-snug text-muted-foreground">{item.hint}</p>
          )}
        </div>
      ))}
    </div>
  )
}
