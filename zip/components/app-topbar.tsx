'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Bookmark, Compass, Hash, LayoutGrid, Search } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const mobileNav = [
  { href: '/', label: 'Dashboard', icon: LayoutGrid },
  { href: '/bookmarks', label: '收藏', icon: Bookmark },
  { href: '/rediscover', label: '重新发现', icon: Compass },
  { href: '/topics', label: 'Topics', icon: Hash },
]

export function AppTopbar() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-30 flex flex-col border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex h-14 items-center gap-3 px-4 lg:px-8">
        <button
          type="button"
          className="flex h-8 flex-1 items-center gap-2 rounded-lg border border-input bg-card px-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-ring/40 hover:text-foreground md:max-w-sm"
        >
          <Search className="size-3.5 shrink-0" />
          <span className="flex-1 truncate">搜索标题、摘要与标签…</span>
          <Kbd className="hidden md:inline-flex">⌘K</Kbd>
        </button>

        <div className="flex-1" />

        <Tooltip>
          <TooltipTrigger
            render={
              <Button variant="ghost" size="icon-sm" aria-label="通知">
                <Bell />
              </Button>
            }
          />
          <TooltipContent>本周有 3 组新的 AI 关联</TooltipContent>
        </Tooltip>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/new" />}
        >
          手动添加
        </Button>
        <Avatar className="size-7">
          <AvatarFallback className="bg-primary/10 font-mono text-[10px] text-primary">
            YZ
          </AvatarFallback>
        </Avatar>
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
        {mobileNav.map((item) => {
          const isActive =
            item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors',
                isActive
                  ? 'bg-accent font-medium text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent/60',
              )}
            >
              <item.icon className="size-3.5" />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
