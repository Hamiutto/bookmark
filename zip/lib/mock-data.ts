import type { Bookmark, Connection, Topic } from './types'

export const topics: Topic[] = [
  {
    id: 'ai-agents',
    name: 'AI Agent 开发',
    slug: 'ai-agents',
    count: 38,
    tone: 1,
    description: '工具调用、编排、评估与长期记忆的工程实践',
  },
  {
    id: 'design-systems',
    name: '设计系统',
    slug: 'design-systems',
    count: 24,
    tone: 2,
    description: 'Token、组件契约与跨端一致性',
  },
  {
    id: 'infra',
    name: '基础设施',
    slug: 'infra',
    count: 19,
    tone: 3,
    description: '边缘运行时、缓存策略与可观测性',
  },
  {
    id: 'product',
    name: '产品与增长',
    slug: 'product',
    count: 15,
    tone: 4,
    description: '定位、留存曲线与定价实验',
  },
  {
    id: 'reading',
    name: '长文与随笔',
    slug: 'reading',
    count: 11,
    tone: 5,
    description: '思考方式、写作与注意力',
  },
]

const longFormContent = `## 为什么 Agent 的难点不在模型

过去一年里，几乎所有"Agent 失效"的复盘最后都会落到同一个结论：模型并不是瓶颈，**上下文的组织方式**才是。当一个任务需要跨越十几次工具调用时，真正决定成败的是每一步给模型看到了什么。

> 一个 Agent 的能力上限，等于它的上下文工程质量，而不是它的基座模型参数量。

### 三个反复出现的失败模式

- **上下文稀释**：把全部历史一股脑塞进 prompt，关键指令被淹没在噪声里。
- **工具语义模糊**：\`search\` 与 \`lookup\` 同时存在，模型无法判断该用哪一个。
- **缺少中止条件**：没有明确的成功判据，Agent 会在接近答案时继续"优化"直到跑偏。

### 一个可落地的结构

把每一次循环显式拆成四段，并且只让第三段可变：

\`\`\`ts
const step = await agent.run({
  role: SYSTEM_CONTRACT,      // 恒定
  memory: retrieve(task, 6),  // 检索得到的少量事实
  scratchpad: recentSteps(3), // 只保留最近三步
  tools: allowedTools(task),  // 按任务裁剪
})
\`\`\`

这个结构的价值在于：当出现问题时，你可以定位到究竟是契约、记忆、草稿还是工具集出了问题，而不是笼统地"再调一版 prompt"。

## 评估比编排更值得投入

大部分团队会在编排框架上花掉 80% 的时间，但真正带来质量跃升的往往是那套无聊的离线评估集。建议从二十条真实失败用例开始，把它们变成断言，之后每一次改动都跑一遍。

hr-placeholder

*这条收藏被标记为"需要重读"——里面关于中止条件的部分和你三月保存的那篇评估文章形成了直接呼应。*`

const designContent = `## Token 不是变量表，而是一份契约

许多设计系统在第一年就积累了四百多个 token，然后没人敢删任何一个。问题的根源在于，token 被当成了"颜色变量的集合"，而不是**设计意图的命名**。

### 分层的三个问题

1. 这个值描述的是原始素材，还是语义角色？
2. 它是否允许被主题覆盖？
3. 当它被误用时，UI 会不会立刻出错？

如果第三个问题的答案是"不会"，那么这个 token 迟早会被滥用。

### 语义优先的命名

- 原始层：\`--blue-600\`，只在主题文件里出现。
- 语义层：\`--color-action\`、\`--color-surface-raised\`。
- 组件层：只允许消费语义层。

\`\`\`css
:root {
  --blue-600: oklch(0.52 0.14 250);
  --color-action: var(--blue-600);
}
.button { background: var(--color-action); }
\`\`\`

## 一致性来自约束，而非文档

真正让团队保持一致的从来不是 60 页的规范文档，而是那些"写错就报错"的机制：类型化的 token、lint 规则、以及只暴露有限变体的组件 API。`

