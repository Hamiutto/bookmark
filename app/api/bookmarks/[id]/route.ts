import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { flattenTags, getRelated, syncTags } from "@/lib/bookmarks";
import { cleanExtractedMarkdown, mdToPlainText } from "@/lib/markdown";

export const runtime = "nodejs";

function unauthorized() {
  return NextResponse.json({ error: "未登录" }, { status: 401 });
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const supabase = await createClient();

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

  // 阅读生命周期字段（决策点①）
  if (typeof body.starred === "boolean") patch.starred = body.starred;
  if (typeof body.progress === "number") {
    patch.progress = Math.max(0, Math.min(100, Math.round(body.progress)));
  }
  if (typeof body.reading_minutes === "number" || body.reading_minutes === null) {
    patch.reading_minutes = body.reading_minutes;
  }
  if (
    body.read_status === "unread" ||
    body.read_status === "reading" ||
    body.read_status === "archived"
  ) {
    patch.read_status = body.read_status;
  }

  // 手动改了正文/标题 → 标记 manual；正文改动时同步刷新 plain_text
  if (patch.content_md !== undefined || patch.title !== undefined) {
    patch.source_status = "manual";
  }
  if (typeof patch.content_md === "string") {
    const contentMd = cleanExtractedMarkdown(patch.content_md);
    patch.content_md = contentMd;
    patch.plain_text = mdToPlainText(contentMd);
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
