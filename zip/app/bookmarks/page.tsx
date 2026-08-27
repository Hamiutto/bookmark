import type { Metadata } from 'next'
import { AppShell } from '@/components/app-shell'
import { BookmarkListView } from '@/components/bookmark-list-view'
import { bookmarks } from '@/lib/mock-data'

export const metadata: Metadata = {
  title: 'All Bookmarks',
  description: '浏览、筛选并重新整理你收藏的全部网页内容。',
}

export default async function BookmarksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status } = await searchParams

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              Library / Collection
            </p>
            <h1 className="text-2xl leading-tight font-medium tracking-tight sm:text-3xl">
              All Bookmarks
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
              247 条收藏，跨 5 个 Topic。让每个链接都成为可重新发现的知识。
            </p>
          </div>
          <p className="hidden max-w-[14rem] text-right font-mono text-[10px] leading-relaxed text-muted-foreground sm:block">
            最近同步于今天 09:42
            <br />
            AI 索引已保持最新
          </p>
        </header>

        <BookmarkListView items={bookmarks} initialStatus={status ?? 'all'} />
      </div>
    </AppShell>
  )
}
