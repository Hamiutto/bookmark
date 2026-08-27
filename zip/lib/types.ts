export type ReadStatus = 'unread' | 'reading' | 'archived'

export type Topic = {
  id: string
  name: string
  slug: string
  count: number
  /** 用于分布图的色板序号，1-5 对应 chart tokens */
  tone: 1 | 2 | 3 | 4 | 5
  description: string
}

export type Bookmark = {
  id: string
  slug: string
  title: string
  url: string
  site: string
  favicon: string
  summary: string
  /** AI 生成的一句话要点，用于列表 hover / 详情页 */
  highlights: string[]
  topicId: string
  tags: string[]
  savedAt: string
  lastViewedAt: string | null
  readStatus: ReadStatus
  readingMinutes: number
  /** 阅读进度 0-100 */
  progress: number
  starred: boolean
  content: string
}

export type Connection = {
  id: string
  theme: string
  rationale: string
  strength: number
  bookmarkIds: string[]
  emergingTags: string[]
}
