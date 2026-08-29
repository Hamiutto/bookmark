export type ReadStatus = 'unread' | 'reading' | 'archived'
export type SourceStatus = 'complete' | 'partial' | 'manual' | 'failed'

/** UI 层收藏类型（由后端 BookmarkWithTags 映射而来） */
export type UiBookmark = {
  id: string
  title: string
  url: string
  site: string
  favicon: string
  summary: string
  topic: string | null
  tags: string[]
  savedAt: string
  lastViewedAt: string | null
  readStatus: ReadStatus
  readingMinutes: number
  progress: number
  starred: boolean
  content: string
  note: string | null
  sourceStatus: SourceStatus
  missingFields: string[]
}

export type UiTopic = {
  name: string
  count: number
  tone: 1 | 2 | 3 | 4 | 5
}

/** 相关收藏（附带一句关联原因） */
export type RelatedItem = {
  bookmark: UiBookmark
  reason: string
}
