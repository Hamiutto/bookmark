'use client'

import Link from 'next/link'
import { ArrowUpRight, Hash, Layers3 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AppShell } from '@/components/app-shell'
import { BookmarkCard } from '@/components/bookmark-card'
import { allTags, bookmarks, topics } from '@/lib/mock-data'
import { toneClass } from '@/lib/format'

export default function TopicsPage() {
  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8">
        <header className="flex flex-col gap-2">
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">组织你的知识地图</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance">Tags / Topics</h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">Topic 是更大的思考脉络，标签则帮你在具体的收藏之间建立细小的连接。</p>
        </header>
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => {
            const topicBookmarks = bookmarks.filter((item) => item.topicId === topic.id).slice(0, 2)
            return (
              <Card key={topic.id} className="group overflow-hidden transition-shadow hover:shadow-md">
                <CardHeader className="gap-3">
                  <div className="flex items-center justify-between">
                    <span className={`size-2 rounded-full ${toneClass[topic.tone]}`} />
                    <Link href={`/bookmarks?topic=${topic.id}`} aria-label={`查看${topic.name}`}><ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link>
                  </div>
                  <CardTitle className="text-base">{topic.name}</CardTitle>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{topic.description}</p>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground"><Layers3 className="size-3" />{topic.count} 条收藏</div>
                  {topicBookmarks.map((bookmark) => <BookmarkCard key={bookmark.id} bookmark={bookmark} />)}
                </CardContent>
              </Card>
            )
          })}
        </section>
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-2"><Hash className="size-4 text-muted-foreground" /><h2 className="font-medium">全部标签</h2><Badge variant="secondary">{allTags.length}</Badge></div>
          <div className="flex flex-wrap gap-2 rounded-xl bg-card p-5 ring-1 ring-foreground/8">{allTags.map((tag) => <Link key={tag.name} href={`/bookmarks?tag=${tag.name}`}><Badge variant="outline" className="gap-2 font-mono text-[11px] font-normal transition-colors hover:bg-accent">{tag.name}<span className="text-muted-foreground">{tag.count}</span></Badge></Link>)}</div>
        </section>
      </div>
    </AppShell>
  )
}
