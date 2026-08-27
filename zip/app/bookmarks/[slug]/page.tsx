import { AppShell } from '@/components/app-shell'
import { BookmarkDetailReader } from '@/components/bookmark-detail-reader'
import { bookmarks } from '@/lib/mock-data'

export default async function BookmarkDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const bookmark = bookmarks.find((item) => item.slug === slug) ?? bookmarks[0]

  return (
    <AppShell>
      <BookmarkDetailReader bookmark={bookmark} />
    </AppShell>
  )
}
