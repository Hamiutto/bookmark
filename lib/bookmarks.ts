import type { SupabaseClient } from "@supabase/supabase-js";
import type { BookmarkWithTags, RelatedBookmark, Tag } from "@/lib/types";

/** 把 Supabase 嵌套 join 结果拍平成 { ...bookmark, tags: Tag[] } */
export function flattenTags(row: Record<string, unknown>): BookmarkWithTags {
  const { bookmark_tags, ...rest } = row as {
    bookmark_tags?: Array<{ tags: Tag | null }>;
    [k: string]: unknown;
  };
  const tags: Tag[] = (bookmark_tags ?? [])
    .map((bt) => bt.tags)
    .filter((t): t is Tag => Boolean(t));
  return { ...rest, tags } as unknown as BookmarkWithTags;
}

/** 同步收藏的标签：删除旧关联，按名 upsert 标签并重建关联 */
export async function syncTags(
  supabase: SupabaseClient,
  userId: string,
  bookmarkId: string,
  tagNames: string[]
): Promise<void> {
  const names = [...new Set(tagNames.map((t) => t.trim()).filter(Boolean))];

  await supabase.from("bookmark_tags").delete().eq("bookmark_id", bookmarkId);

  if (names.length === 0) return;

  const tagIds: string[] = [];
  for (const name of names) {
    const { data: tag } = await supabase
      .from("tags")
      .upsert({ user_id: userId, name }, { onConflict: "user_id,name" })
      .select("id")
      .single();
    if (tag?.id) tagIds.push(tag.id);
  }

  if (tagIds.length > 0) {
    await supabase
      .from("bookmark_tags")
      .insert(
        tagIds.map((tagId) => ({ bookmark_id: bookmarkId, tag_id: tagId }))
      );
  }
}

const RELATED_SELECT = "id, title, url, site_name, topic, ai_summary, created_at";

/** 相关收藏：按 同主题 / 共享标签 / 同域名 聚合，附关联原因 */
export async function getRelated(
  supabase: SupabaseClient,
  userId: string,
  bookmark: BookmarkWithTags
): Promise<RelatedBookmark[]> {
  const map = new Map<string, RelatedBookmark>();
  const topic = bookmark.topic;
  const tagIds = bookmark.tags.map((t) => t.id).filter(Boolean);
  let domain = "";
  try {
    domain = new URL(bookmark.url).hostname;
  } catch {
    /* ignore */
  }

  if (topic) {
    const { data } = await supabase
      .from("bookmarks")
      .select(RELATED_SELECT)
      .eq("user_id", userId)
      .eq("topic", topic)
      .neq("id", bookmark.id)
      .limit(10);
    for (const r of data ?? []) {
      map.set(r.id, { ...r, reason: `同主题「${topic}」` } as RelatedBookmark);
    }
  }

  if (tagIds.length) {
    const { data: bt } = await supabase
      .from("bookmark_tags")
      .select("bookmark_id")
      .in("tag_id", tagIds)
      .neq("bookmark_id", bookmark.id);
    const ids = [...new Set((bt ?? []).map((r) => r.bookmark_id))];
    if (ids.length) {
      const { data } = await supabase
        .from("bookmarks")
        .select(RELATED_SELECT)
        .in("id", ids)
        .limit(10);
      for (const r of data ?? []) {
        if (!map.has(r.id)) {
          map.set(r.id, { ...r, reason: "共享标签" } as RelatedBookmark);
        }
      }
    }
  }

  if (domain) {
    const { data } = await supabase
      .from("bookmarks")
      .select(RELATED_SELECT)
      .eq("user_id", userId)
      .ilike("url", `%${domain}%`)
      .neq("id", bookmark.id)
      .limit(10);
    for (const r of data ?? []) {
      if (!map.has(r.id)) {
        map.set(r.id, { ...r, reason: `同站点 ${domain}` } as RelatedBookmark);
      }
    }
  }

  return [...map.values()].slice(0, 10);
}
