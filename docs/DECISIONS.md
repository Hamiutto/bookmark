# 工作留痕 · 决策与讨论记录

> 本文档记录「网址收藏夹」项目从零到一的设计讨论与关键决策，作为后续开发的底层参考。
> 它回答「**为什么这么做**」，具体「怎么做」见 [DESIGN.md](./DESIGN.md)。
> 每次决策变更或新增讨论，都在文末「更新日志」追加一条，保持可追溯。

## 1. 项目背景

- **性质**：应聘笔试题目，要求 7 天内交付，其中仅 2 天为整块可投入时间，其余为零散时间。
- **交付物（硬性要求）**：
  1. 可运行的完整包 + 一个**可访问的地址**；
  2. 一段演示（截图或录屏）；
  3. 代码仓库（含与 AI 协作的项目文件）。
- **原始题目二选一**：「网址收藏夹」Web 应用 / 浏览器插件。
- **更高目标**：不仅要跑通，还要「后续可迭代成一个完整的产品」。

## 2. 功能需求

1. 贴入网址即可收藏，自动抓取网页标题。
2. 提取网页正文，转成 Markdown 保存。
3. 支持分类/标签、关键词搜索、增删改。
4. 数据长期保存，关闭重开数据仍在。

## 3. 关键决策记录

| # | 决策点 | 结论 | 理由 | 状态 |
|---|---|---|---|---|
| D1 | 形态：Web 应用 vs 浏览器插件 | **Web 应用为主，插件作为二期** | Web 应用满足「可访问地址」「长期保存」「迭代成产品」三项硬约束；插件抓取更强但无 URL、存本地、难产品化 | 已定 |
| D2 | 架构 | Next.js(App Router)+TS+Tailwind+**Supabase(Postgres+Auth)**+Vercel | 主流全栈、类型安全、部署即得公网地址、迭代空间最大 | 已定 |
| D3 | 存储 | **Supabase Postgres（统一 Auth + DB）**，不用 SQLite / Prisma / Neon | serverless 文件系统是临时的、SQLite 会丢；Supabase 一个服务同时提供数据库与登录，少两个组件、少一套集成 | 已定 |
| D4 | 抓取策略 | 轻量 fetch + Readability + 降级兜底，不上代理池/Playwright | 复用 Amazon 项目思想：不强破反爬，抓不到就显式降级 + 人工兜底 | 已定 |
| D5 | 正文提取库 | jsdom + @mozilla/readability + turndown（备选 @extractus/article-extractor 更轻） | Readability 天生为任意网页正文设计；turndown 是 HTML→MD 事实标准 | 已定 |
| D6 | 兜底设计 | 非结构化「正文大框」+ 智能粘贴 + 三态编辑器 | 任意网站无稳定字段可拆，兜底收敛为「一段正文原样存 Markdown」 | 已定 |
| D7 | 数据组织 | 多标签（多对多） | 最灵活，标签可当分类用，满足「分类或打标签」 | 已定 |
| D8 | 抓取失败处理 | sourceStatus(complete/partial/manual/failed) + missingFields + 人工补充 | 把「抓取失败」从 bug 变成 UX 功能，不让 AI/系统编造 | 已定 |
| D9 | 用户登录 | Supabase 邮箱登录（注册/登录，**无需验证**）+ RLS 按用户隔离 | 公开 URL 无登录 = 所有人共享一个库，是隐私缺陷；「历史记录」语义要求用户身份；复用已有 Supabase 经验成本低 | 已定 |
| D10 | AI 摘要 / 自动标签 | **纳入 MVP，作「增强层」**：LLM（DeepSeek）生成摘要 + 建议标签，可降级，失败不阻塞收藏 | 收藏后快速唤起记忆、检索更高效，是差异化亮点；但引入外部依赖，故做成「失败也照常保存」 | 已定 |
| D11 | 收藏原因 | **新增 `saved_reason` 字段**（替代泛化 `note`），纳入搜索 | 用户收藏时补一句原因，方便日后随时查看唤起记忆，是可搜索的轻量增值 | 已定 |
| D12 | HTML 原文保存 | **MVP 不存**，只存 URL + Markdown + 元数据，预留扩展 | HTML 体积大、成本高；Markdown 已保留正文主体；确需「重新解析」时再加一个字段即可 | 已定 |
| D13 | Dashboard / 重新发现 | 首页加「数据面板」：统计卡（总数/本周新增/主题分布）+ 冷宫收藏横向滚动提示；表加 `last_opened_at` + `open_count` 字段 | 直击「收藏后不再打开」的真痛点，把堆积变成被看见；成本低、截图可展示 | 已定 |
| D14 | 相关收藏（轻量关联） | 详情页「相关收藏」= 同主题 ∨ 共享标签 ∨ 同域名，规则拼一句原因；**不做知识图谱** | 复用保存时的 AI 主题/标签，查询时零 LLM 调用、零延迟；图谱（embedding+pgvector）放二期 | 已定 |
| D15 | 阅读生命周期字段 | **纳入 MVP**：`starred` / `read_status` / `progress` / `reading_minutes` | v0 前端自带「星标 / 阅读状态 / 进度」设计，后端只加 4 个字段 + 1 个索引，成本低、让「收藏→读完」闭环更完整 | 已定 |
| D16 | AI 知识图谱（AiConnections） | **砍掉**，改用既有「相关收藏」 | 图谱需 embedding/pgvector，成本高且与 D14 重复；相关收藏已覆盖「发现关联」诉求 | 已定 |
| D17 | Topic.description 字段 | **砍掉** | topic 是粗粒度主题词（纯字符串）即可，无需描述；配色用 `toneForTopic` 哈希稳定映射 | 已定 |
| D18 | 多语言内容策略 | 原文（标题/正文/URL）**保留原语言不翻译**；AI 理解层统一中文（摘要 `ai_summary`、主题 `topic`）；标签建议中文为主、专有名词保留英文 | Postgres `text` 是 UTF-8，多语言/emoji 存储无碍；翻译全文贵且失真，原文可回溯；`topic` 归一成中文后，跨语言「相关收藏」天然成立；唯一缺口是跨语言搜索（现状 `ilike` 子串匹配），留 Phase 3 pgvector | 已定（标签 prompt 待微调一行） |
| D19 | URL 类型嗅探 | 保存前按 URL 扩展名（.mp4/.jpg/.pdf 等）预判非文本目标，命中则跳过抓取正文、直接 `manual` 模式 | 把「非文本链接等 9s 才发现抓不到」变成「秒判、进手动补充」；改动小，体验更干脆 | 待定（建议做） |
| D20 | 界面中文化与命名 | 产品名「藏阅」、Dashboard 导航「阅览」，其余标签按「收藏/阅读」语感中文化（映射表见 [FRONTEND_COMPLETION.md](./FRONTEND_COMPLETION.md)） | 英文标签（Athenaeum/Dashboard/Rediscover 等）对中文用户不友好；中文化是文案替换非重设计；原则「通俗易懂优先」 | 已定 |
| D21 | AI 关联落地方式 | 不还原 v0「AiConnections」，走方案 B：Dashboard 增加轻量「相关收藏」区块，复用 getRelated 规则（同主题/共享标签/同域名），零 LLM、零新表；详情页「它与什么有关」保留 | v0 版需 LLM 聚类 + embedding，与 D16 冲突且 7 天做不完；规则版零成本，覆盖「发现关联」诉求 | 已定 |
| D22 | 空态策略 | 区分「全空（0 收藏）→ 整页 onboarding」与「局部空态（有数据但某模块空）→ 各模块单独占位文案」两类；不伪造数据、数据不足显示「积累中」占位 | 避免把 Dashboard 做成「全 0 + 大量空白」的未完成页；空态是同一页的另一种数据状态 | 已定 |
| D23 | 定位收着 | 「知识库」只作隐喻/愿景，产品本体与叙事统一用「收藏」；避免「兴趣画像/人格/知识结构」等重词 | 控制定位漂移风险：功能未越界，但叙事往「知识库」滑会让收藏夹变味 | 已定 |

