# 网址收藏夹 · 设计方案

> 本文档回答「**怎么做**」，是开发的直接依据。背景与决策理由见 [DECISIONS.md](./DECISIONS.md)。

## 1. 目标与范围

### MVP 目标（7 天内交付）

- [ ] 贴网址 → 抓标题 + 提取正文 → 转 Markdown → 收藏
- [ ] 收藏列表 + 详情（Markdown 预览 / 源码切换）
- [ ] 多标签 + 关键词搜索 + 增删改
- [ ] AI 摘要 + AI 标签建议（增强层，可降级，失败不阻塞收藏）+ 手动增删改标签
- [ ] 收藏原因（用户补充，纳入关键词搜索）
- [ ] Dashboard 数据面板（总数/本周新增/主题分布 + 冷宫收藏滚动提示）
- [ ] 相关收藏（轻量关联：同主题/共享标签/同域名）
- [ ] 邮箱登录/注册（无需验证）+ 按用户数据隔离
- [ ] 数据长期保存（Supabase Postgres），关掉重开仍在
- [ ] 部署到 Vercel，拿到可访问地址

### 非目标（MVP 不做）

用户资料页、找回密码、OAuth 第三方登录、浏览器插件、无头浏览器抓 JS 站、导出 .md 文件、全文检索（FTS）、多设备同步。

## 2. 架构总览

```
浏览器
  │ 前端页面：登录 / 列表 / 详情 / 编辑（三态编辑器）
  ▼
Next.js App Router（API Route Handlers，Node 运行时）
  │ 鉴权：校验 Supabase session，未登录返回 401
  │ POST /api/bookmarks
  ▼
服务端抓取：fetch → jsdom → Readability → Turndown → Markdown
  │ 质量评分 → sourceStatus
  ▼
Supabase Postgres（RLS 按用户隔离）
```

- 抓取在服务端完成，规避浏览器 CORS 限制。
- API 路由需 `export const runtime = 'nodejs'`（jsdom 不支持 edge 运行时）。
- 数据访问走 Supabase 客户端 + RLS，用户只能读写自己的行。

## 3. 技术栈

| 层 | 选型 | 说明 |
|---|---|---|
| 框架 | Next.js (App Router) + TypeScript | 主流全栈，一次部署前后端全有 |
| UI | Tailwind CSS v4 + shadcn/base-ui 原语（v0 生成的设计 token） | 出界面快、观感专业；v0 产出的 UI 原语直接复用 |
| 数据库 + 认证 | Supabase（Postgres + Auth + RLS） | 一个服务同时提供持久化存储与邮箱登录，按用户行级隔离 |
| 数据访问 | `@supabase/supabase-js`（服务端 + `@supabase/ssr`） | 配合 RLS 自动隔离，无需 Prisma |
| 网页抓取 | 服务端 `fetch`（Node 原生） | 设置浏览器 UA 头 + 超时 + 重定向 |
| 正文提取 | `jsdom` + `@mozilla/readability` | Readability 为任意网页正文设计的通用算法 |
| HTML→MD | `turndown` | 事实标准 |
| 清洗 | `sanitize-html` | 清洗粘贴进来的 HTML，白名单过滤 |
| LLM 摘要/标签 | DeepSeek API（OpenAI 兼容，可替换） | 生成摘要 + 建议标签；增强层，失败不阻塞 |
| 部署 | Vercel | 免费 HTTPS 地址，push 即部署 |

> 备选：`@extractus/article-extractor`（linkedom，更轻、serverless 更友好，一步返回标题+正文）。正文提取层封装成 `extractContent(url)`，后续可无缝切换。

## 4. 数据模型（Supabase SQL + RLS）

