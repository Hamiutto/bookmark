'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Bookmark,
  Compass,
  Hash,
  Inbox,
  LayoutGrid,
  Library,
  PanelLeftClose,
  PanelLeftOpen,
  Star,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { toneClass } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { StatsData, TagData } from '@/lib/data'
import type { UiTopic } from '@/lib/ui-types'

function primaryNav(stats: StatsData) {
  return [
    { href: '/', label: '阅览', icon: LayoutGrid },
    { href: '/bookmarks', label: '收藏', icon: Bookmark, meta: String(stats.total) },
    { href: '/bookmarks?status=unread', label: '待读', icon: Inbox, meta: String(stats.unread) },
    { href: '/bookmarks?status=dormant', label: '重新发现', icon: Compass, meta: String(stats.dormant) },
    { href: '/topics', label: '主题', icon: Hash },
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
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => {
      setCollapsed(localStorage.getItem('app-sidebar-collapsed') === '1')
    }, 0)
    return () => window.clearTimeout(id)
  }, [])

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current
      localStorage.setItem('app-sidebar-collapsed', next ? '1' : '0')
      return next
    })
  }

  return (
    <>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        <div
          className={cn(
            'relative flex h-14 items-center gap-2.5 px-3',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <span className="flex size-7 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Library className="size-4" />
          </span>
          <div className={cn('min-w-0 flex-1 flex-col', collapsed ? 'hidden' : 'flex')}>
            <span className="truncate text-sm leading-tight font-medium tracking-tight">
              藏阅
            </span>
            <span className="truncate font-mono text-[10px] leading-tight tracking-wide text-muted-foreground uppercase">
              收藏 {stats.total} 条
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
            title={collapsed ? '展开侧边栏' : '收起侧边栏'}
            onClick={toggleCollapsed}
            className={cn(collapsed && 'absolute top-14 left-1/2 -translate-x-1/2')}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>

        <nav
          className={cn(
            'flex flex-1 flex-col overflow-y-auto px-3 pb-6',
            collapsed ? 'gap-3 pt-10' : 'gap-6 pt-2',
          )}
        >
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
                    title={collapsed ? `${item.label}${item.meta ? ` ${item.meta}` : ''}` : undefined}
                    className={cn(
                      'group flex h-8 items-center rounded-md text-sm transition-colors',
                      collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5',
                      isActive
                        ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                        : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    <span className={cn('flex-1 truncate', collapsed && 'sr-only')}>
                      {item.label}
                    </span>
                    {item.meta && !collapsed ? (
                      <span className="font-mono text-[10px] text-muted-foreground/70 tabular-nums">
                        {item.meta}
                      </span>
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>

          {topics.length > 0 && !collapsed ? (
            <div className="flex flex-col gap-1.5">
              <p className="px-2.5 font-mono text-[10px] tracking-widest text-muted-foreground/70 uppercase">
                主题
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

          {tags.length > 0 && !collapsed ? (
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
            title={collapsed ? '星标' : undefined}
            className={cn(
              'flex h-8 items-center rounded-md text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5',
            )}
          >
            <Star className="size-4 shrink-0" />
            <span className={cn('flex-1 truncate', collapsed && 'sr-only')}>星标</span>
          </Link>
        </div>
      </aside>
      <div
        aria-hidden
        className={cn(
          'hidden shrink-0 transition-[width] duration-200 lg:block',
          collapsed ? 'w-16' : 'w-60',
        )}
      />
    </>
  )
}
