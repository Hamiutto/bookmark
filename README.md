# 网址收藏夹

把收藏变成自己的知识库 —— 贴入网址即可收藏，自动抓取标题与正文并转 Markdown，支持标签、搜索、AI 摘要与「重新发现」，让收藏不再堆积成无用内容。

## 功能

- **贴网址收藏**：自动抓取标题 + 正文 → 转 Markdown 保存
- **组织与检索**：标签（手动 + AI 建议）+ 关键词搜索 + 增删改
- **AI 增强**（可降级）：AI 摘要 / 主题 / 自动标签（DeepSeek）
- **收藏原因**：用户补充一句「为什么收藏」，纳入搜索，方便日后唤起记忆
- **Dashboard**：收藏统计 + 冷宫收藏横向滚动（重新发现）
- **相关收藏**：同主题 / 同标签 / 同域名自动关联
- **账号体系**：邮箱登录（无需验证）+ 数据按用户隔离（Supabase RLS）

## 技术栈

Next.js（App Router）+ TypeScript + Tailwind CSS + Supabase（Postgres + Auth + RLS）+ DeepSeek，部署在 Vercel。

## 快速开始

### 1. 准备 Supabase 项目

1. 到 [supabase.com](https://supabase.com) 新建项目。
2. 在 `Authentication → Providers → Email` 里**关闭** "Confirm email"（无需邮件验证）。
3. 打开 SQL Editor，执行 [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)（建表 + RLS 策略 + 触发器）。
4. 复制项目 URL 和 anon key（`Project Settings → API`）。

### 2. 配置环境变量

复制 `.env.example` 为 `.env.local`，填入：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
DEEPSEEK_API_KEY=sk-...   # 可选，不填则跳过 AI 摘要/标签/主题
```

### 3. 安装并运行

```bash
npm install
npm run dev
```

打开 http://localhost:3000 ，注册一个账号即可使用。

## 部署到 Vercel

1. 推送到 GitHub，在 Vercel 导入仓库。
2. 配置与本地相同的环境变量。
3. 部署完成后即可获得可访问地址。

## 项目结构

```
app/
  api/bookmarks/          # GET 列表 / POST 创建（抓取）
  api/bookmarks/[id]/     # GET 详情+相关 / PATCH / DELETE
  api/tags/               # 标签列表
  api/stats/              # Dashboard 统计
lib/
  extract.ts              # fetch → jsdom → Readability → Turndown
  quality.ts              # 质量评分（complete/partial/manual/failed）
  ai.ts                   # DeepSeek 摘要/主题/标签（可降级）
  markdown.ts             # sanitize-html + turndown
  supabase/               # 客户端 + session 中间件
  auth.ts                 # 获取当前用户
supabase/migrations/      # 建表 + RLS
docs/                     # 设计文档（DECISIONS / DESIGN / PRODUCT_VISION）
```

## 相关文档

- [DECISIONS.md](docs/DECISIONS.md) — 决策记录（为什么这么做）
- [DESIGN.md](docs/DESIGN.md) — 技术设计（怎么做）
- [PRODUCT_VISION.md](docs/PRODUCT_VISION.md) — 产品演进愿景