export const bookmarks: Bookmark[] = [
  {
    id: 'bm-01',
    slug: 'context-engineering-for-agents',
    title: 'Context Engineering：让 Agent 稳定工作的真正变量',
    url: 'https://interconnects.ai/p/context-engineering-for-agents',
    site: 'interconnects.ai',
    favicon: 'IC',
    summary:
      '作者用六个生产环境失败案例说明：Agent 的可靠性主要由上下文组织方式决定，而非基座模型能力。文章给出了一套把循环拆成契约 / 记忆 / 草稿 / 工具四段的结构。',
    highlights: [
      '把 scratchpad 限制在最近三步，可显著降低跑偏率',
      '工具命名的语义重叠是最被低估的失败来源',
      '离线评估集的投入回报高于任何编排框架',
    ],
    topicId: 'ai-agents',
    tags: ['agent', 'prompt', 'evaluation'],
    savedAt: '2026-08-26T09:12:00Z',
    lastViewedAt: '2026-08-27T21:40:00Z',
    readStatus: 'reading',
    readingMinutes: 14,
    progress: 62,
    starred: true,
    content: longFormContent,
  },
  {
    id: 'bm-02',
    slug: 'tool-calling-patterns',
    title: '工具调用的六种编排模式与各自的失效边界',
    url: 'https://blog.langchain.dev/tool-calling-patterns',
    site: 'blog.langchain.dev',
    favicon: 'LC',
    summary:
      '从单轮函数调用一路讲到分层规划器，重点比较了并行调用与顺序调用在错误恢复上的差异，并给出何时应该放弃 Agent 改用确定性流水线的判断标准。',
    highlights: [
      '并行调用适合只读工具，写操作应串行并加幂等键',
      '超过八步的任务建议改为显式状态机',
    ],
    topicId: 'ai-agents',
    tags: ['agent', 'orchestration', 'tools'],
    savedAt: '2026-08-25T14:05:00Z',
    lastViewedAt: '2026-08-26T08:20:00Z',
    readStatus: 'reading',
    readingMinutes: 11,
    progress: 40,
    starred: false,
    content: longFormContent,
  },
  {
    id: 'bm-03',
    slug: 'design-tokens-as-contracts',
    title: 'Design Tokens as Contracts',
    url: 'https://matthewstrom.com/writing/design-tokens-as-contracts',
    site: 'matthewstrom.com',
    favicon: 'MS',
    summary:
      '把 token 视为设计意图的命名而非颜色变量表。文章提出原始层 / 语义层 / 组件层的三层结构，并解释为什么一致性来自约束而不是文档。',
    highlights: [
      '组件只允许消费语义层 token',
      '"写错就报错"的机制比规范文档有效得多',
    ],
    topicId: 'design-systems',
    tags: ['tokens', 'theming', 'architecture'],
    savedAt: '2026-08-24T19:30:00Z',
    lastViewedAt: null,
    readStatus: 'unread',
    readingMinutes: 9,
    progress: 0,
    starred: true,
    content: designContent,
  },
  {
    id: 'bm-04',
    slug: 'agent-memory-retrieval',
    title: 'Agent 长期记忆：从向量检索到事实图谱',
    url: 'https://eugeneyan.com/writing/agent-memory',
    site: 'eugeneyan.com',
    favicon: 'EY',
    summary:
      '讨论为什么纯向量检索无法支撑多轮 Agent 的记忆需求，介绍以事实三元组为单位的写入策略，以及如何处理记忆冲突与过期。',
    highlights: [
      '记忆写入应该显式，而不是把全部对话都索引',
      '冲突消解需要时间戳 + 来源可信度两个维度',
    ],
    topicId: 'ai-agents',
    tags: ['agent', 'memory', 'retrieval'],
    savedAt: '2026-08-22T11:00:00Z',
    lastViewedAt: '2026-08-23T07:15:00Z',
    readStatus: 'archived',
    readingMinutes: 18,
    progress: 100,
    starred: false,
    content: longFormContent,
  },
  {
    id: 'bm-05',
    slug: 'edge-cache-invalidation',
    title: '边缘缓存失效：三种一致性模型的取舍',
    url: 'https://vercel.com/blog/edge-cache-invalidation',
    site: 'vercel.com',
    favicon: 'VC',
    summary:
      '对比 TTL、标签失效与读写一致三种模型在真实流量下的表现，给出何时应该接受短暂陈旧数据的量化判断。',
    highlights: ['标签失效配合 SWR 是多数内容站点的最佳默认'],
    topicId: 'infra',
    tags: ['caching', 'edge', 'performance'],
    savedAt: '2026-08-20T16:45:00Z',
    lastViewedAt: null,
    readStatus: 'unread',
    readingMinutes: 12,
    progress: 0,
    starred: false,
    content: designContent,
  },
  {
    id: 'bm-06',
    slug: 'evals-are-the-moat',
    title: 'Evals 才是护城河',
    url: 'https://hamel.dev/blog/posts/evals',
    site: 'hamel.dev',
    favicon: 'HD',
    summary:
      '主张 AI 产品的竞争壁垒来自评估体系而非模型选择。作者展示了如何从客服工单里提炼出第一批断言集，并让它随产品一起演进。',
    highlights: [
      '从二十条真实失败用例开始，而不是通用 benchmark',
      '评估集应该由领域专家而非工程师维护',
    ],
    topicId: 'ai-agents',
    tags: ['evaluation', 'agent', 'product'],
    savedAt: '2026-03-11T10:20:00Z',
    lastViewedAt: '2026-03-14T09:05:00Z',
    readStatus: 'archived',
    readingMinutes: 16,
    progress: 100,
    starred: true,
    content: longFormContent,
  },
  {
    id: 'bm-07',
    slug: 'quiet-interfaces',
    title: 'Quiet Interfaces：把注意力还给内容',
    url: 'https://rauno.me/craft/quiet-interfaces',
    site: 'rauno.me',
    favicon: 'RM',
    summary:
      '关于如何用更少的视觉噪声承载更多信息密度：层级依靠间距与字重而非分隔线，交互反馈控制在 120ms 以内。',
    highlights: ['每增加一个视觉强调，都要拿掉另一个'],
    topicId: 'design-systems',
    tags: ['craft', 'ux', 'typography'],
    savedAt: '2026-02-02T08:30:00Z',
    lastViewedAt: '2026-02-05T20:10:00Z',
    readStatus: 'archived',
    readingMinutes: 7,
    progress: 100,
    starred: false,
    content: designContent,
  },
  {
    id: 'bm-08',
    slug: 'pricing-experiments',
    title: '定价实验：为什么大部分 A/B 测试测错了东西',
    url: 'https://kylepoyar.substack.com/p/pricing-experiments',
    site: 'kylepoyar.substack.com',
    favicon: 'KP',
    summary:
      '指出定价实验常见的三个方法论错误：样本污染、只看转化不看留存、忽略价格锚点的长期影响。',
    highlights: ['定价实验的观察窗口至少要覆盖两个续费周期'],
    topicId: 'product',
    tags: ['pricing', 'growth', 'saas'],
    savedAt: '2025-11-18T13:50:00Z',
    lastViewedAt: '2025-11-20T15:00:00Z',
    readStatus: 'archived',
    readingMinutes: 10,
    progress: 100,
    starred: false,
    content: designContent,
  },
  {
    id: 'bm-09',
    slug: 'attention-and-writing',
    title: '写作是一种思考的外化',
    url: 'https://www.henrikkarlsson.xyz/p/writing-to-think',
    site: 'henrikkarlsson.xyz',
    favicon: 'HK',
    summary:
      '长文随笔。作者认为写作的价值不在输出，而在于强迫你发现自己论证里的裂缝，并提出以"给一个人写"作为起点。',
    highlights: ['先给一个具体的人写，再考虑公开'],
    topicId: 'reading',
    tags: ['writing', 'thinking'],
    savedAt: '2025-09-30T21:15:00Z',
    lastViewedAt: null,
    readStatus: 'unread',
    readingMinutes: 22,
    progress: 0,
    starred: false,
    content: longFormContent,
  },
  {
    id: 'bm-10',
    slug: 'observability-for-llm-apps',
    title: 'LLM 应用的可观测性栈该怎么搭',
    url: 'https://braintrust.dev/blog/observability-stack',
    site: 'braintrust.dev',
    favicon: 'BT',
    summary:
      '把 trace、评分与人工标注串成一条闭环链路，重点讲了如何在不泄露用户数据的前提下采样生产请求。',
    highlights: ['trace 的最小单位应该是一次工具调用，而不是一次会话'],
    topicId: 'infra',
    tags: ['observability', 'agent', 'evaluation'],
    savedAt: '2026-08-27T07:40:00Z',
    lastViewedAt: null,
    readStatus: 'unread',
    readingMinutes: 13,
    progress: 0,
    starred: false,
    content: designContent,
  },
  {
    id: 'bm-11',
    slug: 'component-api-design',
    title: '组件 API 设计：变体、插槽与逃生舱',
    url: 'https://www.joshwcomeau.com/react/component-api-design',
    site: 'joshwcomeau.com',
    favicon: 'JC',
    summary:
      '讨论如何在"足够灵活"与"难以误用"之间取舍，提出用有限变体 + 插槽组合替代大量布尔属性。',
    highlights: ['超过三个布尔属性通常意味着该拆组件了'],
    topicId: 'design-systems',
    tags: ['react', 'api-design', 'components'],
    savedAt: '2026-08-27T15:22:00Z',
    lastViewedAt: null,
    readStatus: 'unread',
    readingMinutes: 8,
    progress: 0,
    starred: false,
    content: designContent,
  },
  {
    id: 'bm-12',
    slug: 'retention-curves',
    title: '留存曲线读法：区分好产品与好增长',
    url: 'https://www.lennysnewsletter.com/p/retention-curves',
    site: 'lennysnewsletter.com',
    favicon: 'LN',
    summary:
      '用五条真实曲线说明如何判断留存是否触底，以及为什么早期团队应该优先看周留存而非月留存。',
    highlights: ['曲线不触底，一切增长投入都是在漏水的桶里加水'],
    topicId: 'product',
    tags: ['retention', 'growth', 'metrics'],
    savedAt: '2026-06-14T10:10:00Z',
    lastViewedAt: '2026-06-16T18:00:00Z',
    readStatus: 'archived',
    readingMinutes: 9,
    progress: 100,
    starred: false,
    content: designContent,
  },
]

