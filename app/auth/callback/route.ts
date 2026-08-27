import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 邮箱确认回调：用 code 换 session，然后回首页 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
