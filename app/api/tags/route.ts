import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const supabase = await createClient();

  const { data: tags } = await supabase
    .from("tags")
    .select("id, name")
    .eq("user_id", user.id)
    .order("name");

  // RLS 会自动把 bookmark_tags 限制到当前用户的收藏
  const { data: bt } = await supabase.from("bookmark_tags").select("tag_id");
  const counts: Record<string, number> = {};
  for (const r of bt ?? []) {
    counts[r.tag_id] = (counts[r.tag_id] ?? 0) + 1;
  }

  const list = (tags ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    count: counts[t.id] ?? 0,
  }));

  return NextResponse.json({ tags: list });
}
