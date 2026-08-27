-- 网址收藏夹 · 阅读生命周期字段（决策点①）
-- 在 0001 基础上新增：星标 / 阅读状态 / 阅读进度 / 阅读时长

alter table bookmarks
  add column starred boolean not null default false,
  add column read_status text not null default 'unread'
    check (read_status in ('unread', 'reading', 'archived')),
  add column progress int not null default 0
    check (progress >= 0 and progress <= 100),
  add column reading_minutes int;

create index bookmarks_user_read_status_idx on bookmarks(user_id, read_status);
