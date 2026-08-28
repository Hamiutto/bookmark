import Link from 'next/link'
import { Link2 } from 'lucide-react'
import { SiteMark } from '@/components/bookmark-card'
import type { RelatedItem } from '@/lib/ui-types'

export function DashboardRelated({ items }: { items: RelatedItem[] }) {
  return (
    <section
      aria-labelledby="dashboard-related-heading"
      className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/8"
    >
      <div className="flex items-center gap-2">
        <Link2 className="size-4 text-muted-foreground" />
        <h2 id="dashboard-related-heading" className="text-sm font-medium tracking-tight">
          相关收藏
        </h2>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
          <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground">
            继续收藏同类内容后，这里会提示与你最近收藏相关的内容。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item.bookmark.id}
              href={`/bookmarks/${item.bookmark.id}`}
              className="group flex flex-col gap-3 rounded-lg border border-border/70 bg-background p-3.5 transition-colors hover:border-foreground/16"
            >
              <div className="flex items-start gap-2.5">
                <SiteMark bookmark={item.bookmark} />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h3 className="line-clamp-2 text-sm leading-snug font-medium decoration-border underline-offset-4 group-hover:underline">
                    {item.bookmark.title}
                  </h3>
                  <span className="truncate font-mono text-[10px] text-muted-foreground">
                    {item.bookmark.site}
                  </span>
                </div>
              </div>
              <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                {item.bookmark.summary}
              </p>
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Link2 className="size-3" />
                {item.reason}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
