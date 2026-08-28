import type { User } from '@supabase/supabase-js'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { absoluteDate } from '@/lib/format'
import type { KnowledgeData } from '@/lib/data'

function initials(email?: string) {
  const name = email?.split('@')[0] ?? ''
  return (name.slice(0, 2) || '?').toUpperCase()
}

export function KnowledgeOverview({ user, data }: { user: User; data: KnowledgeData }) {
  const stats = [
    { label: '收藏总数', value: data.total },
    { label: '主题数量', value: data.topicCount },
    { label: '标签数量', value: data.tagCount },
  ]

  return (
    <section className="flex flex-col gap-5 rounded-xl bg-card p-5 ring-1 ring-foreground/8">
      <div className="flex items-center gap-3">
        <Avatar className="size-10">
          <AvatarFallback className="bg-primary/10 font-mono text-xs text-primary">
            {initials(user.email)}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="text-xl font-semibold tracking-tight">我的知识</h1>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="ml-auto hidden shrink-0 text-right sm:block">
          <p className="text-[11px] text-muted-foreground">加入于</p>
          <p className="text-sm font-medium">{absoluteDate(user.created_at)}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg bg-border">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-1 bg-background p-3">
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              {s.label}
            </span>
            <span className="text-2xl font-medium tracking-tight tabular-nums">{s.value}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