```sql
-- 枚举用 TEXT + CHECK 约束表示
create table bookmarks (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  url              text not null,
  final_url        text,
  canonical_url    text,
  title            text,
  description      text,
  site_name        text,
  author           text,
  published_at     timestamptz,
  image_url        text,
  content_md       text,             -- 正文 Markdown
  plain_text       text,             -- 纯文本（标题+正文+收藏原因），用于搜索
  excerpt          text,             -- 自动抓取的摘要片段（meta description）
  ai_summary       text,             -- AI 生成摘要（增强层，可为空）
  saved_reason     text,             -- 收藏原因（用户补充，可搜索）
  topic            text,             -- AI 识别的主题（粗粒度，用于关联/主题分布）
  source_status    text not null default 'complete'
                   check (source_status in ('complete','partial','manual','failed')),
  missing_fields   text[] default '{}',
  extraction_method text not null default 'fetch'
                   check (extraction_method in ('fetch','playwright','manual')),
  fetched_at       timestamptz,
  last_opened_at   timestamptz,      -- 最近一次查看/打开时间（重新发现用）
  open_count       int not null default 0,  -- 打开次数
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table tags (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  name     text not null,
  unique (user_id, name)
);

create table bookmark_tags (
  bookmark_id uuid not null references bookmarks(id) on delete cascade,
  tag_id      uuid not null references tags(id) on delete cascade,
  primary key (bookmark_id, tag_id)
);

-- RLS：只允许用户读写自己的数据
alter table bookmarks    enable row level security;
alter table tags         enable row level security;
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
```

> **阅读生命周期（migration 0002）**：在 0001 基础上新增 `starred boolean`、`read_status text`（unread/reading/archived）、`progress int`（0–100）、`reading_minutes int`，并加 `(user_id, read_status)` 索引，用于详情页「星标 / 待读 / 阅读中 / 已读完 / 进度」。

> **多语言内容策略（D18）**：原文（标题/正文/URL）保留原语言不翻译；AI 摘要 `ai_summary` 与主题 `topic` 统一中文输出（现有 prompt 已强制），标签建议中文为主、专有名词保留英文（prompt 待微调一行）。Postgres `text` 为 UTF-8，多语言存储无碍；`topic` 归一成中文后，跨语言「相关收藏」天然成立；跨语言搜索留 Phase 3 语义搜索。

## 5. API 设计

> 所有 `/api/bookmarks`、`/api/tags` 路由需校验登录 session，未登录返回 401；数据按 `user_id` 隔离（RLS 自动处理）。

| Method | Path | 说明 |
|---|---|---|
| POST | `/api/bookmarks` | 创建：传 `{ url }`，服务端抓取后落库并返回完整记录 |
| GET | `/api/bookmarks?q=&tag=` | 列表 + 关键词搜索（标题/正文/收藏原因/标签/主题）+ 标签过滤 |
| GET | `/api/bookmarks/:id` | 详情（含 Markdown + `related` 相关收藏）；打开时更新 last_opened_at |
| GET | `/api/stats` | Dashboard 统计：总数 / 本周新增 / 主题分布 / 冷宫收藏（N 天未打开） |
| PATCH | `/api/bookmarks/:id` | 编辑标题 / 标签 / 正文 / 收藏原因 / 摘要 / 主题 / 阅读状态 / 星标 / 进度 |
| DELETE | `/api/bookmarks/:id` | 删除 |
| GET | `/api/tags` | 标签列表（含每个标签的收藏数） |

**POST 请求/响应要点**：

```ts
// 请求
{ url: string }

// 响应（对齐 bookmarks 表）
{
  id, url, title, contentMd, sourceStatus, missingFields, tags, ...
  aiSummary,            // AI 摘要（可为空）
  topic,                // AI 主题（可为空）
  savedReason,          // 收藏原因（创建后编辑补充）
  suggestedTags,        // AI 建议标签（未落库，供用户确认）
  // sourceStatus: "complete" | "partial" | "manual" | "failed"
}
```

## 6. 核心链路：抓取与正文提取

```
POST /api/bookmarks { url }
  1. 校验登录 session → user_id
  2. 校验 URL：仅允许 http/https，拒绝内网与危险协议
  3. fetch(url, { UA 头, timeout: 9000, redirect: "follow" })
  4. jsdom 解析 HTML
  5. Readability 提取正文 HTML + 标题
  6. 元数据：og:title / <title> / meta description / og:image / author / published / canonical
  7. turndown(正文 HTML) → contentMd
  8. 质量评分 → sourceStatus + missingFields
  9. （增强层）LLM 生成摘要 aiSummary + 建议标签 suggestedTags + 主题 topic；失败/未配 key 则置空，不中断
  10. 落库（带 user_id）→ 返回
```

> **URL 类型嗅探（D19 待定）**：在 `fetch` 前先按 URL 扩展名（.mp4/.jpg/.pdf 等）预判「视频/图片/文件」等非文本目标，命中则跳过抓取正文、直接置 `source_status = 'manual'`，把「非文本链接等 9s 才发现抓不到」变成「秒判、进手动补充」。

