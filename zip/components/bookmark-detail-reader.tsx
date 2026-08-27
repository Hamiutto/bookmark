'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Clock3, ExternalLink, Eye, Pencil, Sparkles, Star, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SiteMark } from '@/components/bookmark-card'
import { bookmarks, connections, getTopic } from '@/lib/mock-data'
import { absoluteDate, relativeTime, toneClass } from '@/lib/format'
import type { Bookmark } from '@/lib/types'

type Props = { bookmark: Bookmark }

function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="flex flex-col gap-6 text-[16px] leading-8 text-foreground/85">
      {content.split('\n').filter(Boolean).map((line, index) => {
        if (line === 'hr-placeholder') return <Separator key={index} className="my-2" />
        if (line.startsWith('## ')) return <h2 key={index} className="pt-5 text-2xl font-semibold tracking-tight text-foreground text-balance">{line.slice(3)}</h2>
        if (line.startsWith('### ')) return <h3 key={index} className="pt-2 text-lg font-semibold tracking-tight text-foreground">{line.slice(4)}</h3>
        if (line.startsWith('> ')) return <blockquote key={index} className="border-l-2 border-primary/50 pl-5 font-serif text-lg italic text-muted-foreground">{line.slice(2)}</blockquote>
        if (line.startsWith('- ')) return <p key={index} className="pl-5 text-muted-foreground before:mr-3 before:text-primary before:content-['•']">{line.slice(2)}</p>
        if (line.startsWith('```')) return null
        return <p key={index}>{line}</p>
      })}
    </div>
  )
}

