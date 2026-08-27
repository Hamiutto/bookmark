import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { AiConnections } from '@/components/ai-connections'
import { AppShell } from '@/components/app-shell'
import { BookmarkCard } from '@/components/bookmark-card'
import { QuickSave } from '@/components/quick-save'
import { RediscoverStrip } from '@/components/rediscover-strip'
import { StatsOverview } from '@/components/stats-overview'
import { TopicDistribution } from '@/components/topic-distribution'
import { bookmarks, recentlySaved, rediscover } from '@/lib/mock-data'
import { relativeTime } from '@/lib/format'

export default function DashboardPage() {
  const reading = bookmarks.filter((bookmark) => bookmark.readStatus === 'reading')

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:gap-12 lg:px-8 lg:py-10">
        <header className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <p className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              2026 年 8 月 28 日 · 星期五
            </p>
            <h1 className="text-2xl leading-tight font-medium tracking-tight text-balance lg:text-[1.75rem]">
              你的知识库又厚了一点
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
              本周新增 12 条收藏，AI 发现了 3 组新的主题关联，还有 58 条内容在等你重新读起。
            </p>
          </div>
          <QuickSave />
        </header>

        <StatsOverview />

        <RediscoverStrip items={rediscover} />

        <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
          <section
            aria-labelledby="recent-heading"
            className="flex min-w-0 flex-col gap-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="recent-heading"
                className="text-sm font-medium tracking-tight"
              >
                Recently Saved
              </h2>
              <Link
                href="/bookmarks"
                className="flex items-center gap-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                查看全部 247 条
                <ChevronRight className="size-3" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {recentlySaved.slice(0, 4).map((bookmark) => (
                <BookmarkCard key={bookmark.id} bookmark={bookmark} />
              ))}
            </div>
          </section>

          <div className="flex flex-col gap-6">
            <TopicDistribution />

            <section
              aria-labelledby="continue-heading"
              className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-5 shadow-none"
            >
              <h2
                id="continue-heading"
                className="text-sm font-medium tracking-tight"
              >
                继续阅读
              </h2>
              <ul className="flex flex-col gap-3.5">
                {reading.map((bookmark) => (
                  <li key={bookmark.id}>
                    <Link
                      href={`/bookmarks/${bookmark.slug}`}
                      className="group flex flex-col gap-2"
                    >
                      <span className="line-clamp-2 text-[13px] leading-snug font-medium text-pretty group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
                        {bookmark.title}
                      </span>
                      <span className="flex h-0.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${bookmark.progress}%` }}
                        />
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {bookmark.progress}% · {relativeTime(bookmark.lastViewedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <AiConnections />
      </div>
    </AppShell>
  )
}