export const connections: Connection[] = [
  {
    id: 'cn-01',
    theme: 'AI Agent Development',
    rationale:
      '你在过去六个月里陆续收藏的四篇文章，正围绕同一个问题收敛：Agent 的可靠性来自上下文与评估，而不是模型。它们互相引用了相同的三个概念——工具语义、中止条件、离线断言集。',
    strength: 92,
    bookmarkIds: ['bm-01', 'bm-02', 'bm-04', 'bm-06'],
    emergingTags: ['agent', 'evaluation', 'tools'],
  },
  {
    id: 'cn-02',
    theme: '约束驱动的界面设计',
    rationale:
      '三篇关于 token、组件 API 与视觉安静的收藏共享同一个主张：一致性来自"写错就报错"的机制，而非文档与评审。',
    strength: 78,
    bookmarkIds: ['bm-03', 'bm-07', 'bm-11'],
    emergingTags: ['tokens', 'api-design', 'craft'],
  },
  {
    id: 'cn-03',
    theme: '把可观测性接回产品决策',
    rationale:
      '基础设施与产品两个 Topic 下的收藏出现了交叉：trace 采样的粒度问题，和留存曲线的观察窗口问题，实际上是同一类"测量单位选错"的错误。',
    strength: 64,
    bookmarkIds: ['bm-05', 'bm-10', 'bm-12'],
    emergingTags: ['observability', 'metrics'],
  },
]

