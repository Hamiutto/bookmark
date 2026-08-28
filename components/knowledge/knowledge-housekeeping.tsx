import Link from 'next/link'
import { ArrowRight, FileText, Inbox, MoonStar, Tag } from 'lucide-react'

export function KnowledgeHousekeeping({
  untagged,
  noreason,
  unread,
  dormant,
}: {
  untagged: number
  noreason: number
  unread: number
  dormant: number
}) {
  const rows = [
    { label: '没有标签的收藏', count: untagged, href: '/bookmarks?untagged=1', icon: Tag },
    { label: '没有收藏原因的收藏', count: noreason, href: '/bookmarks?noreason=1', icon: FileText },
    { label: '待阅读的收藏', count: unread, href: '/bookmarks?status=unread', icon: Inbox },
    { label: '沉睡的收藏', count: dormant, href: '/bookmarks?status=dormant', icon: MoonStar },
  ]

  return (
    <section className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/8">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium tracking-tight">待整理</h2>
        <p className="text-[13px] text-muted-foreground">一点点整理，让收藏更好被找回。</p>
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border/70">
        {rows.map((row) => (
          <li key={row.href}>
            <Link
              href={row.href}
              className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40"
            >
              <row.icon className="size-4 text-muted-foreground" />
              <span className="flex-1 text-sm">{row.label}</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {row.count}
              </span>
              <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