## 4. 已明确的核心思想

- **采集与存储分离**：插件是更好的采集器，Web 端是更好的存储/展示端；成熟产品（Pocket、Raindrop、Instapaper）都是两者并存。本期先做 Web 端，插件作二期升级。
- **抓取不求完美，求可控**：主路径覆盖 70%~80% 页面；边界场景（JS 站 / 登录墙 / 反爬）用降级 + 人工兜底收口，不硬刚。
- **收藏永不失败**：兜底的最低保证是「URL + 标题」也能存，正文抓不到不阻塞收藏。
- **抓取结果与手动输入走同一条存储路径**：三态编辑器（complete/partial/failed）统一呈现，partial 时预填充已抓到的部分，用户续写而非从零开始。
- **身份即数据边界**：登录后所有收藏按 `user_id` 隔离，RLS 在数据库层兜底安全，不靠应用层手动过滤。
- **AI 是增强，不是前提**：AI 摘要/自动标签只负责「锦上添花」，LLM 失败或未配置 key 时收藏照常落库；绝不因 AI 而阻塞「收藏永不失败」。
- **关联在保存时算好，查询时零成本**：AI 在保存时产出「主题 + 标签」并落库，查看时「相关收藏」靠规则拼装（同主题/同标签/同域名），不再调 LLM，绕开 embedding 重装备。
- **心意闭环**：收藏 → AI 理解（摘要/标签/主题）→ 面板看见（Dashboard + 冷宫重新发现）→ 关联发现（相关收藏）。全部可降级、可展示，回答「收藏不该变成堆积的无用内容」。

