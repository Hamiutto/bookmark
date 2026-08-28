# 前端补全方案 · 空态与「我的知识」

> 状态：**方案已冻结，待实施**（2026-08-28）
> 关联决策：[DECISIONS.md](./DECISIONS.md) D20–D23
> 本文是本次前端补全的**唯一实施依据**，回答了「改什么、叫什么、空态怎么写、文件怎么动」。

## 1. 范围与边界

**本次做：**
- Dashboard 全空 onboarding + 各模块局部空态（D22）
- 头像菜单 → 「我的知识」个人中心页
- Dashboard 新增轻量「相关收藏」区块（D21 方案 B）
- 界面中文化（D20）

**本次不做：**
- 不还原 v0「AI Discovered Connections」（LLM 聚类 / embedding / 创建 Topic）—— D16 已砍，D21 确认走 B
- 不加「账户设置」（无对应能力）
- 不改数据库结构、不加 API 路由、不加依赖、不动既有 Layout
- 不把「我的知识」做成账号后台 / 数据 BI 面板
- 不伪造数据；数据不足显示占位，不硬凑图表

---

## 2. 中文化命名总表（D20）

原则：**通俗易懂优先**，其次是「收藏 / 阅读」的语感，不刻意文绉绉。

| 位置 | 现状 | 新名 |
|---|---|---|
| 产品名 | Athenaeum | **藏阅** |
| 侧栏 · 首页 | Dashboard | **阅览** |
| 侧栏 | All Bookmarks | 收藏 |
| 侧栏 | 待阅读 | 待读 |
| 侧栏 | Rediscover | 重新发现 |
| 侧栏 | Tags / Topics | 主题 |
| 侧栏区块标题 | Topics | 主题 |
| 侧栏底部 | 星标 | 星标（保留） |
| 统计卡 | Total Bookmarks | 收藏总数 |
| 统计卡 | 本周新增 / 待阅读 / 沉睡收藏 | 保留 |
| Dashboard 区块 | Recently Saved | 最近收藏 |
| Dashboard 区块 | Topic 分布 | 主题分布 |
| Dashboard 区块 | Rediscover · 重新发现 | 重新发现（去重英文） |
| Dashboard 区块（新增） | — | 相关收藏 |
| 个人中心 | — | 我的知识 |
| 详情页侧栏 | 它与什么有关 | 它与什么有关（保留） |

**两个词义约定：**
- **主题（Topic）**：AI 归纳的粗粒度词，统一译「主题」。
- **标签（Tag）**：用户手打/建议的细粒度词，仍叫「标签」。二者在中文下可清晰区分。

**定位文案（已定，原则是"收藏"作本体、"知识库"只当隐喻）：**
- Dashboard 副标题在下面 5 条中**按用户稳定分配一条**（用户 ID 哈希取模，纯函数；React 编译器 lint 禁止渲染内用 `Math.random`，故不做每次刷新随机）：
  1. 把值得回看的，收藏下来
  2. 收藏，然后重新读起
  3. 存下此刻想读的，留给以后的自己
  4. 把散落的网页，收成自己的空间
  5. 好内容，值得被好好收着
- 侧栏副标题 `知识库 · X 条` → 改为 `收藏 X 条`。

---

## 3. 空态矩阵（D22）

核心原则：**空态是同一页的另一种数据状态**，不是另起一页。分两类——

### 3.1 全空（0 收藏）：Dashboard 整页 onboarding

`bookmarks.length === 0` 时，`page.tsx` 走一条分支，渲染一个 `DashboardOnboarding` 组件，替代整页散块。内容三块：

1. **一句定位**：主标题 `把值得回头看的，留在这里`；副标题 `藏阅会抓取网页标题与正文，归档成 Markdown，之后随时回来重读。`
2. **放大的 QuickSave**：第一次使用的主行动入口。
3. **三步轻提示**：① 贴入一个网址 → ② 藏阅抓取正文 → ③ 之后随时回来重读。

不堆 Card，不用假数据。

### 3.2 局部空态（有数据但某模块为空）

| 模块 | 触发条件 | 空态文案 |
|---|---|---|
| 主题分布 | 有收藏但无 topic | `主题还在形成中——收藏多了，这里会浮现你的主题结构。` |
| 重新发现 | 有收藏但无沉睡 | `收藏一段时间后，这里会出现值得重读的内容。` |
| 相关收藏（Dashboard，新增） | 最近收藏无关联 | `继续收藏同类内容后，这里会提示与你最近收藏相关的内容。` |
| 相关收藏（详情页「它与什么有关」） | 单条无关联 | `暂时没有相关收藏，积累同类内容后会显示关联。` |
| 收藏列表 | 筛选/搜索无结果 | `没有找到匹配的收藏。` + **「清除筛选」按钮** |
| 收藏列表 | 真·0 收藏 | 引导首次收藏（区别于「筛选无结果」） |
| 主题页 | 无主题 / 无标签 | 复用 `ui/empty` 组件，文案 `还没有主题…` / `还没有标签…` |