> **关联在保存时算好**：`topic` + 标签在保存时落库；「相关收藏」查询时按「同主题 ∨ 共享标签 ∨ 同域名」规则拼装，不二次调 LLM。

### 质量评分（决定 sourceStatus）

| 维度 | 触发降级 |
|---|---|
| HTTP 状态码 | 非 2xx → failed |
| 正文长度 | contentMd 字数过少 → partial/failed |
| 标题 | 为空 → partial |
| 链接密度 | 过高（疑似导航页/搜索页）→ failed |
| 验证码/拦截 | 命中验证码、登录、403、机器人校验关键词 → failed |
| Readability | 返回空 → failed |

### 三态降级

- `complete`：正文提取完整。
- `partial`：部分字段缺失，前端预填充已抓到的内容，提示补全。
- `failed`：正文未抓到，前端提示「粘贴正文，或直接只存 URL + 标题」。
- `manual`：用户手动补充/修正后保存。

## 7. 兜底与智能粘贴

兜底不拆字段，而是「**一个正文大框 + 极少数通用元数据**」：

| 字段 | 来源 | 说明 |
|---|---|---|
| URL | 用户已贴 | 永远有 |
| 标题 | 自动抓取；失败手填 | 单行文本框 |
| 正文 | 自动提取 / 手动粘贴 | 一个 Markdown 大框，不拆字段 |
| 标签 | 手动 + AI 建议 | 多选，AI 建议可勾选/增删 |
| 收藏原因 | 手动 | 可选单行，可搜索 |
| AI 摘要 | AI 生成 | 可改，可降级为空 |

### 智能粘贴（解决跨网站格式问题）

剪贴板通常同时带 `text/html`（有结构但有垃圾）和 `text/plain`（干净但丢结构）。优先取 HTML，清洗后转 Markdown：

```ts
function onPaste(e) {
  const html = e.clipboardData.getData('text/html');
  if (html) {
    const clean = sanitizeHtml(html, {
      allowedTags: ['p','h1','h2','h3','h4','ul','ol','li','a','blockquote','pre','code','strong','em','img','table'],
      allowedAttributes: { a: ['href'], img: ['src'] },
    });
    const md = turndownService.turndown(clean);
    insertMarkdown(md);   // 塞进正文框，用户仍可改
    e.preventDefault();
  }
  // 无 html 时走默认纯文本粘贴，再按换行分段轻量规整
}
```

**安全网**：正文框支持「Markdown 编辑 + 实时预览」切换，粘贴结果用户可预览并手改。不可避免的损失（表格、图片、多栏排版）由「可编辑」兜住，不追求完美还原。

## 8. 前端界面设计

- **登录页**：邮箱注册 / 登录（无需验证），提供「一键体验 demo 账号」按钮（自动填充 demo 账号）。
- **Dashboard 首页**：统计卡（总数 / 本周新增 / 主题分布）+「冷宫收藏」横向滚动（超过 N 天未打开）+「重新发现」提示语。
- **列表页**：搜索框 + 标签筛选条 + 收藏卡片（标题、站点名、摘要、标签、时间）。空态 / 加载态 / 错误提示齐全。
- **详情页**（或抽屉）：Markdown 预览 + 「源码」切换 + 「编辑」按钮 + 「相关收藏」区块（同主题/同标签/同域名，附一句关联原因）。
- **收藏/编辑表单**：URL 输入（新建时）→ 抓取中 loading → 三态编辑器（complete 预览可改 / partial 预填充补全 / failed 提示粘贴）+ 标题/标签/收藏原因字段 + AI 摘要展示（可改）+ AI 标签建议（可勾选/增删）。
- **交互细节**：toast 反馈、删除二次确认、抓取失败明确提示原因与可操作项。

## 9. 项目结构

> **现状（2026-08-28）**：后端 + 前端已全部落地，`next build` 通过。前端 UI 由用户在 v0 设计（design tokens + shadcn/base-ui 原语），已整合进本仓库；`zip/` 为 v0 原始参考源码，不参与构建（已加入 tsconfig exclude）。

