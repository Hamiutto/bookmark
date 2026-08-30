'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Bookmark, BookOpen, Hash, LayoutGrid, LogOut, Search, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Kbd } from '@/components/ui/kbd'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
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
  { href: '/topics', label: '主题', icon: Hash },
]

function initials(email?: string) {
  const name = email?.split('@')[0] ?? ''
  return (name.slice(0, 2) || '?').toUpperCase()
}

export function AppTopbar({ user }: { user: User }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || (!event.metaKey && !event.ctrlKey)) return
      event.preventDefault()
      searchRef.current?.focus()
    }

    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    router.push(`/bookmarks?q=${encodeURIComponent(trimmed)}`)
  }

  function clearSearch() {
    setQuery('')
    searchRef.current?.focus()
  }

  return (
    <header className="sticky top-0 z-30 flex flex-col border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex h-14 items-center gap-3 px-4 lg:px-8">
        <form onSubmit={submitSearch} className="flex-1 md:max-w-sm">
          <InputGroup className="h-8 bg-card">
            <InputGroupAddon>
              <Search className="text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索标题、摘要与标签…"
              aria-label="搜索收藏"
              className="text-sm"
            />
            <InputGroupAddon align="inline-end" className="gap-1">
              {query ? (
                <InputGroupButton
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label="清空搜索"
                  onClick={clearSearch}
                >
                  <X className="size-3.5" />
                </InputGroupButton>
              ) : (
                <Kbd className="hidden md:inline-flex">⌘K</Kbd>
              )}
              <InputGroupButton
                type="submit"
                size="icon-xs"
                variant="ghost"
                aria-label="搜索"
                disabled={!query.trim()}
              >
                <Search className="size-3.5" />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>

        <div className="flex-1" />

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
