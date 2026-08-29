import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { extractContent, isValidPublicUrl, type ExtractResult } from "@/lib/extract";
import { assessQuality, type QualityResult } from "@/lib/quality";
import { generateAiMetadata, type AiResult } from "@/lib/ai";
import { flattenTags } from "@/lib/bookmarks";
import { fallbackTitleFromUrl } from "@/lib/title";

export const runtime = "nodejs";
export const maxDuration = 60;

function unauthorized() {
  return NextResponse.json({ error: "未登录" }, { status: 401 });
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const supabase = await createClient();
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const tag = (sp.get("tag") ?? "").trim();

  let query = supabase
    .from("bookmarks")
    .select("*, bookmark_tags(tags(id, name))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);

  if (q) {
    // 关键词搜索：标题/正文/收藏原因/主题/描述（MVP 不做 LIKE 通配符转义）
    query = query.or(
      `title.ilike.%${q}%,plain_text.ilike.%${q}%,saved_reason.ilike.%${q}%,topic.ilike.%${q}%,description.ilike.%${q}%`
    );
  }

  if (tag) {
    const { data: t } = await supabase
      .from("tags")
      .select("id")
      .eq("user_id", user.id)
      .ilike("name", `%${tag}%`);
    const tagIds = (t ?? []).map((x) => x.id);
    if (tagIds.length === 0) return NextResponse.json({ bookmarks: [] });

    const { data: bt } = await supabase
      .from("bookmark_tags")
      .select("bookmark_id")
      .in("tag_id", tagIds);
    const bookmarkIds = [...new Set((bt ?? []).map((x) => x.bookmark_id))];
    if (bookmarkIds.length === 0) return NextResponse.json({ bookmarks: [] });

    query = query.in("id", bookmarkIds);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ bookmarks: (data ?? []).map(flattenTags) });
}

/** 按 user_id + url 查是否已收藏，返回已有 bookmark id（无则 null） */
async function findExistingBookmark(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  url: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", userId)
    .eq("url", url)
    .limit(1);
  return data && data.length > 0 ? data[0].id : null;
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "无效的 JSON" }, { status: 400 });
  }

  const url = (body.url ?? "").trim();
  if (!url) return NextResponse.json({ error: "缺少 url" }, { status: 400 });
  if (!isValidPublicUrl(url)) {
    return NextResponse.json(
      { error: "无效的 URL（仅支持 http/https 公网地址）" },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  // 0. 快速查重：同一 URL 已收藏则直接返回已有条目，跳过抓取
  const existing = await findExistingBookmark(supabase, user.id, url);
  if (existing) {
    return NextResponse.json({
      bookmark: { id: existing },
      existing: true,
      fetchError: null,
    });
  }

  // 1. 抓取
  let extract: ExtractResult | null = null;
  let fetchError: string | null = null;
  try {
    extract = await extractContent(url);
  } catch (e) {
    fetchError = e instanceof Error ? e.message : String(e);
  }

  // 1.5 抓取后再按 canonical_url / final_url 查重（不同 URL 指向同一篇）
  if (extract) {
    const alt = extract.canonicalUrl ?? (extract.finalUrl !== url ? extract.finalUrl : null);
    if (alt && alt !== url) {
      const altExisting = await findExistingBookmark(supabase, user.id, alt);
      if (altExisting) {
        return NextResponse.json({
          bookmark: { id: altExisting },
          existing: true,
          fetchError,
        });
      }
    }
  }

  // 2. 质量评分
  const quality: QualityResult = extract
    ? assessQuality(extract)
    : { status: "failed" as const, missingFields: ["content"] };
  if (quality.status === "failed" && !fetchError) {
    fetchError = quality.message ?? "正文抓取结果不可靠，已降级为手动补全";
  }

  // 3. AI 增强（可降级，失败不阻塞）
  let ai: AiResult = { aiSummary: null, topic: null, suggestedTags: [] };
  if (extract && quality.status !== "failed") {
    ai = await generateAiMetadata(extract);
  }

  const keepExtractedContent = quality.status !== "failed";

  const record = {
    user_id: user.id,
    url,
    final_url: extract?.finalUrl ?? url,
    canonical_url: extract?.canonicalUrl ?? null,
    title: extract?.title ?? fallbackTitleFromUrl(url),
    description: keepExtractedContent ? (extract?.description ?? null) : null,
    site_name: extract?.siteName ?? null,
    author: extract?.author ?? null,
    published_at: extract?.publishedAt ?? null,
    image_url: extract?.imageUrl ?? null,
    content_md: keepExtractedContent ? (extract?.contentMd ?? null) : null,
    plain_text: keepExtractedContent ? (extract?.plainText ?? null) : null,
    excerpt: keepExtractedContent ? (extract?.excerpt ?? null) : null,
    ai_summary: ai.aiSummary,
    topic: ai.topic,
    source_status: quality.status,
    missing_fields: quality.missingFields,
    extraction_method: "fetch" as const,
    fetched_at: new Date().toISOString(),
  };

  const { data: bookmark, error } = await supabase
    .from("bookmarks")
    .insert(record)
    .select()
    .single();

  if (error) {
    // 唯一约束兜底（并发竞态）：23505 → 取已有条目返回，不重复入库
    if (error.code === "23505") {
      const raced = await findExistingBookmark(supabase, user.id, url);
      if (raced) {
        return NextResponse.json({
          bookmark: { id: raced },
          existing: true,
          suggestedTags: ai.suggestedTags,
          fetchError,
        });
      }
    }
    return NextResponse.json({ error: error.message ?? "保存失败" }, { status: 500 });
  }

  return NextResponse.json({
    bookmark,
    suggestedTags: ai.suggestedTags,
    fetchError,
  });
}
