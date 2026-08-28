'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Bookmark, BookOpen, Compass, Hash, LayoutGrid, LogOut, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { User } from '@supabase/supabase-js'

const mobileNav = [
  { href: '/', label: '阅览', icon: LayoutGrid },
  { href: '/bookmarks', label: '收藏', icon: Bookmark },
  { href: '/bookmarks?status=dormant', label: '重新发现', icon: Compass },
  { href: '/topics', label: '主题', icon: Hash },
]

function initials(email?: string) {
  const name = email?.split('@')[0] ?? ''
  return (name.slice(0, 2) || '?').toUpperCase()
}

export function AppTopbar({ user }: { user: User }) {
  const pathname = usePathname()
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-30 flex flex-col border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex h-14 items-center gap-3 px-4 lg:px-8">
        <Link
          href="/bookmarks"
          className="flex h-8 flex-1 items-center gap-2 rounded-lg border border-input bg-card px-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-ring/40 hover:text-foreground md:max-w-sm"
        >
          <Search className="size-3.5 shrink-0" />
          <span className="flex-1 truncate">搜索标题、摘要与标签…</span>
          <Kbd className="hidden md:inline-flex">⌘K</Kbd>
        </Link>

        <div className="flex-1" />

        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/new" />}
        >
          手动添加
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger
            nativeButton={false}
            render={
              <Avatar className="size-7">
                <AvatarFallback className="bg-primary/10 font-mono text-[10px] text-primary">
                  {initials(user.email)}
                </AvatarFallback>
              </Avatar>
            }
          />
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/knowledge')}>
              <BookOpen />
              我的知识
            </DropdownMenuItem>
            <DropdownMenuItem onClick={signOut}>
              <LogOut />
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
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
