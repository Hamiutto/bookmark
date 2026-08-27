import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getBookmark } from '@/lib/data'
import { BookmarkDetailReader } from '@/components/bookmark-detail-reader'

export default async function BookmarkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const user = await requireUser()
  const { id } = await params
  const data = await getBookmark(user.id, id)
  if (!data) notFound()

  return <BookmarkDetailReader bookmark={data.bookmark} related={data.related} />
}
