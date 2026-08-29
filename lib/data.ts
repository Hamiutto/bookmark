import { createClient } from "@/lib/supabase/server";
import { flattenTags, getRelated } from "@/lib/bookmarks";
import { estimateMinutes, initialsFor, isDormant, toneForTopic } from "@/lib/format";
import { fallbackTitleFromUrl, hostFromUrl } from "@/lib/title";
import type { BookmarkWithTags, RelatedBookmark } from "@/lib/types";
import type { ReadStatus, RelatedItem, UiBookmark, UiTopic } from "@/lib/ui-types";

/** 后端 BookmarkWithTags → UI Bookmark */
export function toUiBookmark(b: BookmarkWithTags): UiBookmark {
  const site = b.site_name ?? hostFromUrl(b.url);
  return {
    id: b.id,
    title: b.title ?? fallbackTitleFromUrl(b.url),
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
    sourceStatus: b.source_status,
    missingFields: b.missing_fields ?? [],
  };
}

/** 相关收藏（精简字段）→ UI Bookmark */
function toUiRelated(r: RelatedBookmark): UiBookmark {
  const site = r.site_name ?? hostFromUrl(r.url);
  return {
    id: r.id,
    title: r.title ?? fallbackTitleFromUrl(r.url),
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
    sourceStatus: "complete",
    missingFields: [],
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

/** Dashboard「相关收藏」区块：以最近 3 条为种子，逐条 getRelated 合并去重（排除种子本身） */
export async function getDashboardRelated(userId: string): Promise<RelatedItem[]> {
  const supabase = await createClient();
  const { data: seeds } = await supabase
    .from("bookmarks")
    .select("*, bookmark_tags(tags(id, name))")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(3);

  if (!seeds?.length) return [];

  const seedIds = new Set(seeds.map((s) => s.id));
  const byId = new Map<string, RelatedItem>();

  for (const seed of seeds) {
    const bookmark = flattenTags(seed);
    const related = await getRelated(supabase, userId, bookmark);
    for (const r of related) {
      if (seedIds.has(r.id)) continue;
      if (!byId.has(r.id)) {
        byId.set(r.id, { bookmark: toUiRelated(r), reason: r.reason });
      }
    }
  }

  return [...byId.values()].slice(0, 6);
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

/* ---------- 「我的知识」聚合 ---------- */

export interface KnowledgeData {
  total: number;
  topicCount: number;
  tagCount: number;
  topics: UiTopic[];
  topSites: { site: string; count: number }[];
  topHours: { label: string; count: number }[];
  trajectory: { period: string; topic: string }[];
  trajectoryReady: boolean;
  untagged: number;
  noreason: number;
  unread: number;
  dormant: number;
}

function hourLabel(hour: number): string {
  if (hour < 5) return "凌晨";
  if (hour < 9) return "清晨";
  if (hour < 12) return "上午";
  if (hour < 14) return "午后";
  if (hour < 18) return "傍晚";
  return "夜晚";
}

function buildTrajectory(
  withTopic: UiBookmark[],
): { period: string; topic: string }[] {
  const n = withTopic.length;
  const third = Math.ceil(n / 3);
  const buckets = [
    withTopic.slice(0, third),
    withTopic.slice(third, third * 2),
    withTopic.slice(third * 2),
  ].filter((bucket) => bucket.length > 0);
  const periods = ["早期", "中期", "近期"];
  const out: { period: string; topic: string }[] = [];
  buckets.forEach((bucket, i) => {
    const counts = new Map<string, number>();
    for (const b of bucket) {
      const t = b.topic!;
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top) out.push({ period: periods[i], topic: top[0] });
  });
  return out;
}

export async function getKnowledgeData(userId: string): Promise<KnowledgeData> {
  const [bookmarks, stats, tags] = await Promise.all([
    getBookmarks(userId),
    getStats(userId),
    getTags(userId),
  ]);

  const siteCounts = new Map<string, number>();
  const hourCounts = new Array<number>(24).fill(0);
  for (const b of bookmarks) {
    siteCounts.set(b.site, (siteCounts.get(b.site) ?? 0) + 1);
    hourCounts[new Date(b.savedAt).getHours()]++;
  }
  const topSites = [...siteCounts.entries()]
    .map(([site, count]) => ({ site, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const topHours = hourCounts
    .map((count, hour) => ({ hour, count }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((x) => ({ label: hourLabel(x.hour), count: x.count }));

  const withTopic = bookmarks
    .filter((b) => b.topic)
    .sort((a, b) => Date.parse(a.savedAt) - Date.parse(b.savedAt));
  const spanDays =
    bookmarks.length >= 2
      ? Math.floor(
          (Date.parse(bookmarks[0].savedAt) -
            Date.parse(bookmarks[bookmarks.length - 1].savedAt)) /
            86_400_000,
        )
      : 0;
  const trajectoryReady =
    bookmarks.length >= 8 && spanDays >= 3 && withTopic.length >= 3;
  const trajectory = trajectoryReady ? buildTrajectory(withTopic) : [];

  return {
    total: stats.total,
    topicCount: stats.topics.length,
    tagCount: tags.length,
    topics: stats.topics,
    topSites,
    topHours,
    trajectory,
    trajectoryReady,
    untagged: bookmarks.filter((b) => b.tags.length === 0).length,
    noreason: bookmarks.filter((b) => !b.note).length,
    unread: bookmarks.filter((b) => b.readStatus === "unread").length,
    dormant: bookmarks.filter((b) => isDormant(b.lastViewedAt, b.savedAt)).length,
  };
}