```
bookmark-app/
├── app/
│   ├── (app)/                          # ✅ 登录后外壳 + 页面
│   │   ├── layout.tsx                  #    requireUser + getStats/getTags → AppShell
│   │   ├── page.tsx                    # ✅ Dashboard（QuickSave + 统计 + 冷宫 + 主题分布）
│   │   ├── bookmarks/page.tsx          # ✅ 列表（q / status / topic 筛选）
│   │   ├── bookmarks/[id]/page.tsx     # ✅ 详情（阅读 + 相关收藏）
│   │   ├── bookmarks/[id]/edit/page.tsx# ✅ 编辑
│   │   ├── new/page.tsx                # ✅ 手动添加
│   │   └── topics/page.tsx             # ✅ 主题与标签
│   ├── api/
│   │   ├── bookmarks/route.ts          # ✅ GET 列表 / POST 创建（鉴权）
│   │   ├── bookmarks/[id]/route.ts     # ✅ GET 详情+相关 / PATCH / DELETE（鉴权）
│   │   ├── stats/route.ts              # ✅ Dashboard 统计（鉴权）
│   │   └── tags/route.ts               # ✅ 标签列表（鉴权）
│   ├── login/page.tsx                  # ✅ 注册/登录
│   ├── auth/callback/route.ts          # ✅ 邮箱确认回调（exchangeCodeForSession）
│   ├── layout.tsx                      # ✅ 根布局（ThemeProvider + Toaster + Tooltip）
│   └── globals.css                     # ✅ Tailwind v4 设计 token + prose-reader
├── components/
│   ├── app-shell.tsx / app-sidebar.tsx / app-topbar.tsx  # ✅ 外壳
│   ├── theme-provider.tsx              # ✅ next-themes 封装
│   ├── bookmark-card.tsx               # ✅ 卡片 + 行视图 + SiteMark
│   ├── bookmark-detail-reader.tsx      # ✅ 阅读器（markdown 渲染 + 阅读状态 + 相关收藏）
│   ├── bookmark-list-view.tsx          # ✅ 列表（搜索 + 筛选 + 网格/行切换）
│   ├── bookmark-edit-form.tsx          # ✅ 编辑表单
│   ├── quick-save.tsx / stats-overview.tsx / topic-distribution.tsx / rediscover-strip.tsx
│   └── ui/                             # ✅ shadcn/base-ui 原语（24 个）
├── lib/
│   ├── types.ts                        # ✅ Bookmark/Tag 等后端类型
│   ├── ui-types.ts                     # ✅ UiBookmark/UiTopic/RelatedItem（UI 层类型）
│   ├── data.ts                         # ✅ 服务端数据层（toUiBookmark 映射 + getBookmarks/getStats/getTags）
│   ├── api.ts                          # ✅ 客户端写操作封装（POST/PATCH/DELETE）
│   ├── format.ts                       # ✅ 时间 / 主题配色 / 休眠判断等 UI 工具
│   ├── extract.ts / markdown.ts / quality.ts / ai.ts / bookmarks.ts / auth.ts
│   └── supabase/
│       ├── server.ts                   # ✅ 服务端客户端（cookies）
│       ├── client.ts                   # ✅ 浏览器客户端
│       └── middleware.ts               # ✅ updateSession()
├── supabase/
│   ├── migrations/0001_init.sql        # ✅ 建表 + RLS + 触发器 + bump_open_count
│   └── migrations/0002_reading_lifecycle.sql  # ✅ 阅读生命周期字段
├── proxy.ts                            # ✅ session 刷新（Next 16，原 middleware.ts）
├── zip/                                # v0 参考源码（不参与构建）
├── docs/
│   ├── DECISIONS.md
│   ├── DESIGN.md
│   └── PRODUCT_VISION.md
├── README.md                           # ✅ 环境搭建 / 部署说明
├── .env.example                        # ✅
└── package.json
```

> **数据流**：读操作走 `lib/data.ts` 直连 Supabase（服务端组件）；写操作走 API 路由（客户端组件 fetch）。UI 类型由 `toUiBookmark` 从后端 `BookmarkWithTags` 映射而来，后端 `lib/types.ts` 仍是唯一数据真源。

## 10. 部署

