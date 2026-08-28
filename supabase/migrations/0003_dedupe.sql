-- 网址收藏夹 · 防重复收藏（I8）
-- 1) 清理已有的同 URL 重复（保留每组最早一条），2) 加唯一约束兜底。
-- 在 Supabase SQL Editor 执行一次，或 supabase db push。

-- 去重：按 (user_id, url) 分组，保留 created_at 最早（并列时取 id 最小）的一条
delete from bookmarks
where id in (
  select id
  from (
    select id,
           row_number() over (
             partition by user_id, url
             order by created_at asc, id asc
           ) as rn
    from bookmarks
  ) ranked
  where rn > 1
);

-- 唯一约束：同一用户同一 URL 只能收藏一次
alter table bookmarks
  add constraint bookmarks_user_url_key unique (user_id, url);