**关键区分**：列表页要能分辨「本来就没数据」和「筛没了」两种，前者引导收藏、后者给清除筛选。

---

## 4. AI 关联走 B（D21）

- **不还原** v0「AI Discovered Connections」（那套是 LLM 聚类 + embedding + 确认创建 Topic，D16 已砍）。
- **Dashboard 新增「相关收藏」区块**：以**最近收藏的一条**为种子，复用 `getRelated`（[lib/bookmarks.ts](lib/bookmarks.ts) 同主题/共享标签/同域名规则），展示与之相关的收藏。
  - 零 LLM、零新表、零新 API（服务端组件直接调 `lib/data.ts`）。
  - 与「主题分布」不重复：主题分布是整体占比，这里是「具体的关联对」。
  - 实现细节：**以最近 3 条为种子**，逐条 `getRelated` 合并、去重；3 条全部无关联才显示空态（已定，不用最近 1 条——太容易空）。
- **详情页「它与什么有关」保留不动**（只优化空态文案）。

---

## 5. 「我的知识」页结构

路由：`app/(app)/knowledge/page.tsx`（服务端组件）。信息层级：

**顶部 · 概览**（克制，不占主空间）：头像 + 邮箱 + 加入时间 + 收藏总数 / 主题数 / 标签数。

**主要区 · 知识主题**：按 `topic` 统计，排名 + 占比 + 轻量条，复用 `toneForTopic` / `toneClass`。展示「我长期关注哪些东西」。

**次级区 · 收藏习惯 + 收藏轨迹**（门槛式）：
- 收藏习惯：最常收藏的网站（按 `site` 分组）+ 最常收藏的时段（按 `created_at` 小时分桶）。≥3 条即可成立。
- 收藏轨迹：topic × 时间趋势。**收藏数 < 8 或跨 < 3 天时显示占位**（`数据积累中，之后这里会呈现你关注主题的变化。`），不硬画折线。

**辅助区 · 待整理**（可点击）：无标签 / 无收藏原因 / 待阅读 / 沉睡，每行一条可点击，跳转预筛列表。

---

## 6. 头像菜单

[app-topbar.tsx](components/app-topbar.tsx) 下拉菜单调整为：
- **我的知识**（→ `/knowledge`）
- 分隔线
- **退出登录**
- （顶部保留 email 标签；不加「账户设置」）

---

## 7. 文件级实施清单

### 阶段一 · Empty State
| 动作 | 文件 |
|---|---|
| 新增 onboarding 视图 | `components/dashboard-onboarding.tsx`（新） |
| Dashboard 全空分支 | `app/(app)/page.tsx` |
| 主题分布空态（不再 `return null`） | `components/topic-distribution.tsx` |
| 重新发现空态文案 | `components/rediscover-strip.tsx` |
| 列表页「无数据 vs 无匹配」+ 清除筛选 | `components/bookmark-list-view.tsx`、`app/(app)/bookmarks/page.tsx`（加 `untagged`/`noreason` 筛选） |
| 主题页空态复用 | `app/(app)/topics/page.tsx` |
| 详情页相关收藏空态 | `components/bookmark-detail-reader.tsx` |

### 阶段二 · 头像菜单
| 动作 | 文件 |
|---|---|
| 加「我的知识」入口 | `components/app-topbar.tsx` |

### 阶段三 · 「我的知识」页
| 动作 | 文件 |
|---|---|
| 新增路由 | `app/(app)/knowledge/page.tsx`（新） |
| 新增数据聚合 | `lib/data.ts`（加 `getKnowledgeData`，用 `.count head` 查询算无标签/无笔记/常用站点/时段） |
| 新增组件（放 `components/knowledge/`） | `knowledge-overview` / `knowledge-topics` / `knowledge-habits` / `knowledge-trajectory` / `knowledge-housekeeping` |

### 阶段四 · 中文化（D20）
按第 2 节命名表，替换 `app-topbar.tsx` / `app-sidebar.tsx` / `stats-overview.tsx` / `topic-distribution.tsx` / `app/(app)/page.tsx` 中的英文标签。

### 阶段五 · 验证
`tsc` / `eslint` / `npm run build` / 浏览器跑「新账号空态 + 有数据态」。

---

## 8. 用到的真实字段

全部来自现有表，**无迁移**：`created_at`、`last_opened_at`、`open_count`、`topic`、`saved_reason`、`site_name`、`title`、`read_status`、`tags`；加入时间用 `user.created_at`（auth 层）。

---

## 9. 待办 / 开放点

- [x] 「相关收藏」Dashboard 区块种子策略 → **最近 3 条逐条 getRelated 合并去重**（已定）。
- [x] 定位文案 → **Dashboard 副标题 5 选 1、按用户稳定分配**（见第 2 节，已定）。
- [x] 无标签/无收藏原因筛选参数命名 → **`untagged` / `noreason`**（收藏列表新增的两个查询参数，已定）。
  - 说明：`待整理`区的「待阅读」「沉睡」无需新参数，复用现有 `status=unread` / `status=dormant`；仅「无标签」「无收藏原因」需新增。
