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
