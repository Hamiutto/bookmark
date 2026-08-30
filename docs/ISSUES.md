# 开发调整问题日志（Issue Log）

> 本文件记录开发过程中反馈的问题、排查出的原因与修改方案，作为可追溯的迭代记录。
> 它回答「**遇到了什么问题、为什么、怎么改**」，与 [DECISIONS.md](./DECISIONS.md)（为什么这么做）、[DESIGN.md](./DESIGN.md)（具体怎么做）互补。
> 每次新增问题按文末模板追加；问题从「待修复」流转到「已修复」时，同步更新其「状态」与「修复说明」。

## 图例

- **状态**：待修复 / 已修复 / 待定（需先确认需求）
- **类型**：功能缺陷（代码 bug）/ 需求缺口（功能缺失或需补）/ 环境配置（构建、密钥、命名等）

---

## I1 · 注册后一点击就直接登录

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | [app/login/page.tsx](../app/login/page.tsx) |

**反馈问题**：注册账号时，点击「注册」后没有停留在注册/登录流程，而是直接登录进入首页。

**问题原因**：Supabase 关闭「Confirm email（邮箱验证）」后，`signUp()` 会**立即返回 session**（`data.session` 有值）。而当前代码在注册成功后走到底部的 `router.push('/')`，于是被直接登入。见 [app/login/page.tsx:56-62](../app/login/page.tsx#L56-L62)。

**修改方案**：注册成功后不再 `router.push('/')`，改为切回登录态 —— `setMode('signin')`、保留邮箱、清空密码、提示「注册成功，请登录」。若需严格「注册 ≠ 登录」，可在 signup 成功后补一句 `supabase.auth.signOut()` 清掉临时 session（邮箱验证关闭时 signUp 会建一个 session cookie）。

**修复说明**：已实现。注册成功后若返回了 session 则先 `signOut()` 清掉临时会话，再切回登录态、预填邮箱、提示成功；若未返回 session（邮箱验证开启时）则提示「请查收确认邮件后登录」。

---

## I2 · 注册缺「确认密码 + 密码复杂度校验」

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 需求缺口 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | [app/login/page.tsx](../app/login/page.tsx) |

**反馈问题**：
1. 注册界面需有二次密码确认（输入一次后再输一次相同密码）；
2. 密码须满足：长度 ≥ 8 位，且同时包含大写字母、小写字母、数字、特殊符号；
3. 两次密码一致才允许注册；
4. 注册成功后跳转到登录界面，且账号自动填入登录框。

**问题原因**：当前 [app/login/page.tsx](../app/login/page.tsx) 只有一个密码输入框（`minLength={6}`），无确认密码、无复杂度校验；注册成功后直接登录（见 I1）。

**修改方案**（均在 `app/login/page.tsx`）：
1. 新增 `confirmPassword` 状态 + 一个「确认密码」输入框（仅注册模式显示）。
2. 提交前用正则做前端校验：`/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/`，不通过则拦截并提示，不发请求。
3. 两次密码不一致时拦截并提示。
4. `signUp` 成功后（无论是否返回 session）：`setMode('signin')`、保留 `email`、清空 password/confirm、提示成功，不跳首页。
5. 同步更新 `translateError` 中「密码至少需要 6 位」的文案（复杂度现改为前端强制，Supabase 默认仅校验 ≥6 位）。

**修复说明**：已实现。新增 `validatePassword`（逐条校验长度/大小写/数字/特殊符号）+ `confirmPassword` 输入框，提交前校验；密码框下方用 `FieldDescription` 给出复杂度提示。复杂度校验由前端逐条判断、按需给出明确提示（未采用单条正则，便于分别提示缺哪类字符）。

---

## I3 · 待阅读 / Rediscover 点击后 URL 变了但界面不变（Base UI 报错）

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | 见下 |

**反馈问题**：点击侧边栏「待阅读」「Rediscover」，地址栏变成 `/bookmarks?status=unread` / `/bookmarks?status=dormant`，但界面仍停留在「All Bookmarks」；右下角同时弹出 Base UI 报错：

> Base UI: A component that acts as a button expected a native `<button>` because the `nativeButton` prop is true. Rendering a non-`<button>` removes native button semantics…

**问题原因**：`Button`（`@base-ui/react/button`）默认 `nativeButton=true`，要求渲染成原生 `<button>`；但筛选 chips 用了 `render={<Link />}`（Link 渲染成 `<a>`），语义冲突，dev 下直接抛错。点击「待阅读」触发客户端重绘 `BookmarkListView` 时，渲染到那排筛选按钮就抛错，React 无法提交新界面，于是界面停在旧内容、URL 却已变化。报错点：[components/bookmark-list-view.tsx:138](../components/bookmark-list-view.tsx#L138)。

**修改方案**：给以下 4 处「`render={<Link/>}` 的 `Button`」统一补 `nativeButton={false}`（对照 [app-topbar.tsx:61](../components/app-topbar.tsx#L61)、[rediscover-strip.tsx:148](../components/rediscover-strip.tsx#L148) 的已有正确写法）：

| 文件 | 位置 | 作用 |
|---|---|---|
| [components/bookmark-list-view.tsx:138](../components/bookmark-list-view.tsx#L138) | 筛选 chips | 本次报错处，导致待阅读/Rediscover 打不开 |
| [components/bookmark-detail-reader.tsx:238](../components/bookmark-detail-reader.tsx#L238) | 详情页「返回」 | 同类隐患 |
| [components/bookmark-detail-reader.tsx:255](../components/bookmark-detail-reader.tsx#L255) | 详情页「编辑」 | 同类隐患 |
| [components/bookmark-edit-form.tsx:86](../components/bookmark-edit-form.tsx#L86) | 编辑页「返回」 | 同类隐患 |
| [components/app-topbar.tsx:68](../components/app-topbar.tsx#L68) | 顶栏头像下拉触发 | 后续全量扫描补出（render Avatar） |
| [app/(app)/page.tsx:86](../app/(app)/page.tsx#L86) | Dashboard「查看全部收藏」按钮 | 后续全量扫描补出（render Link） |

**修复说明**：已修复。首批 4 处补 `nativeButton={false}` 后，又全量扫出 2 处同类（顶栏 `DropdownMenuTrigger` render Avatar、Dashboard「查看全部收藏」Button render Link），一并补齐，共 6 处；`npx tsc --noEmit` 类型检查通过。内部 UI 组件（`dialog.tsx` 的 `Close` render `<Button>`、`select.tsx` 的 `Icon`/`ItemIndicator`）渲染的是原生 button 或非交互元素，无需处理。

---

## I4 · 「个人页面」无法打开（实为功能缺失，非 bug）

| 字段 | 内容 |
|---|---|
| 状态 | 待定（需先确认需求） |
| 类型 | 需求缺口 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | 无（尚未实现） |

**反馈问题**：期望有「个人页面」，但打不开。

**问题原因**：集成后的代码里**没有「个人页面」这个路由，也没有对应入口**。v0 原设计里只有一个「设置」占位项（href 写的是 `/bookmarks`，本来就没做真实页面），集成时被移除。

**修改方案**：待定。需先确认「个人页面」要承载什么内容（改邮箱 / 改密码 / 数据统计 / 数据导出 / 退出登录等），再规划页面与路由。

---

## I5 · 顶栏头像下拉点击报错（MenuGroupContext 缺失）

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | [components/app-topbar.tsx](../components/app-topbar.tsx)、[components/ui/dropdown-menu.tsx](../components/ui/dropdown-menu.tsx) |

**反馈问题**：点击顶栏头像后报错：

> Base UI: MenuGroupContext is missing. Menu group parts must be used within `<Menu.Group>` or `<Menu.RadioGroup>`.

**问题原因**：`DropdownMenuLabel` 由 `MenuPrimitive.GroupLabel` 实现（[dropdown-menu.tsx:56-75](../components/ui/dropdown-menu.tsx#L56-L75)），Base UI 要求它必须位于 `<Menu.Group>` / `<Menu.RadioGroup>` 内部（依赖 `MenuGroupContext`）。顶栏头像下拉里把 `DropdownMenuLabel`（邮箱）直接放在 `DropdownMenuContent` 内，未包 `DropdownMenuGroup`（[app-topbar.tsx:79](../components/app-topbar.tsx#L79)）。这是与 I3（`nativeButton`）**不同的一类** Base UI 上下文约束问题。全项目仅此一处用到 `DropdownMenuLabel`，故影响面唯一。

**修改方案**：给邮箱 `DropdownMenuLabel` 外层包一个 `DropdownMenuGroup`（`MenuPrimitive.Group`，纯上下文容器、无样式，不影响视觉）。

**修复说明**：已实现。导入 `DropdownMenuGroup` 并包裹邮箱标签，`DropdownMenuSeparator` 与 `DropdownMenuItem` 保持原样（二者直接在 Popup 层级使用是合法的，无需 Group）。

---

## I6 · 快速收藏后不跳转到阅读页

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | [components/quick-save.tsx](../components/quick-save.tsx) |

**反馈问题**：在「阅览」主页粘贴链接点「收藏」，弹窗提示「已收藏，AI 已生成摘要并匹配了标签」，但不会跳转到阅读页，看不到抓取到的正文；希望收藏后直接进入阅读界面（与「手动添加」一致）。

**问题原因**：[components/quick-save.tsx](../components/quick-save.tsx) 的 `submit()` 成功后只 `setPhase('done')` + 弹 toast，没有 `router.push`；而 [app/(app)/new/page.tsx:42-43](../app/(app)/new/page.tsx#L42-L43) 收藏后会 `router.push('/bookmarks/{id}')` + `router.refresh()`，两处行为不一致。

**修改方案**：
1. `submit()` 成功后跳转 `/bookmarks/{id}`（用 `res.bookmark.id`）。
2. 同时 `router.refresh()` 同步侧栏计数（见 I7）。
3. 跳走后原来留在原地的「撤销」按钮会失效——改用 toast 挂「撤销」动作（点击则删除并退回，几秒不点则消失），保留一键反悔。

**修复说明**：已实现。`submit()` 成功后 `router.push('/bookmarks/{id}')` + `router.refresh()`；「撤销」改由 toast 动作承载，点击删除该条并退回阅览页。

---

## I7 · 侧栏「收藏 / 待读」计数快速收藏后不同步

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | [components/quick-save.tsx](../components/quick-save.tsx)、[app/(app)/layout.tsx](../app/(app)/layout.tsx) |

**反馈问题**：快速收藏后，左侧栏的「收藏 / 待读」计数不更新；点进「收藏」页能看到新增的数据，但侧栏计数仍是旧值；回到「阅览」页整体统计已是新值，侧栏依旧旧值。而「手动添加」收藏后计数会正确 +1。

**问题原因**：侧栏计数来自 [app/(app)/layout.tsx:9](../app/(app)/layout.tsx#L9) 这个**服务端组件**在整页加载时调用 `getStats()` 的结果，作为 prop 传给 `AppShell → AppSidebar`。在 Next.js App Router 里，**共享 layout 在客户端路由切换时被保留、不重新渲染**，所以 layout 里的 `stats` 不会随路由切换刷新；唯一能强制它重新取数的机制是 `router.refresh()`（或整页刷新）。本项目 [app/(app)/new/page.tsx:43](../app/(app)/new/page.tsx#L43)、[components/bookmark-detail-reader.tsx:224](../components/bookmark-detail-reader.tsx#L224)、[components/bookmark-edit-form.tsx:65](../components/bookmark-edit-form.tsx#L65) 都已调用 `router.refresh()`，唯独 [components/quick-save.tsx](../components/quick-save.tsx) 的 `submit()`（保存）与 `undo()`（撤销删除）没调，于是侧栏计数停滞。「手动添加」能同步，靠的是它那句 `router.refresh()`，**而非「跳转」本身**。

**修改方案**：
1. `quick-save.tsx` 的 `submit()` 成功后、`undo()` 删除后，各补一次 `router.refresh()`。
2. 同类隐患（本次暂不处理，需先重构）：`bookmark-detail-reader.tsx` 的 `patch()`（标星 / 标记已读 / 存笔记）也未 `router.refresh()`，会导致「待读」计数在标记已读后不同步。但不能简单补 `router.refresh()`——详情页的服务端组件每次渲染都会调用 `getBookmark` → `bump_open_count`（打点打开次数 / 更新 `last_opened_at`），补上会让每次编辑都误增 `open_count`、扰乱「重新发现」的沉睡判定。正确做法是先把 `bump_open_count` 从 `getBookmark` 拆出来（改为客户端首次打开时打点），再在 `patch()` 里补 `router.refresh()`。
3. 若后续数据交互变多，可把侧栏计数改成客户端态 + 统一失效（SWR/TanStack Query 或 context）；当前维持「服务端组件取数 + `router.refresh()` 兜底」即可。

**修复说明**：已实现（收藏侧）。`quick-save.tsx` 的 `submit()` 成功后、撤销删除后各补 `router.refresh()`，侧栏计数实时同步。标记已读侧的 `patch()` 仍缺同步，需先重构 `bump_open_count`（见「修改方案」第 2 点），留待后续。

---

## I8 · 快速收藏可重复点击导致同一篇重复入库

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-28 |
| 涉及文件 | [components/quick-save.tsx](../components/quick-save.tsx)、[app/api/bookmarks/route.ts](../app/api/bookmarks/route.ts) |

**反馈问题**：收藏后没有跳转，用户连续点击三次「收藏」，刷新后发现同一篇文章被收藏了三次。

**问题原因**：两层——
1. **客户端**：`submit()` 守卫 `if (!value.trim() || phase === 'fetching') return` 只挡 `fetching`、不挡 `done`；按钮 `disabled={!value.trim() || busy}`（`busy = phase === 'fetching'`），成功后 `phase='done'` 按钮重新可点，再次点击会再次提交（[quick-save.tsx:32、60、89](../components/quick-save.tsx#L32)）。
2. **服务端**：[app/api/bookmarks/route.ts:128](../app/api/bookmarks/route.ts#L128) 直接 `.insert()`，**无去重、无 `(user_id, url)` 唯一约束、无 upsert**，三次请求各插一条。

**修改方案**（三层，缺一不可）：
1. **客户端锁死**：`submit()` 改为 `phase !== 'idle'` 就 return（`fetching`、`done` 都挡），成功后清空输入框；配合 I6 的跳转，连点窗口自然关闭。
2. **数据库唯一约束**：给 `bookmarks` 加 `(user_id, url)` 唯一索引作为最终兜底，防跨标签页 / 并发 / 刷新造成的重复。
3. **API 去重语义**：POST 先按 `canonical_url`（有则）否则 `url` 查重，已存在则返回已有条目（附 `existing: true`）而非再插；并 catch 唯一冲突（Postgres 23505）兜底竞态。
   - 注：「同一篇」可能经不同 URL 进入（utm 参数、http/https、尾斜杠），建议用 `canonical_url` 优先 + url 归一化（去 `utm_*`、fragment、尾斜杠）来识别。

**修复说明**：已实现。客户端 `submit()` 改为非 `idle` 即 return；服务端 POST 增加「预查 url → 抓取后按 canonical/final 查重 → 23505 唯一冲突兜底」，重复时返回 `existing: true`；新增迁移 `0003_dedupe.sql`（清理历史重复 + `(user_id, url)` 唯一约束）。

**补充说明（2026-08-29）**：用户确认已在 Supabase SQL Editor 成功执行 `0003_dedupe.sql`，数据库最终兜底已闭环；README / DESIGN 已同步 0003 初始化步骤。

---

## I9 · 标记已读后侧栏「待读」计数不同步

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [lib/data.ts](../lib/data.ts)、[app/api/bookmarks/[id]/route.ts](../app/api/bookmarks/%5Bid%5D/route.ts)、[app/api/bookmarks/[id]/open/route.ts](../app/api/bookmarks/%5Bid%5D/open/route.ts)、[components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[lib/api.ts](../lib/api.ts) |

**反馈问题**：在详情页把收藏标记为「已读完」后，左侧栏「待读」计数不会同步变化，需要手动刷新页面才更新。

**问题原因**：侧栏计数来自 `app/(app)/layout.tsx` 的服务端 `getStats()`，客户端 PATCH 阅读状态后不会自动刷新共享 layout。此前不能直接在详情页 `patch()` 后补 `router.refresh()`，因为 `getBookmark()` 与详情 GET API 在读取详情时顺手调用 `bump_open_count`，刷新会误增 `open_count` 并改写 `last_opened_at`。

**修改方案**：
1. 从 `lib/data.ts#getBookmark()` 与 `app/api/bookmarks/[id]/route.ts#GET` 移除打开打点，让详情读取只读数据。
2. 新增 `POST /api/bookmarks/[id]/open`，由详情页客户端首次进入时单独调用 `bump_open_count`。
3. 在详情页 `patch()` 成功后调用 `router.refresh()`，刷新共享 layout 的侧栏计数。
4. 用 `sessionStorage` 做 5 秒短窗口保护，避免 `router.refresh()` 后客户端重挂载导致重复打开打点。

**修复说明**：已实现。标记已读、星标、保存笔记等详情页 PATCH 成功后都会刷新 layout 计数；打开打点已从详情读取链路拆出，编辑页读取详情不再误增打开次数。

---

## I10 · 反爬 / 广告页被当正文保存，图片 Markdown 显示不友好

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [lib/quality.ts](../lib/quality.ts)、[lib/markdown.ts](../lib/markdown.ts)、[lib/extract.ts](../lib/extract.ts)、[app/api/bookmarks/route.ts](../app/api/bookmarks/route.ts)、[components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[components/quick-save.tsx](../components/quick-save.tsx) |

**反馈问题**：机器之心、火山引擎等页面明显触发反爬或安全检测，但抓取结果仍被保存为正文，甚至混入机器之心数据服务广告；人人都是产品经理等正常文章里，图片位置以 Markdown 图片链接文本显示，阅读体验不佳。

**问题原因**：质量评分只识别少量 captcha/login/Cloudflare 关键词，未覆盖中文安全检测、火山引擎检测页、机器之心广告页等强信号；POST 创建时只要 fetch/Readability 返回了内容，就可能把不可靠正文落库并交给 AI 生成摘要和主题。阅读器的轻量 Markdown 渲染器也没有处理 `![](https://...)` 图片语法。

**修改方案**：
1. 扩展 `lib/quality.ts` 的拦截关键词，覆盖中文安全检测、火山引擎检测页、机器之心数据服务广告等强信号。
2. 质量评分命中 `failed` 时设置 `fetchError`，创建接口丢弃不可靠正文/摘要/描述，且跳过 AI 生成，避免脏内容污染摘要、主题和标签。
3. 在 `lib/markdown.ts` 增加抓取 Markdown 清洗，移除 `data:image` 内联 base64 图片，避免保存巨大噪声。
4. 在详情阅读器中支持渲染远程 Markdown 图片；`data:image` 不渲染，保持页面可读。
5. 快速收藏遇到降级时显示「已收藏，但正文需要补充」，不再误提示 AI 已生成摘要与主题。

**修复说明**：已实现。反爬/安全检测/广告页会显式降级为手动补全；不可靠内容不再进入 AI 增强链路。正常远程图片会在阅读模式显示，内联 base64 图片会被清理或跳过。

---

## I11 · 英文网站也会反爬或只提取到正文开头

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [lib/extract.ts](../lib/extract.ts)、[lib/quality.ts](../lib/quality.ts)、[lib/ui-types.ts](../lib/ui-types.ts)、[lib/data.ts](../lib/data.ts)、[components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[components/bookmark-card.tsx](../components/bookmark-card.tsx)、[components/bookmark-edit-form.tsx](../components/bookmark-edit-form.tsx) |

**反馈问题**：用英文网站测试时也会遇到安全检测 / 反爬，且部分页面不是完全被拦截，而是只提取到了正文开头，界面看起来像已经正常保存。

**问题原因**：抓取链路过度依赖 Readability 单一路径；当 Readability 对文档站、技术站或特殊页面结构判断保守时，只会返回开头少量段落。质量评分也主要看是否有正文和少量中英文拦截关键词，缺少英文安全检测词与“正文不完整”的判断。UI 层没有拿到 `source_status`，因此列表和详情无法区分 complete / partial / failed。

**修改方案**：
1. 在 `lib/extract.ts` 中保留 Readability 主路径，并增加 DOM fallback：从 `article`、`main`、`[role=main]`、`.main-page-content`、`.markdown-body`、`.entry-content` 等常见正文容器中清理噪声、打分并选取更完整候选。
2. 当 fallback 文本显著长于 Readability 结果时，改用 fallback 内容转 Markdown。
3. 扩展 `lib/quality.ts`：增加英文安全检测 / 人机验证 / JS 开启提示等关键词；正文过短或结构不足时标记 `partial`，而不是伪装成完整。
4. UI 类型增加 `sourceStatus` / `missingFields`，列表卡片显示「部分提取」/「需补充」标识。
5. 详情页对 `partial`/`failed` 显示补全工作流，提供「补充正文」与「打开原文」入口。
6. 编辑页正文框支持 `text/html` 智能粘贴，用户从原网页复制正文后可自动清洗成 Markdown。

**修复说明**：已实现。服务端抓取现在会在 Readability 结果不足时尝试 DOM fallback；英文安全检测和正文不完整会进入质量评分；前端可见 source 状态并提供补全入口。后续仍需用真实热门中英文样例做回归，继续补充站点特征。

---

## I12 · 降级标题与收藏管理/阅读操作仍不够顺手

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 需求缺口 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [lib/title.ts](../lib/title.ts)、[lib/extract.ts](../lib/extract.ts)、[app/api/bookmarks/route.ts](../app/api/bookmarks/route.ts)、[lib/data.ts](../lib/data.ts)、[components/bookmark-card.tsx](../components/bookmark-card.tsx)、[components/bookmark-list-view.tsx](../components/bookmark-list-view.tsx)、[components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[components/app-shell.tsx](../components/app-shell.tsx)、[components/app-sidebar.tsx](../components/app-sidebar.tsx) |

**反馈问题**：
1. 反爬或正文抓取失败时，收藏标题经常显示为原网址，列表可识别性差。
2. 收藏主页面不能直接删除，必须进入详情页。
3. 详情页「原文」Markdown 没有一键复制或下载。
4. 桌面侧边栏希望固定且可折叠，折叠后中间内容仍保持视觉居中。
5. 详情页阅读时希望只有中间正文滚动，左侧导航/右侧笔记状态区域固定，方便边读边记。

**问题原因**：创建接口此前把标题保留策略和正文质量绑定，`blocked` 时会丢弃标题，UI 再回退到完整 URL；列表项整卡/整行都是 `<Link>`，没有给删除按钮预留独立交互区域；详情页原文 tab 只有只读 `<pre>`；外壳没有统一内容居中轨道，侧栏也没有折叠状态；详情页桌面端跟随页面整体滚动，右侧笔记会随正文一起离开视口。

**修改方案**：
1. 新增 `lib/title.ts`，统一提供可信标题清洗、反爬/验证页标题过滤、`域名 · slug` 友好兜底。
2. `extractContent()` 标题提取扩展为 meta / JSON-LD / h1 / title 多来源；POST 创建时即使正文 failed/blocked，也保存可信标题或友好兜底。
3. `toUiBookmark()` / 相关收藏映射也用同一套标题兜底，修复历史无标题记录的显示。
4. `BookmarkCard` / `BookmarkRow` 改为内容区链接 + 操作区删除按钮，`BookmarkListView` 调用 DELETE 后 `router.refresh()` 同步列表与侧栏统计。
5. 详情页「原文」tab 增加复制到剪贴板与下载 `.md`。
6. `AppShell` 增加统一内容宽度与居中；桌面 `AppSidebar` 固定在视口内并支持折叠，本地记忆偏好。
7. 详情页桌面端固定在视口高度内，阅读/原文区域独立滚动，右侧状态、笔记、相关收藏栏保持可见。

**修复说明**：已实现。标题与正文质量已解耦；列表和网格视图均支持外部直接删除；详情原文支持复制/下载；桌面侧栏可折叠且固定，详情页改为中间阅读区独立滚动。

---

## I13 · 详情页滚动模型过窄，右栏弹性不足，强反爬标题仍误判

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[components/app-sidebar.tsx](../components/app-sidebar.tsx)、[lib/title.ts](../lib/title.ts)、[lib/extract.ts](../lib/extract.ts)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md) |

**反馈问题**：
1. 详情页只让「阅读」内容框滚动，阅读空间太小；期望中间整个内容区像普通浏览器页面一样滚动，标题不需要固定。
2. 右侧笔记栏不能定死；笔记内容多时会挤压「它与什么有关」，导致相关收藏难以查看。
3. 左侧主导航应在首页、收藏页、详情页等所有页面长期固定，而不是页面滚动时出现视觉错位。
4. 机器之心、火山引擎等高反爬链接仍会提取到错误标题，例如机器之心数据服务广告标题。

**问题原因**：上一版详情页使用 `lg:h-[calc(...)]` 与 `overflow-hidden` 锁住整页高度，再只给 tab 内容 `overflow-y-auto`，导致中间阅读区被压成局部滚动框。右侧栏也被固定高度与内部 flex 压缩影响，笔记框变高时会挤压相关收藏。左侧主导航虽有 sticky，但仍参与普通 flex 布局，长页面滚动时视觉稳定性不如 fixed。标题清洗只覆盖通用验证页词，未覆盖机器之心数据服务广告、火山引擎安全验证等站点级坏标题，也允许过短 slug 作为标题兜底。

**修改方案**：
1. 详情页移除中间容器固定高度与 tab 内部滚动，恢复中间整块自然页面滚动。
2. 右侧栏改为桌面端 `sticky top-20`，设置 `max-height` 与 `overflow-y-auto`；笔记框设置 `max-height`，内容过多时右栏自身滚动，不再挤坏相关收藏。
3. 左侧主导航改为 `fixed inset-y-0 left-0`，并由 `AppSidebar` 额外渲染同宽占位元素，兼容展开/折叠宽度变化。
4. 标题规则增加站点级坏标题过滤：机器之心数据服务广告、火山引擎验证/检测/拦截类标题判为不可信；URL slug 过短或纯数字时不再作为标题，退回 `站点名/域名 · 标题待补充`。

**修复说明**：已实现。详情页中间内容恢复自然滚动；右侧栏 sticky 且可内部滚动；左侧主导航全局 fixed 并保留布局占位；强反爬站点的错误广告/验证标题会被过滤，短 slug 不再污染标题显示。

---

## I14 · 详情页右侧栏内部滚动导致内容显示不全

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md) |

**反馈问题**：详情页右侧栏被固定高度限制，阅读状态卡片底部、保存笔记按钮或相关收藏列表可能被裁切；用户期望右侧整体高度不要定死，而是随着笔记和相关收藏数量自然增高。

**问题原因**：I13 的修复把右侧栏改成 `sticky + max-height + overflow-y-auto`。这能防止右侧撑爆视口，但在当前界面里会形成一个不明显的小滚动容器，卡片底部和按钮容易处在裁切边缘，视觉上像内容没显示完整。笔记框也带 `max-height`，和“可持续扩展”的预期不一致。

**修改方案**：
1. 保留右侧栏桌面端 `sticky top-20`，但移除 `max-height` 与 `overflow-y-auto`。
2. 移除笔记 textarea 的 `max-height`，只保留合理 `min-height`。
3. 让右侧栏与中间正文共同参与页面主滚动，笔记和相关收藏增多时页面整体自然变长。

**修复说明**：已实现。右侧栏不再定死高度，也不再生成内部滚动条；笔记和相关收藏会自然撑开页面。

---

## I15 · 右侧栏自然展开后，长文后半段无法随手记笔记

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 需求缺口 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md) |

**反馈问题**：右侧栏自然展开后，阅读到文章后半段时右侧笔记区域会随页面滚到上方，无法继续边读边记。用户期望右侧高度可以自然扩展，但核心笔记能力又要一直看得到。

**问题原因**：把整个右侧栏作为一个普通自然流或一个整体 sticky 都不理想：普通自然流会让笔记在长文后半段消失；整体 sticky 一旦内容超过视口，又会出现裁切、内部滚动或相关收藏被挤压。真正的高频区域是「阅读状态 + 我的笔记」，低频浏览区域是「它与什么有关」，两者需要不同滚动策略。

**修改方案**：
1. 将详情页右侧栏拆为两层。
2. 上方「阅读状态 + 我的笔记」作为桌面端 sticky 工具区，固定在顶栏下方，保证长文阅读过程中始终可用。
3. 笔记 textarea 设定合理最小高度与最大视口高度，长笔记由 textarea 自身滚动，保存按钮不被挤出。
4. 下方「它与什么有关」作为普通内容自然展开，不进入 sticky 工具区，也不被小滚动容器裁切。

**修复说明**：已实现。长文后半段仍可看到阅读状态和笔记输入；相关收藏继续随页面自然展开。

**补充说明（2026-08-29）**：用户对齐 v0 参考后确认期望不是两层拆分，而是整条右侧栏 sticky + 右栏内部滚动。当前实现已由 I16 替代。

---

## I16 · 右侧栏需要 v0 式整栏 sticky，而不是拆层固定

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 需求缺口 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md)、[docs/ISSUES.md](../docs/ISSUES.md) |

**反馈问题**：用户用 v0 截图说明期望效果：详情页刚进入时右侧栏按页面自然位置显示，上方可以有空位；页面下滑到一定位置后右侧栏吸附在顶栏下方并保持可见；右侧栏本身可以滚动，阅读状态、笔记、相关收藏都在同一条右栏内。

**问题原因**：I15 的两层方案虽然保证笔记常驻，但把相关收藏拆出了 sticky 右栏，和 v0 参考里的整栏滚动模型不一致。用户要的是 `position: sticky` 的正常触顶吸附行为，而不是 `fixed` 或只固定上半部分。

**修改方案**：
1. 把「阅读状态」「我的笔记」「它与什么有关」重新放回同一个右侧 `aside`。
2. 右侧 `aside` 使用 `lg:sticky lg:top-20`，让它在滚到顶栏下方时吸附。
3. 设置 `lg:max-h-[calc(100svh-5rem)] lg:overflow-y-auto lg:pb-4 lg:pr-1`，内容过高时右栏内部滚动，并留出底部空间避免卡片被裁切。
4. textarea 保持 `max-h-[38svh] min-h-28 overflow-y-auto`，长笔记在输入框内部滚动，保存按钮仍可见。

**修复说明**：已实现。右侧栏恢复为整栏 sticky，滚动行为与 v0 参考一致；右栏内容过高时可在右栏内部滚动查看。

---

## I17 · 详情页右侧栏 sticky 写了但下滑后仍消失

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [components/app-shell.tsx](../components/app-shell.tsx)、[components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md) |

**反馈问题**：重新 `npm run dev` 后进入详情页，向下滚动文章时右侧栏没有像 v0 参考那样吸附在顶栏下方，而是跟随页面滚走，读到后面看不到右侧栏。

**问题原因**：详情页右侧 `aside` 已有 `lg:sticky lg:top-20`，但外层 [components/app-shell.tsx](../components/app-shell.tsx) 的 `main` 设置了 `overflow-x-hidden`。CSS `position: sticky` 会受最近带 overflow 的祖先容器影响，导致 sticky 的参照边界不再是预期的浏览器视口，表现为右侧栏不触顶吸附。

**修改方案**：
1. 移除 `AppShell` 中 `main` 的全局 `overflow-x-hidden`。
2. 保留详情页右侧栏的 `lg:sticky lg:top-20 lg:max-h-[calc(100svh-5rem)] lg:overflow-y-auto`。
3. 横向溢出不在全局 main 上隐藏，改由 Markdown 代码块、表格和原文 `<pre>` 等局部容器处理。

**修复说明**：已实现。`main` 不再设置全局 overflow，详情页右侧栏可以按 v0 式 sticky 参照视口吸附。

---

## I18 · 首页信息偏空且导航入口重复

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 需求缺口 |
| 反馈日期 | 2026-08-29 |
| 涉及文件 | [app/(app)/page.tsx](../app/(app)/page.tsx)、[components/app-topbar.tsx](../components/app-topbar.tsx)、[components/app-sidebar.tsx](../components/app-sidebar.tsx)、[components/bookmark-list-view.tsx](../components/bookmark-list-view.tsx)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md)、[docs/ISSUES.md](../docs/ISSUES.md) |

**反馈问题**：Dashboard 首页希望像 v0 预览一样加入日期与更饱满的文案；顶栏「手动添加」和 QuickSave/详情页补全工作流重复；左侧栏「待读」「重新发现」「星标」本质上只是收藏页筛选，和收藏页内状态切换重复，且从这些入口进入时侧栏高亮仍停在「收藏」上，容易显得不一致。

**问题原因**：首页首屏只显示固定欢迎语，未充分利用已有统计数据表达当前收藏状态；主导航同时承载页面入口与列表筛选，导致信息架构混杂；侧栏 active 逻辑只按 `pathname` 判断，无法自然表达 query 参数筛选项。

**修改方案**：
1. Dashboard 有数据时展示日期线、动态收藏摘要和原有 QuickSave，不伪造示例内容。
2. 顶栏与收藏列表全空态移除「手动添加」入口，保留 `/new` 页面作为隐藏备用表单。
3. 桌面侧栏与移动导航统一收敛为「阅览 / 收藏 / 主题」三项主入口。
4. 待读、重新发现、星标继续保留在收藏页内部筛选中，进入 `/bookmarks?status=...` 时主导航高亮「收藏」即可。

**修复说明**：已实现。首页更像一个基于真实收藏数据的工作台；主导航不再重复暴露同一列表页的状态筛选，移动端导航也同步精简；收藏列表全空态改为引导回阅览页 QuickSave。

---

## I19 · Vercel 部署后收藏接口 500，本地正常

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 环境配置 / 功能缺陷 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [package.json](../package.json)、[package-lock.json](../package-lock.json)、[lib/extract.ts](../lib/extract.ts) |

**反馈问题**：同一个网址在本地开发环境可以正常收藏，但部署到 Vercel 后提示「收藏失败」。Vercel 日志显示 `POST /api/bookmarks` 500。

**问题原因**：线上函数在加载 `jsdom@30.0.1` 时触发 ESM/CJS 兼容问题：`html-encoding-sniffer@6` 通过 CommonJS `require()` 加载 `@exodus/bytes/encoding-lite.js`，而后者是 ESM，Vercel 运行时报 `ERR_REQUIRE_ESM`，导致 API 路由在业务逻辑执行前崩溃。

**修改方案**：将 `jsdom` 从 `30.0.1` 降级到 Vercel/Node 运行时更稳的 `24.1.3`，同步将 `@types/jsdom` 降到 `21.1.7`。当前项目只使用 `new JSDOM(html, { url })` 的基础能力，不依赖 jsdom 30 的新特性。

**修复说明**：已实现。`package.json` / `package-lock.json` 已更新；降级后移除了触发线上 500 的 `@exodus/bytes` 依赖链。

---

## I20 · 阿里云/WAF 反爬脚本被当正文保存并撑破详情页

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [lib/quality.ts](../lib/quality.ts)、[lib/title.ts](../lib/title.ts)、[app/globals.css](../app/globals.css)、[components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx) |

**反馈问题**：本地收藏虎嗅等触发反爬的网址后，详情页显示阿里云验证码 / WAF 脚本片段，并因超长 token 没有换行而撑出整页横向滚动。

**问题原因**：质量评分没有覆盖 `CF_APP_WAF`、`AC_Opt`、阿里云验证码组件、滑块/无痕验证等强反爬信号，导致验证脚本被判为 `partial` 而不是 `failed`；阅读器普通段落与原文区也缺少针对超长连续字符串的局部断行约束。

**修改方案**：
1. 在 `BLOCK_KEYWORDS` 中补充阿里云验证码 / WAF / 人机识别强信号，命中后降级为 `failed`，不保存脏正文、不跑 AI。
2. 阅读区 `.prose-reader` 与详情页手写 Markdown 渲染节点增加 `overflow-wrap:anywhere`，防止漏网长 token 撑破布局。
3. 标题兜底过滤 `article` / `news` / `post` 等通用 URL slug，避免反爬失败时显示 `huxiu.com · article` 这类无信息标题。

**修复说明**：已实现。新收藏同类反爬页面会进入手动补全状态；已存在的脏数据需要删除后重收，或进入编辑页清空/补充正文。

---

## I21 · 详情页右栏整栏滚动导致笔记区显示不全

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 / 体验优化 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md)、[docs/ISSUES.md](../docs/ISSUES.md) |

**反馈问题**：详情页右侧栏仍有显示不全的问题；用户阅读中间正文时，必须始终能在右侧看到并填写「我的笔记」，不能读到文章中后段时笔记区消失或被右栏内部滚动裁切。

**问题原因**：此前把整个右侧 `aside` 做成 `sticky + max-height + overflow-y-auto`。这样阅读状态、笔记和相关收藏都被放进同一个小滚动容器里，内容高度接近视口时容易裁切阅读状态底部、笔记保存按钮或相关收藏；同时相关收藏会和笔记争夺右栏高度。

**修改方案**：
1. 右侧外层 `aside` 回到普通纵向布局，不再整体设置 `max-height` / `overflow-y-auto`。
2. 仅将高频操作区「阅读状态 + 我的笔记」包成 `lg:sticky lg:top-20`，保证用户滚动正文时笔记始终停留在当前视口右侧。
3. 「它与什么有关」移出 sticky 高频区，作为下方普通内容自然展示，避免和笔记互相挤压。
4. 笔记 textarea 保留自身最大高度与内部滚动，长笔记不挤掉保存按钮。

**修复说明**：已实现。阅读时右侧笔记区保持常驻可用；相关收藏不再参与右侧 sticky 高频区，也不再压缩笔记。

**补充说明（2026-08-30）**：真实测试发现 sticky 高频区仍会随页面进入不稳定状态，无法保证阅读任意位置都能看到笔记。当前最终实现已由 I22 替代。

---

## I22 · sticky 笔记区仍会上滑，阅读中无法持续记笔记

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 / 体验优化 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md)、[docs/ISSUES.md](../docs/ISSUES.md) |

**反馈问题**：进入详情页时右侧阅读状态、我的笔记、相关收藏都能显示；继续向下阅读后，相关收藏和笔记区域仍会一起上滑，最终只能看到笔记卡片底部，无法在阅读中持续填写笔记。多轮 sticky 方案表现不稳定，若无法做好，宁可先删除笔记区。

**问题原因**：`position: sticky` 仍依赖父级布局高度与滚动边界。在当前详情页这种“左侧长文自然滚动 + 右侧多个卡片”的结构里，sticky 的停止边界会让右侧工具区在某些滚动位置表现得像跟随文档流移动，无法满足“笔记始终在当前屏幕右侧”的强目标。

**修改方案**：
1. 桌面端放弃 sticky，改用 `position: fixed` 固定「阅读状态 + 我的笔记」面板到当前视口右侧。
2. 详情页正文区增加右侧预留空间，避免固定面板覆盖文章。
3. 「它与什么有关」移到正文底部，作为读完后的低频探索模块，不再参与右侧常驻面板。
4. 移动端保留自然流布局，避免小屏 fixed 面板遮挡正文。

**修复说明**：已实现。桌面端用户滚动正文到任意位置时，右侧阅读状态和笔记面板都保持在当前屏幕右侧；相关收藏在正文底部展示。

**补充说明（2026-08-30）**：真实测试发现 fixed 面板使用 `xl` 断点会导致浏览器 100% 缩放、普通桌面宽度下仍回落到文章下方；已将详情页 fixed 面板启用断点从 `xl`（1280px）下调到 `min-[1120px]`，保证正常桌面使用时右侧栏优先显示。

---

## I23 · 详情页右侧固定栏视觉宽度偏大

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 体验优化 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx) |

**反馈问题**：当前详情页右侧固定栏可以在正常桌面宽度显示，但视觉上仍有点太宽，压缩了正文阅读空间，希望稍微调小一点。

**问题原因**：当前桌面布局为正文容器预留 `22rem` 右侧空间，固定栏宽度为 `w-80`，右侧偏移为 `right-8`。在普通笔记本或 100% 浏览器缩放下，右侧栏存在感较强，正文区显得略窄。

**修改方案**：
1. 保持 `min-[1120px]` 启用断点不变，避免重新引入 100% 缩放下右栏掉到正文下方的问题。
2. 将固定栏从 `w-80` 轻量收窄到约 `w-72`，同时把正文右侧预留从 `22rem` 调整到约 `20rem`。
3. 视实际截图再微调右侧偏移，例如从 `right-8` 调整为 `right-6`，保证右栏不贴边、正文不被覆盖。

**修复说明**：已实现。右侧固定栏收窄为 `w-72`，正文预留空间改为 `20rem`，右侧偏移改为 `right-6`，保留 `min-[1120px]` 桌面断点。

---

## I24 · 未注册邮箱登录时提示不够明确

| 字段 | 内容 |
|---|---|
| 状态 | 已处理 |
| 类型 | 体验优化 / 认证策略 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [app/login/page.tsx](../app/login/page.tsx) |

**反馈问题**：测试登录未注册账号时，页面仅提示“邮箱或密码错误”。用户期望可以提示“邮箱未注册，请先注册”。

**问题原因**：当前登录使用 Supabase `signInWithPassword`。Supabase 默认会把“邮箱不存在”和“密码错误”合并为类似 `Invalid login credentials` 的通用错误，前端目前统一翻译为“邮箱或密码错误”。这种通用返回可以避免邮箱枚举，但提示不够友好。

**修改方案**：
1. 推荐优先采用安全友好的通用文案：`邮箱或密码错误；如果还没有账号，请先注册`。
2. 如果必须精确区分未注册邮箱，需要额外设计服务端检查或用户资料表查询，但要评估邮箱枚举和隐私风险。
3. 笔试作品阶段建议先采用方案 1，成本低、风险小，也符合常见登录产品实践。

**处理说明**：已采用方案 1。登录失败文案调整为“邮箱或密码错误；如果还没有账号，请先注册”，避免暴露邮箱是否已注册。

---

## I25 · 收藏提取质量规则仍偏被动，需主动覆盖常见反爬场景

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 / 质量增强 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [lib/quality.ts](../lib/quality.ts)、[lib/extract.ts](../lib/extract.ts) |

**反馈问题**：目前反爬处理偏被动，经常是用户找到一个异常网站、反馈后再补规则。虽然阿里云/WAF 场景已补强，但仍希望主动覆盖更多中外常见反爬、验证码、安全检测、登录墙、异常流量页面，让大部分收藏能正常提取，不能提取时也要干净降级。

**问题原因**：当前质量评分主要依赖有限关键词列表，对 Cloudflare、Akamai、Imperva/Incapsula、DataDome、PerimeterX、hCaptcha、reCAPTCHA，以及腾讯云、百度安全、华为云、火山引擎、360 网站卫士等常见挑战页覆盖不足；同时缺少对脚本型正文、配置型正文、长 token 密集内容的结构化判断。

**修改方案**：
1. 扩大反爬/验证码/安全挑战关键词与正则规则库，覆盖常见中英文拦截页、登录墙、异常访问和 Cookie/JavaScript 检测文案。
2. 增加结构启发式判断：脚本或配置比例过高、超长 token 密度过高、可读段落过少时，判定为 `failed` 或 `partial`，避免把脏内容当正文保存。
3. 降低误伤：普通文章中提到 WAF、Cloudflare、安全厂商时不应直接失败，强厂商词最好结合“验证 / challenge / blocked / suspicious / enable cookies / enable javascript”等上下文判断。
4. 插件能力作为后续增强方向：服务端抓取失败但用户浏览器可打开时，可考虑用浏览器插件读取当前页面 DOM 或选区内容，补足收藏提取能力。

**修复说明**：已实现。质量评分新增常见中英文安全挑战信号、厂商 + 上下文组合判断，以及脚本行比例、长 token、JSON/配置型内容等结构启发式识别。命中后降级为手动补全，避免把反爬页和脏脚本当正文保存。

---

## I26 · 首页与收藏页搜索交互不完整

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 体验优化 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [components/app-topbar.tsx](../components/app-topbar.tsx)、[components/bookmark-list-view.tsx](../components/bookmark-list-view.tsx)、[components/quick-save.tsx](../components/quick-save.tsx) |

**反馈问题**：首页顶部搜索框看起来可搜索，但实际只能跳转到收藏页，用户还需要在收藏页重新搜索，属于重复行为；收藏页搜索框只能回车搜索，缺少明确搜索按钮；首页粘贴网址输入框也希望有清空按钮，方便替换长网址。

**问题原因**：顶部搜索使用链接模拟输入框，没有真实输入和提交逻辑；收藏页虽然已有搜索状态和回车提交，但没有显式提交按钮；快速收藏输入框缺少针对已有内容的清空操作。

**修改方案**：
1. 顶部搜索改为真实输入框，只在输入非空关键词后提交搜索并跳转到收藏页结果页。
2. 空搜索不跳转、不承担“浏览全部收藏”的重复入口职责。
3. 收藏页搜索框右侧新增搜索按钮，保留回车搜索。
4. 顶部搜索和快速收藏输入框在有内容时显示清空按钮，点击后清空并回到输入焦点。

**修复说明**：已实现。搜索框只做搜索，浏览全部收藏继续由左侧“收藏”和页面内“查看全部收藏”等入口承担。

---

## I27 · 多图文章与技术文档 Markdown 链接视觉噪声

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷 / 体验优化 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [lib/markdown.ts](../lib/markdown.ts)、[lib/extract.ts](../lib/extract.ts)、[components/bookmark-detail-reader.tsx](../components/bookmark-detail-reader.tsx)、[app/api/bookmarks/[id]/route.ts](../app/api/bookmarks/%5Bid%5D/route.ts)、[docs/DECISIONS.md](../docs/DECISIONS.md)、[docs/DESIGN.md](../docs/DESIGN.md)、[docs/ISSUES.md](../docs/ISSUES.md) |

**反馈问题**：用户用两类网站做真实测试：一类是包含多图内容的文章，单张图片在阅读页能正常显示，但网页原本同一行多张图时，阅读页会露出图片链接；Markdown 源文档里所有图片均显示为内联链接，视觉噪声大。另一类是 MDN JavaScript Guide 这种长技术文档，标题、列表、代码等整体正常，阅读页里的正文链接可点击跳转是好功能，但 Markdown 源文档里大量内联链接使文本不够好看。

**问题原因**：此前 Turndown 使用默认内联链接/图片输出，长 CDN 图片地址和 MDN 术语链接会直接混在正文里；项目自写的轻量 Markdown 阅读器只识别“单独一整块的内联图片”，无法解析引用式图片，也无法把同一块里的连续图片当作图片组展示。按空行切块还可能把含空行的 fenced code block 拆开，对长技术文档不够稳。

**修改方案**：
1. `lib/markdown.ts` 新增统一规范化：抓取、HTML 智能粘贴、编辑保存都将内联链接转为 `[文本][ref-n]`，将远程图片转为 `![说明][img-n]`，引用定义集中放在文末；继续清理 `data:image` 噪声。
2. `lib/extract.ts` 改用统一 `createMarkdownTurndown()`，保证抓取链路与粘贴链路的 Markdown 风格一致。
3. `components/bookmark-detail-reader.tsx` 增强阅读器：解析引用定义，引用式链接继续可点击；引用式图片与内联图片都能渲染；连续独立图片渲染为图片组；fenced code block 内部空行不再拆块。
4. 原文页签、复制、下载统一输出降噪后的 Markdown，旧数据即使仍存内联链接，也会在导出时被整理。

**修复说明**：已实现。阅读视图保留 MDN 等技术文档的跳转能力，多图文章不再把图片 URL 当正文显示；Markdown 源文档更适合复制到 Obsidian、Notion、GitHub 或后续 AI 处理。已通过 `npm run lint`、`npx tsc --noEmit`、`npm run build`。当前需要用户用少数派多图文章和 MDN JavaScript Guide 在线上环境复测阅读/Markdown 双视图。

---

## I28 · SSRF 内网地址校验不完整

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 功能缺陷（安全加固） |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [lib/extract.ts](../lib/extract.ts) |

**反馈问题**：抓取前对 URL 的校验只允许 http/https 协议，未拦截内网 / 回环 / 链路本地 / 云元数据等保留地址，存在 SSRF 风险——攻击者可提交 `http://127.0.0.1:xxxx` 或 `http://169.254.169.254/` 探测内网服务或云元数据接口。

**问题原因**：原 `isValidPublicUrl` 仅判断协议为 http/https，不做 IP 归属判断；`fetch` 跟随重定向后也未复检，公网 URL 被 302 到内网地址仍会被读取。

**修改方案**：
1. 引入 `node:net` 的 `isIP`，新增 `isNonPublicIPv4` / `isNonPublicIPv6`，覆盖内网、回环、链路本地、CGNAT、组播、保留段及 IPv6 特殊范围。
2. `isValidPublicUrl` 对 IP 字面量做归属判断；普通域名放行给 DNS / fetch 解析，并拦截 `localhost`、`.local`、`.internal`、`.home.arpa` 等 IANA 特殊用途后缀。
3. `extractContent` 在 `fetch` 返回 `res.ok` 后，对重定向后的最终地址 `res.url` 再校验一次，命中非公网即抛错，防 302 重定向绕过。

**修复说明**：已实现。`npx tsc --noEmit`、`npm run lint` 通过，45 组镜像测试用例（内网/保留/回环/合法公网）全部通过。

---

## I29 · 登录按钮 loading 提前消失，用户误以为未登录成功

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 体验优化 |
| 反馈日期 | 2026-08-30 |
| 涉及文件 | [app/login/page.tsx](../app/login/page.tsx) |

**反馈问题**：点击登录后，登录按钮先出现 loading 转圈，但很快又变回原样；此时实际尚未登录成功，还需等待几秒才进入主页，容易让用户困惑是否登录成功。

**问题原因**：`submit()` 在 `signInWithPassword` 返回后就 `setLoading(false)`，但该返回只代表「认证通过、session cookie 已写入」，不代表页面已进入；随后 `router.push('/')` 进入的 Dashboard 是服务端组件（`requireUser` + 多个 Supabase 查询），在 Vercel 上冷启动 + 数据库往返需数秒。App Router 里 `router.push` 不会立即切换页面，且项目无 `loading.tsx`，这几秒内停留在登录页但按钮已恢复原样。

**修改方案**：用 React `useTransition` 把 `router.push('/')` + `router.refresh()` 包进 `startTransition`，按钮的 `disabled` 与转圈条件改为 `loading || isPending`，让 `isPending` 持续到 Dashboard 服务端渲染完成，避免按钮提前变回原样。

**修复说明**：已实现。`npx tsc --noEmit` 类型检查通过。

---

## 已解决（历史）

### H1 · `.npmrc` 国内镜像导致 Vercel 构建受影响

| 字段 | 内容 |
|---|---|
| 状态 | 已修复 |
| 类型 | 环境配置 |
| 日期 | 2026-08-28 |

**问题**：本地 `.npmrc` 配置了 `registry=https://registry.npmmirror.com`（国内镜像），会被带进 git，导致 Vercel 用国内源、构建变慢或失败。

**原因 / 方案**：国内镜像仅本地用，Vercel 用官方 registry。已 `git rm --cached` 移出追踪、本地保留，并在 [.gitignore](../.gitignore) 中新增 `.npmrc`。对应 commit `e0dbf0a`。

### H2 · Supabase 控制台字段改名，与项目旧命名不一致

| 字段 | 内容 |
|---|---|
| 状态 | 已解决 |
| 类型 | 环境配置 |
| 日期 | 2026-08-28 |

**问题**：Supabase 新控制台已找不到「Project URL」和「anon public key」，只有「API URL」「Publishable key」「Secret key」，与项目 `.env.example` 的旧命名对应不上。

**原因 / 方案**：确认映射关系为 —— `API URL` → `NEXT_PUBLIC_SUPABASE_URL`；`Publishable key`（`sb_publishable_` 开头）→ `NEXT_PUBLIC_SUPABASE_ANON_KEY`；`Secret key`（`sb_secret_` 开头）是后端私钥，**绝不填进 `NEXT_PUBLIC_*`**。已在 `.env.local` 用注释说明该映射，本地可正确填写。

---

## 追加模板

复制以下骨架追加新问题，编号顺延（I5、I6…）：

```markdown
## I5 · <一句话标题>

| 字段 | 内容 |
|---|---|
| 状态 | 待修复 |
| 类型 | 功能缺陷 / 需求缺口 / 环境配置 |
| 反馈日期 | YYYY-MM-DD |
| 涉及文件 | <文件路径，多个用顿号分隔> |

**反馈问题**：<用户原始反馈，尽量原文保留>

**问题原因**：<排查出的根因，附关键文件:行号链接>

**修改方案**：<具体改法，按步骤列出>
```
