import { requireUser } from '@/lib/auth'
import { getBookmarks, getStats } from '@/lib/data'
import { isDormant } from '@/lib/format'
import { BookmarkListView } from '@/components/bookmark-list-view'

export default async function BookmarksPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    status?: string
    topic?: string
    untagged?: string
    noreason?: string
  }>
}) {
  const user = await requireUser()
  const params = await searchParams
  const q = (params.q ?? '').trim()
  const status = params.status ?? ''
  const topic = params.topic ?? ''
  const untagged = params.untagged === '1'
  const noreason = params.noreason === '1'

  const [all, stats] = await Promise.all([getBookmarks(user.id), getStats(user.id)])

  let list = all
  if (q) {
    const needle = q.toLowerCase()
    list = list.filter(
      (b) =>
        b.title.toLowerCase().includes(needle) ||
        b.summary.toLowerCase().includes(needle) ||
        b.site.toLowerCase().includes(needle) ||
        b.tags.some((t) => t.toLowerCase().includes(needle)),
    )
  }
  if (topic) list = list.filter((b) => b.topic === topic)
  if (untagged) list = list.filter((b) => b.tags.length === 0)
  if (noreason) list = list.filter((b) => !b.note)
  if (status === 'unread') list = list.filter((b) => b.readStatus === 'unread')
  else if (status === 'reading') list = list.filter((b) => b.readStatus === 'reading')
  else if (status === 'archived') list = list.filter((b) => b.readStatus === 'archived')
  else if (status === 'starred') list = list.filter((b) => b.starred)
  else if (status === 'dormant')
    list = list.filter((b) => isDormant(b.lastViewedAt, b.savedAt))

  return (
    <BookmarkListView
      bookmarks={list}
      topics={stats.topics}
      query={q}
      status={status}
      topic={topic}
      untagged={untagged}
      noreason={noreason}
      hasAny={all.length > 0}
    />
  )
}
