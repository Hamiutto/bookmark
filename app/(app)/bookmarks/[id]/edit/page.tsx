import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getBookmark, getStats } from '@/lib/data'
import { BookmarkEditForm } from '@/components/bookmark-edit-form'

export default async function BookmarkEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const user = await requireUser()
  const { id } = await params
  const [data, stats] = await Promise.all([getBookmark(user.id, id), getStats(user.id)])
  if (!data) notFound()

  return <BookmarkEditForm bookmark={data.bookmark} topics={stats.topics} />
}
