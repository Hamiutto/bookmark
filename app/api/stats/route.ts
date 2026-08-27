import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// 去掉毫秒，避免 PostgREST or() 里的时间戳解析歧义
const iso = (ms: number) => new Date(ms).toISOString().split(".")[0] + "Z";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const supabase = await createClient();
  const now = Date.now();
  const weekAgo = new Date(now - 7 * 24 * 3600 * 1000).toISOString();
  const d30 = iso(now - 30 * 24 * 3600 * 1000);

  // 总数
  const { count: total } = await supabase
    .from("bookmarks")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  // 本周新增
  const { count: thisWeek } = await supabase
    .from("bookmarks")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", weekAgo);

  // 冷宫收藏：从未打开且已超 30 天，或超过 30 天未打开
  const { data: stale } = await supabase
    .from("bookmarks")
    .select("id, title, url, created_at, last_opened_at, open_count")
    .eq("user_id", user.id)
    .or(
      `and(last_opened_at.is.null,created_at.lt.${d30}),last_opened_at.lt.${d30}`
    )
    .order("created_at", { ascending: false })
    .limit(20);

  // 主题分布
  const { data: topicRows } = await supabase
    .from("bookmarks")
    .select("topic")
    .eq("user_id", user.id)
    .not("topic", "is", null);

  const topicCounts: Record<string, number> = {};
  for (const r of topicRows ?? []) {
    const t = r.topic as string;
    if (t) topicCounts[t] = (topicCounts[t] ?? 0) + 1;
  }
  const topics = Object.entries(topicCounts)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return NextResponse.json({
    total: total ?? 0,
    thisWeek: thisWeek ?? 0,
    stale: stale ?? [],
    topics,
  });
}
