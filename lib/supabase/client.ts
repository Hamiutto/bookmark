"use client";

import { createBrowserClient } from "@supabase/ssr";

/** 浏览器端 Supabase 客户端（登录、前端直接调用） */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
