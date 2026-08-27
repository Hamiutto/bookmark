import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { flattenTags, syncTags } from "@/lib/bookmarks";
import { mdToPlainText } from "@/lib/markdown";
import type { BookmarkWithTags, RelatedBookmark } from "@/lib/types";

export const runtime = "nodejs";

function unauthorized() {
  return NextResponse.json({ error: "未登录" }, { status: 401 });
}

type Ctx = { params: Promise<{ id: string }> };

const RELATED_SELECT = "id, title, url, site_name, topic, ai_summary, created_at";

export async function GET(_req: NextRequest, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const supabase = await createClient();

  // 打开打点（忽略失败，不影响返回）
  await supabase.rpc("bump_open_count", { p_bookmark_id: id });

  const { data: row, error } = await supabase
    .from("bookmarks")
    .select("*, bookmark_tags(tags(id, name))")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !row) {
    return NextResponse.json({ error: "未找到" }, { status: 404 });
  }

  const bookmark = flattenTags(row);
  const related = await getRelated(supabase, user.id, bookmark);

  return NextResponse.json({ bookmark, related });
}

async function getRelated(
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

  // 同主题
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

  // 共享标签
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

  // 同域名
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

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) return NextResponse.json({ error: "未找到" }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "无效的 JSON" }, { status: 400 });
  }

  const editable = [
    "title",
    "content_md",
    "saved_reason",
    "topic",
    "ai_summary",
    "description",
  ];
  const patch: Record<string, unknown> = {};
  for (const key of editable) {
    if (key in body && body[key] !== undefined) patch[key] = body[key];
  }

  // 手动改了正文/标题 → 标记 manual；正文改动时同步刷新 plain_text
  if (patch.content_md !== undefined || patch.title !== undefined) {
    patch.source_status = "manual";
  }
  if (typeof patch.content_md === "string") {
    patch.plain_text = mdToPlainText(patch.content_md);
  }

  const { data: updated, error } = await supabase
    .from("bookmarks")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // 标签同步（若前端传了 tags）
  if (Array.isArray(body.tags)) {
    await syncTags(supabase, user.id, id, body.tags as string[]);
  }

  const { data: full } = await supabase
    .from("bookmarks")
    .select("*, bookmark_tags(tags(id, name))")
    .eq("id", id)
    .single();

  return NextResponse.json({ bookmark: full ? flattenTags(full) : updated });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