1. 建 Supabase 项目，Auth 设置里**关闭邮箱验证**（"Confirm email" 关掉），执行 migrations 建表 + RLS。
2. 拿到 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`。
3. 项目接入 Vercel，配置上述环境变量。
4. seed 一个 demo 账号，README 写清 demo 邮箱/密码 + 线上地址。

## 11. 7 天执行计划（风险前置到整块时间）

| 天 | 时间类型 | 内容 |
|---|---|---|
| Day 1 | 整块 | 脚手架 Next.js+TS+Tailwind+Supabase；建表+RLS；**当天部署拿地址**；跑通 `POST /api/bookmarks` 抓取链路 |
| Day 2 | 整块 | 登录/注册/鉴权 + 按 user 隔离；补全 CRUD + 标签 + 搜索（含收藏原因）；AI 摘要 + 标签建议（可降级）；列表/详情/编辑基本 UI；失败兜底；录演示初稿 |
| Day 3–5 | 零散 | UI 打磨：Dashboard（统计卡 + 冷宫滚动）、相关收藏、卡片、标签筛选、Markdown 预览、搜索高亮、loading/空态/错误提示 |
| Day 6 | 零散 | README + 部署说明 + 架构文档 + 迭代路线；整理 AI 协作文件；规范 commit |
| Day 7 | 缓冲 | 录屏/截图覆盖 4 个功能点、逐条验收、修 bug、打 tag 收尾 |

## 12. 迭代路线

> 完整产品愿景见 [PRODUCT_VISION.md](./PRODUCT_VISION.md)：Smart Bookmark → Knowledge Library → Personal Knowledge Base → Personal Knowledge Assistant。

- **Phase 1（本期）**：邮箱登录 + 核心收藏 + Markdown + 标签/搜索 + 增删改 + AI 摘要/标签/主题 + Dashboard/重新发现 + 相关收藏（轻量关联）。
- **Phase 2**：**浏览器插件一键收藏**（插件内 Readability→Turndown→POST 同一套 API）；找回密码、OAuth 第三方登录等进阶账号能力；「今日重新发现」每日模块。
- **Phase 3**：语义搜索（含**跨语言**：多语言 embedding 统一向量空间，中文查询命中英文内容）+ 内容聚类 + 知识网络（embedding + pgvector）；Postgres 全文检索、导入浏览器书签、导出 .md。
- **Phase 4**：Playwright 抓 JS 站、封面图、更精细的 AI 摘要/打标签；Personal Knowledge Assistant（基于个人收藏的对话问答）。
- **Phase 5**：移动端/PWA、协作共享、RSS 订阅。

## 13. 风险与对策

| 风险 | 对策 |
|---|---|
| serverless 抓取被反爬拦截 | 超时 + 降级保存「URL+标题」；二期插件/Playwright |
| jsdom 冷启动慢 | `runtime='nodejs'`；备选 article-extractor |
| 粘贴格式损失 | sanitize + turndown + 可编辑可预览 |
| 部署环境变量遗漏 | README + `.env.example` 写清，Vercel 面板校验 |
| Supabase 免费档闲置暂停 | 笔试周期内无影响；README 提示 |
| LLM 依赖/成本/延迟 | 每次收藏多一次 API 调用 | 超时 + try/catch；失败或未配 key 照常保存；摘要可后续再生成 |

## 14. 当前进度（截至 2026-08-28）

**后端 + 前端已全部完成，`next build` 通过。**

| 模块 | 状态 | 说明 |
|---|---|---|
| 数据库 + RLS | ✅ 完成 | 0001（建表 + RLS + 触发器 + bump_open_count）+ 0002（阅读生命周期字段） |
| 抓取链路 | ✅ 完成 | fetch → jsdom → Readability → Turndown，SSRF 防护 + 9s 超时 |
| 质量评分 | ✅ 完成 | complete / partial / manual / failed + missingFields |
| AI 增强层 | ✅ 完成 | DeepSeek 摘要 / 主题 / 标签，失败降级不阻塞 |
| API 路由 | ✅ 完成 | bookmarks / [id] / tags / stats，均鉴权；PATCH 支持阅读生命周期字段 |
| 登录 session | ✅ 完成 | proxy.ts + lib/auth.ts + login + auth/callback |
| 前端 UI | ✅ 完成 | v0 设计（design tokens + base-ui 原语）已整合：登录 / 列表 / 详情 / 编辑 / 新建 / 主题 / Dashboard |
| 部署 + demo | ⏳ 待做 | 需 Supabase 项目 + 环境变量 + Vercel |

**待用户提供**：Supabase URL + anon key（建项目后依次执行 0001、0002）、DeepSeek key（可选）。
