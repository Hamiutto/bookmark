'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Bookmark,
  Compass,
  Hash,
  Inbox,
  LayoutGrid,
  Library,
  Star,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { toneClass } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { StatsData, TagData } from '@/lib/data'
import type { UiTopic } from '@/lib/ui-types'

function primaryNav(stats: StatsData) {
  return [
    { href: '/', label: 'Dashboard', icon: LayoutGrid },
    { href: '/bookmarks', label: 'All Bookmarks', icon: Bookmark, meta: String(stats.total) },
    { href: '/bookmarks?status=unread', label: '待阅读', icon: Inbox, meta: String(stats.unread) },
    { href: '/bookmarks?status=dormant', label: 'Rediscover', icon: Compass, meta: String(stats.dormant) },
    { href: '/topics', label: 'Tags / Topics', icon: Hash },
  ]
}

export function AppSidebar({
  stats,
  topics,
  tags,
}: {
  stats: StatsData
  topics: UiTopic[]
  tags: TagData[]
}) {
  const pathname = usePathname()

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-14 items-center gap-2.5 px-4">
        <span className="flex size-7 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
          <Library className="size-4" />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm leading-tight font-medium tracking-tight">
            Athenaeum
          </span>
          <span className="truncate font-mono text-[10px] leading-tight tracking-wide text-muted-foreground uppercase">
            知识库 · {stats.total} 条
          </span>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 pt-2 pb-6">
        <ul className="flex flex-col gap-0.5">
          {primaryNav(stats).map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href.split('?')[0]) && !item.href.includes('?')
            return (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className={cn(
                    'group flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                      : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                  )}
                >
                  <item.icon className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.meta ? (
                    <span className="font-mono text-[10px] text-muted-foreground/70 tabular-nums">
                      {item.meta}
                    </span>
                  ) : null}
                </Link>
              </li>
            )
          })}
        </ul>

        {topics.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <p className="px-2.5 font-mono text-[10px] tracking-widest text-muted-foreground/70 uppercase">
              Topics
            </p>
            <ul className="flex flex-col gap-0.5">
              {topics.map((topic) => (
                <li key={topic.name}>
                  <Link
                    href={`/bookmarks?topic=${encodeURIComponent(topic.name)}`}
                    className={cn(
                      'flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )}
                  >
                    <span
                      className={cn('size-1.5 shrink-0 rounded-full', toneClass[topic.tone])}
                    />
                    <span className="flex-1 truncate">{topic.name}</span>
                    <span className="font-mono text-[10px] text-muted-foreground/70 tabular-nums">
                      {topic.count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {tags.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="px-2.5 font-mono text-[10px] tracking-widest text-muted-foreground/70 uppercase">
              常用标签
            </p>
            <div className="flex flex-wrap gap-1 px-2.5">
              {tags.slice(0, 8).map((tag) => (
                <Badge
                  key={tag.name}
                  variant="outline"
                  className="border-sidebar-border font-mono text-[10px] font-normal text-muted-foreground"
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
      </nav>

      <div className="flex flex-col gap-3 px-3 pb-3">
        <Separator className="bg-sidebar-border" />
        <Link
          href="/bookmarks?status=starred"
          className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <Star className="size-4 shrink-0" />
          <span className="flex-1 truncate">星标</span>
        </Link>
      </div>
    </aside>
  )
}