export const allTags = Array.from(
  bookmarks.reduce((acc, bookmark) => {
    for (const tag of bookmark.tags) {
      acc.set(tag, (acc.get(tag) ?? 0) + 1)
    }
    return acc
  }, new Map<string, number>()),
)
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => b.count - a.count)

/** 固定"当前时间"，保证 mock 数据的相对时间描述稳定 */
export const NOW = new Date('2026-08-28T10:00:00Z')

export const stats = {
  total: 247,
  addedThisWeek: 12,
  unread: 34,
  dormant: 58,
  weeklyTrend: [4, 7, 5, 9, 6, 11, 12],
  readThisWeek: 8,
  connectionsFound: 3,
}

export function getTopic(id: string) {
  return topics.find((topic) => topic.id === id)
}

export function getBookmark(slug: string) {
  return bookmarks.find((bookmark) => bookmark.slug === slug)
}

export const recentlySaved = [...bookmarks]
  .sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt))
  .slice(0, 5)

export const rediscover = [...bookmarks]
  .filter((bookmark) => {
    const reference = bookmark.lastViewedAt ?? bookmark.savedAt
    const days = (NOW.getTime() - Date.parse(reference)) / 86_400_000
    return days > 60
  })
  .sort((a, b) => {
    const aRef = Date.parse(a.lastViewedAt ?? a.savedAt)
    const bRef = Date.parse(b.lastViewedAt ?? b.savedAt)
    return aRef - bRef
  })