export function BookmarkDetailReader({ bookmark }: Props) {
  const [mode, setMode] = useState<'preview' | 'source'>('preview')
  const [starred, setStarred] = useState(bookmark.starred)
  const [note, setNote] = useState('这篇文章关于 AI Agent 商业化与可靠性边界的部分值得后续参考。')
  const topic = getTopic(bookmark.topicId)
  const related = useMemo(() => bookmarks.filter((item) => item.id !== bookmark.id && (item.topicId === bookmark.topicId || item.tags.some((tag) => bookmark.tags.includes(tag)))).slice(0, 3), [bookmark])
  const relatedConnection = connections.find((connection) => connection.bookmarkIds.includes(bookmark.id))

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/bookmarks" />}><ArrowLeft data-icon="inline-start" />返回收藏</Button>
        <div className="flex items-center gap-2"><Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/bookmarks/${bookmark.slug}/edit`} />}><Pencil data-icon="inline-start" />编辑</Button><Button variant="outline" size="icon-sm" aria-label={starred ? '取消星标' : '加入星标'} onClick={() => setStarred(!starred)}><Star className={starred ? 'fill-dormant text-dormant' : ''} /></Button><Button variant="ghost" size="icon-sm" aria-label="删除收藏"><Trash2 /></Button></div>
      </div>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,42rem)_18rem] lg:justify-center lg:gap-16">
        <main className="min-w-0">
          <header className="flex flex-col gap-5">
            <div className="flex items-center gap-3"><SiteMark bookmark={bookmark} className="size-9 text-xs" /><div className="flex flex-col gap-0.5"><span className="font-mono text-xs text-foreground/75">{bookmark.site}</span><span className="font-mono text-[10px] text-muted-foreground">收藏于 {absoluteDate(bookmark.savedAt)} · {bookmark.readingMinutes} 分钟阅读</span></div></div>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-[-0.035em] text-balance sm:text-5xl">{bookmark.title}</h1>
            <p className="text-base leading-7 text-muted-foreground">{bookmark.summary}</p>
            <div className="flex flex-wrap gap-1.5">{topic ? <Badge variant="secondary"><span className={`mr-1.5 size-1.5 rounded-full ${toneClass[topic.tone]}`} />{topic.name}</Badge> : null}{bookmark.tags.map((tag) => <Badge key={tag} variant="outline" className="font-mono text-[10px] font-normal">{tag}</Badge>)}</div>
          </header>

          <section className="mt-8 rounded-xl border border-primary/15 bg-primary/[0.035] p-5 sm:p-6" aria-labelledby="ai-summary-title"><div className="flex items-center gap-2 text-xs font-medium"><Sparkles className="size-4 text-primary" /><h2 id="ai-summary-title">AI Summary</h2><Badge variant="outline" className="ml-auto font-mono text-[9px] font-normal">已生成</Badge></div><p className="mt-4 text-sm leading-7 text-foreground/80">{bookmark.summary}</p><div className="mt-4 flex flex-col gap-2 border-t border-primary/10 pt-4">{bookmark.highlights.map((highlight) => <div key={highlight} className="flex gap-2 text-xs leading-5 text-muted-foreground"><Check className="mt-0.5 size-3.5 shrink-0 text-primary" />{highlight}</div>)}</div></section>

          <section className="mt-8 border-y border-border/70 py-5" aria-labelledby="why-saved-title"><div className="flex items-center justify-between gap-4"><h2 id="why-saved-title" className="text-sm font-medium">Why I saved this</h2><span className="font-mono text-[10px] text-muted-foreground">个人上下文</span></div><textarea value={note} onChange={(event) => setNote(event.target.value)} aria-label="收藏原因" placeholder="Why did you save this? Add a note…" className="mt-3 min-h-20 w-full resize-none bg-transparent text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground/60" /><div className="flex justify-end"><Button variant="ghost" size="xs" disabled={!note.trim()}><Check data-icon="inline-start" />已保存</Button></div></section>

          <div className="mt-8 flex items-center justify-between border-b border-border/70 pb-3"><div className="flex items-center gap-1 rounded-lg bg-muted/60 p-1"><Button variant={mode === 'preview' ? 'secondary' : 'ghost'} size="xs" onClick={() => setMode('preview')}>Preview</Button><Button variant={mode === 'source' ? 'secondary' : 'ghost'} size="xs" onClick={() => setMode('source')}>Source</Button></div><span className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground"><Clock3 className="size-3" />上次查看 {relativeTime(bookmark.lastViewedAt)}</span></div>
          <article className="py-5">{mode === 'preview' ? <MarkdownContent content={bookmark.content} /> : <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl bg-muted/50 p-5 font-mono text-xs leading-6 text-muted-foreground">{bookmark.content}</pre>}</article>
        </main>

        <aside className="flex h-fit flex-col gap-5 lg:sticky lg:top-24">
          <Card className="border-border/70 shadow-none"><CardHeader className="gap-1 pb-3"><CardTitle className="text-sm">阅读状态</CardTitle><p className="font-mono text-[10px] text-muted-foreground">{bookmark.progress}% 已完成</p></CardHeader><CardContent className="flex flex-col gap-4"><div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${bookmark.progress}%` }} /></div><div className="flex items-center gap-2 text-xs text-muted-foreground"><Eye className="size-3.5" />{bookmark.lastViewedAt ? `上次查看 ${relativeTime(bookmark.lastViewedAt)}` : '还没有查看过'}</div><Button variant="outline" size="sm" nativeButton={false} render={<a href={bookmark.url} target="_blank" rel="noreferrer" />}><ExternalLink data-icon="inline-start" />打开原网页</Button></CardContent></Card>
          <Card className="border-border/70 bg-muted/20 shadow-none"><CardHeader className="gap-1 pb-3"><CardTitle className="flex items-center gap-2 text-sm"><span className="size-1.5 rounded-full bg-primary" />它与什么有关</CardTitle><p className="text-xs leading-5 text-muted-foreground">{relatedConnection?.theme ?? '同一 Topic 下的相关收藏'}</p></CardHeader><CardContent className="flex flex-col gap-3">{related.map((item) => <Link key={item.id} href={`/bookmarks/${item.slug}`} className="group flex gap-2.5 rounded-lg p-1 transition-colors hover:bg-background"><SiteMark bookmark={item} className="size-6 shrink-0 text-[9px]" /><span className="line-clamp-2 text-xs leading-5 text-foreground/75 group-hover:text-foreground">{item.title}</span></Link>)}</CardContent></Card>
        </aside>
      </div>
    </div>
  )
}
