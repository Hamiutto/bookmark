import Link from 'next/link'
import { ArrowRight, Inbox } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { getBookmarks, getStats } from '@/lib/data'
import { isDormant } from '@/lib/format'
import { BookmarkCard } from '@/components/bookmark-card'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { QuickSave } from '@/components/quick-save'
import { RediscoverStrip } from '@/components/rediscover-strip'
import { StatsOverview } from '@/components/stats-overview'
import { TopicDistribution } from '@/components/topic-distribution'

export default async function DashboardPage() {
  const user = await requireUser()
  const [bookmarks, stats] = await Promise.all([
    getBookmarks(user.id),
    getStats(user.id),
  ])

  const dormant = bookmarks.filter((b) => isDormant(b.lastViewedAt, b.savedAt)).slice(0, 6)
  const recent = bookmarks.slice(0, 6)

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">欢迎回来</h1>
          <p className="text-sm text-muted-foreground">
            把散落的网页，变成可以随时回来的知识库。
          </p>
        </div>
        <QuickSave />
      </section>

      <StatsOverview stats={stats} />

      <RediscoverStrip items={dormant} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium tracking-tight">最近收藏</h2>
            <Link
              href="/bookmarks"
              className="flex items-center gap-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
            >
              全部
              <ArrowRight className="size-3" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <Empty className="rounded-xl border bg-card py-12">
              <EmptyMedia variant="icon">
                <Inbox />
              </EmptyMedia>
              <EmptyTitle>还没有收藏</EmptyTitle>
              <EmptyDescription>
                在上方粘贴第一个网址，或用
                <Link href="/new" className="underline underline-offset-4">
                  手动添加
                </Link>
                。
              </EmptyDescription>
            </Empty>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {recent.map((bookmark) => (
                <BookmarkCard key={bookmark.id} bookmark={bookmark} />
              ))}
            </div>
          )}
        </section>

        <TopicDistribution topics={stats.topics} />
      </div>

      {bookmarks.length > 0 ? (
        <div className="flex justify-center">
          <Button variant="outline" nativeButton={false} render={<Link href="/bookmarks" />}>
            查看全部收藏
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
