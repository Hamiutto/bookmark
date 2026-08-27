import type { SupabaseClient } from "@supabase/supabase-js";
import type { BookmarkWithTags, Tag } from "@/lib/types";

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
