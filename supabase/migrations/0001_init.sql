-- 网址收藏夹 · 初始迁移
-- 建表 + RLS 策略。在 Supabase SQL Editor 执行一次（空库），或 supabase db push。

-- ============ 收藏表 ============
create table bookmarks (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  url               text not null,
  final_url         text,
  canonical_url     text,
  title             text,
  description       text,
  site_name         text,
  author            text,
  published_at      timestamptz,
  image_url         text,
  content_md        text,             -- 正文 Markdown
  plain_text        text,             -- 纯文本，用于搜索
  excerpt           text,             -- 自动抓取的摘要片段（meta description）
  ai_summary        text,             -- AI 生成摘要（增强层，可为空）
  topic             text,             -- AI 识别的主题（粗粒度，用于关联/主题分布）
  saved_reason      text,             -- 收藏原因（用户补充，可搜索）
  source_status     text not null default 'complete'
                    check (source_status in ('complete','partial','manual','failed')),
  missing_fields    text[] default '{}',
  extraction_method text not null default 'fetch'
                    check (extraction_method in ('fetch','playwright','manual')),
  fetched_at        timestamptz,
  last_opened_at    timestamptz,      -- 最近一次查看/打开时间（重新发现用）
  open_count        int not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index bookmarks_user_id_idx     on bookmarks(user_id);
create index bookmarks_user_created_idx on bookmarks(user_id, created_at desc);
create index bookmarks_user_topic_idx  on bookmarks(user_id, topic);

-- ============ 标签表 ============
create table tags (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  name     text not null,
  unique (user_id, name)
);

-- ============ 收藏-标签 关联表 ============
create table bookmark_tags (
  bookmark_id uuid not null references bookmarks(id) on delete cascade,
  tag_id      uuid not null references tags(id) on delete cascade,
  primary key (bookmark_id, tag_id)
);

-- ============ RLS：只允许用户读写自己的数据 ============
alter table bookmarks     enable row level security;
alter table tags          enable row level security;
alter table bookmark_tags enable row level security;

create policy "own bookmarks" on bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own tags" on tags
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own bookmark_tags" on bookmark_tags
  for all using (
    exists (select 1 from bookmarks b where b.id = bookmark_id and b.user_id = auth.uid())
  ) with check (
    exists (select 1 from bookmarks b where b.id = bookmark_id and b.user_id = auth.uid())
  );

-- ============ 打开打点：更新 last_opened_at / open_count ============
create or replace function bump_open_count(p_bookmark_id uuid)
returns void
language sql
security invoker
as $$
  update bookmarks
  set last_opened_at = now(), open_count = open_count + 1
  where id = p_bookmark_id and user_id = auth.uid();
$$;

-- ============ 更新时间自动刷新 ============
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists bookmarks_set_updated_at on bookmarks;
create trigger bookmarks_set_updated_at
  before update on bookmarks
  for each row execute function set_updated_at();
