import { createClient } from "@/lib/supabase/server";
import { flattenTags, getRelated } from "@/lib/bookmarks";
import { estimateMinutes, initialsFor, toneForTopic } from "@/lib/format";
import type { BookmarkWithTags, RelatedBookmark } from "@/lib/types";
import type { ReadStatus, RelatedItem, UiBookmark, UiTopic } from "@/lib/ui-types";

function hostFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** 后端 BookmarkWithTags → UI Bookmark */
export function toUiBookmark(b: BookmarkWithTags): UiBookmark {
  const site = b.site_name ?? hostFromUrl(b.url);
  return {
    id: b.id,
    title: b.title ?? b.url,
    url: b.url,
    site,
    favicon: initialsFor(site, b.title),
    summary: b.ai_summary ?? b.excerpt ?? b.description ?? "暂无摘要",
    topic: b.topic ?? null,
    tags: b.tags.map((t) => t.name),
    savedAt: b.created_at,
    lastViewedAt: b.last_opened_at,
    readStatus: (b.read_status ?? "unread") as ReadStatus,
    readingMinutes: b.reading_minutes ?? estimateMinutes(b.plain_text ?? b.content_md),
    progress: b.progress ?? 0,
    starred: b.starred ?? false,
    content: b.content_md ?? b.plain_text ?? "",
    note: b.saved_reason ?? null,
  };
}

/** 相关收藏（精简字段）→ UI Bookmark */
function toUiRelated(r: RelatedBookmark): UiBookmark {
  const site = r.site_name ?? hostFromUrl(r.url);
  return {
    id: r.id,
    title: r.title ?? r.url,
    url: r.url,
    site,
    favicon: initialsFor(site, r.title),
    summary: r.ai_summary ?? "",
    topic: r.topic ?? null,
    tags: [],
    savedAt: r.created_at,
    lastViewedAt: null,
    readStatus: "unread",
    readingMinutes: 0,
    progress: 0,
    starred: false,
    content: "",
    note: null,
  };
}

export async function getBookmarks(userId: string): Promise<UiBookmark[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookmarks")
    .select("*, bookmark_tags(tags(id, name))")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return (data ?? []).map(flattenTags).map(toUiBookmark);
}

export async function getBookmark(
  userId: string,
  id: string
): Promise<{ bookmark: UiBookmark; related: RelatedItem[] } | null> {
  const supabase = await createClient();

  // 打开打点（忽略失败，不影响返回）
  await supabase.rpc("bump_open_count", { p_bookmark_id: id });

  const { data: row, error } = await supabase
    .from("bookmarks")
    .select("*, bookmark_tags(tags(id, name))")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (error || !row) return null;

  const bookmark = flattenTags(row);
  const related = await getRelated(supabase, userId, bookmark);

  return {
    bookmark: toUiBookmark(bookmark),
    related: related.map((r) => ({ bookmark: toUiRelated(r), reason: r.reason })),
  };
}

export interface StatsData {
  total: number;
  thisWeek: number;
  unread: number;
  archived: number;
  dormant: number;
  weeklyTrend: number[];
  topics: UiTopic[];
}

const iso = (ms: number) => new Date(ms).toISOString().split(".")[0] + "Z";

export async function getStats(userId: string): Promise<StatsData> {
  const supabase = await createClient();
  const now = Date.now();
  const weekAgo = new Date(now - 7 * 24 * 3600 * 1000).toISOString();
  const d30 = iso(now - 30 * 24 * 3600 * 1000);

  const [total, thisWeek, unread, archived, dormant, recent, topicRows] =
    await Promise.all([
      supabase
        .from("bookmarks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
      supabase
        .from("bookmarks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", weekAgo),
      supabase
        .from("bookmarks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read_status", "unread"),
      supabase
        .from("bookmarks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read_status", "archived"),
      supabase
        .from("bookmarks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .or(`and(last_opened_at.is.null,created_at.lt.${d30}),last_opened_at.lt.${d30}`),
      supabase
        .from("bookmarks")
        .select("created_at")
        .eq("user_id", userId)
        .gte("created_at", weekAgo),
      supabase
        .from("bookmarks")
        .select("topic")
        .eq("user_id", userId)
        .not("topic", "is", null),
    ]);

  const weeklyTrend = new Array<number>(7).fill(0);
  for (const r of recent?.data ?? []) {
    const day = Math.floor((now - Date.parse(r.created_at)) / 86_400_000);
    const idx = 6 - day;
    if (idx >= 0 && idx < 7) weeklyTrend[idx]++;
  }

  const topicCounts: Record<string, number> = {};
  for (const r of topicRows?.data ?? []) {
    const t = r.topic as string;
    if (t) topicCounts[t] = (topicCounts[t] ?? 0) + 1;
  }
  const topics: UiTopic[] = Object.entries(topicCounts)
    .map(([name, count]) => ({ name, count, tone: toneForTopic(name) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    total: total?.count ?? 0,
    thisWeek: thisWeek?.count ?? 0,
    unread: unread?.count ?? 0,
    archived: archived?.count ?? 0,
    dormant: dormant?.count ?? 0,
    weeklyTrend,
    topics,
  };
}

export interface TagData {
  id: string;
  name: string;
  count: number;
}

export async function getTags(userId: string): Promise<TagData[]> {
  const supabase = await createClient();
  const { data: tags } = await supabase
    .from("tags")
    .select("id, name")
    .eq("user_id", userId)
    .order("name");
  const { data: bt } = await supabase.from("bookmark_tags").select("tag_id");
  const counts: Record<string, number> = {};
  for (const r of bt ?? []) counts[r.tag_id] = (counts[r.tag_id] ?? 0) + 1;
  return (tags ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    count: counts[t.id] ?? 0,
  }));
}
