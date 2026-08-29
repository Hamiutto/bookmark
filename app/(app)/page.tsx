import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { getBookmarks, getDashboardRelated, getStats } from '@/lib/data'
import { isDormant } from '@/lib/format'
import { BookmarkCard } from '@/components/bookmark-card'
import { Button } from '@/components/ui/button'
import { QuickSave } from '@/components/quick-save'
import { RediscoverStrip } from '@/components/rediscover-strip'
import { StatsOverview } from '@/components/stats-overview'
import { TopicDistribution } from '@/components/topic-distribution'
import { DashboardOnboarding } from '@/components/dashboard-onboarding'
import { DashboardRelated } from '@/components/dashboard-related'
import type { StatsData } from '@/lib/data'

const TAGLINES = [
  '把值得回看的，收藏下来',
  '收藏，然后重新读起',
  '存下此刻想读的，留给以后的自己',
  '把散落的网页，收成自己的空间',
  '好内容，值得被好好收着',
]

function taglineFor(userId: string): string {
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0
  }
  return TAGLINES[hash % TAGLINES.length]
}

function dashboardDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'long',
  }).formatToParts(now)

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return `${value('year')} 年 ${value('month')} 月 ${value('day')} 日 · ${value('weekday')}`
}

function dashboardSummary(stats: StatsData): string {
  const weekly =
    stats.thisWeek > 0 ? `本周新增 ${stats.thisWeek} 条收藏` : '本周还没有新增收藏'
  const unread =
    stats.unread > 0 ? `还有 ${stats.unread} 条内容等你读` : '当前没有待读内容'
  const topics =
    stats.topics.length > 0 ? `已归入 ${stats.topics.length} 个主题` : '主题正在积累中'

  return `${weekly}，${unread}。${topics}。`
}

export default async function DashboardPage() {
  const user = await requireUser()
  const [bookmarks, stats, related] = await Promise.all([
    getBookmarks(user.id),
    getStats(user.id),
    getDashboardRelated(user.id),
  ])

  if (bookmarks.length === 0) {
    return <DashboardOnboarding />
  }

  const tagline = taglineFor(user.id)
  const dateLine = dashboardDate()
  const summary = dashboardSummary(stats)
  const dormant = bookmarks.filter((b) => isDormant(b.lastViewedAt, b.savedAt)).slice(0, 6)
  const recent = bookmarks.slice(0, 6)

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="font-mono text-[11px] tracking-wide text-muted-foreground">
            {dateLine}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">你的收藏又厚了一点</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {summary}
            <span className="block sm:inline sm:pl-1">{tagline}</span>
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {recent.map((bookmark) => (
              <BookmarkCard key={bookmark.id} bookmark={bookmark} />
            ))}
          </div>
        </section>

        <TopicDistribution topics={stats.topics} />
      </div>

      <DashboardRelated items={related} />

      <div className="flex justify-center">
        <Button variant="outline" nativeButton={false} render={<Link href="/bookmarks" />}>
          查看全部收藏
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    </div>
  )
}