## 5. 风险与边界

| 风险 | 说明 | 对策 |
|---|---|---|
| serverless 抓取被拦 | 部分站点反爬 / Cloudflare / JS 不渲染 | 超时 + 降级；二期用插件或 Playwright 解决 |
| jsdom 冷启动偏慢 | Vercel Node 运行时体积较大 | API 路由用 `runtime='nodejs'`；备选 article-extractor 更轻 |
| 粘贴格式损失 | 表格 / 图片 / 多栏排版无法完美还原 | sanitize + turndown 清洗；可编辑可预览兜底 |
| Supabase 免费档闲置暂停 | 长时间不活动项目会暂停 | 笔试评审周期内无影响；README 提示，必要时升付费 |

## 6. 已关闭的待办 / 开放问题

- [x] 手动粘贴正文兜底 → **已定，纳入 MVP**（D6/D8：正文大框 + 智能粘贴 + 三态编辑器）
- [x] AI 摘要 / 自动打标签 → **已定，纳入 MVP 作增强层**（D10：DeepSeek 生成摘要 + 建议标签，可降级）
- [x] 是否保存 HTML 原文 → **已定，MVP 不存**（D12：只存 URL + Markdown + 元数据，预留扩展）

## 7. 未来演进愿景（参考）

详见 [PRODUCT_VISION.md](./PRODUCT_VISION.md)（与 ChatGPT 共同产出的产品扩展思路）。核心演进路径：

> **Smart Bookmark → Knowledge Library → Personal Knowledge Base → Personal Knowledge Assistant**

- Phase 1：保存 + Markdown + 标签 + 搜索（本期）
- Phase 2：AI 摘要/标签/主题 + Dashboard + 重新发现 + 相关收藏（本期已含轻量版）
- Phase 3：语义搜索 + 内容聚类 + 知识网络（embedding + pgvector）
- Phase 4：知识助手（基于个人收藏的对话问答）

本文档只落地 Phase 1 + Phase 2 的轻量部分；Phase 3/4 一律挂起，不挤占笔试工期。

## 8. 更新日志

| 日期 | 变更 |
|---|---|
| 2026-08-27 | 初始讨论：形态（D1）、架构（D2/D3）、抓取策略（D4/D5）、兜底设计（D6）、数据组织（D7）、失败处理（D8）达成一致 |
| 2026-08-27 | 新增 D9 用户登录；D2/D3 改为 Supabase 统一 Auth+DB（替代 Prisma/Neon）；数据模型加 user_id + RLS；登录纳入 MVP |
| 2026-08-27 | 新增 D10（AI 摘要/自动标签作增强层）、D11（收藏原因 saved_reason）、D12（不存 HTML 原文）；关闭三条待办 |
| 2026-08-27 | 新增 D13（Dashboard/重新发现）、D14（相关收藏轻量关联）；引入 PRODUCT_VISION.md 未来演进愿景；数据模型加 topic、last_opened_at、open_count |
| 2026-08-28 | 后端开发完成：抓取链路 / 质量评分 / AI 增强 / API 路由 / 登录 session 全部实现，`next build` 零警告通过；middleware→proxy 迁移（Next 16 弃用约定）；补 README、改包名 bookmark-app、修 .gitignore |
| 2026-08-28 | 前端集成完成：v0 设计（design tokens + shadcn/base-ui 原语 + 组件）全部接入，`next build` 通过；新增 D15（①做阅读生命周期）、D16（②砍 AiConnections）、D17（③砍 Topic.description）；落地 migration 0002、lib/data.ts、lib/ui-types.ts、lib/api.ts、login/auth-callback、theme-provider；zip/ 加入 tsconfig exclude |
| 2026-08-28 | 新增 D18（多语言内容策略：原文保留 + AI 层中文）、D19（URL 类型嗅探，待定）；确认非文本/反爬网址走「显式降级 + 人工兜底」而非报错；`.npmrc` 移出 git 追踪（国内镜像仅本地用，Vercel 用官方 registry） |
| 2026-08-28 | 前端补全讨论定案：新增 D20（中文化/命名）、D21（AI 关联走 B）、D22（空态策略）、D23（定位收着）；产出 [FRONTEND_COMPLETION.md](./FRONTEND_COMPLETION.md) 修改方案，待实施 |
| 2026-08-28 | 前端补全已实施：空态矩阵、我的知识页、相关收藏、中文化全部落地，`next build` 通过；修复用户反馈 I6（收藏后跳转阅读页）、I7（侧栏计数经 `router.refresh` 同步）、I8（防重复收藏：客户端锁 + API 查重/23505 兜底 + migration 0003 唯一约束） |
