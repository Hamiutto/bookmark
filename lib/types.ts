export type SourceStatus = "complete" | "partial" | "manual" | "failed";
export type ExtractionMethod = "fetch" | "playwright" | "manual";
export type ReadStatus = "unread" | "reading" | "archived";

/** bookmarks 表的一行（含可选标签） */
export interface Bookmark {
  id: string;
  user_id: string;
  url: string;
  final_url: string | null;
  canonical_url: string | null;
  title: string | null;
  description: string | null;
  site_name: string | null;
  author: string | null;
  published_at: string | null;
  image_url: string | null;
  content_md: string | null;
  plain_text: string | null;
  excerpt: string | null;
  ai_summary: string | null;
  topic: string | null;
  saved_reason: string | null;
  source_status: SourceStatus;
  missing_fields: string[];
  extraction_method: ExtractionMethod;
  fetched_at: string | null;
  last_opened_at: string | null;
  open_count: number;
  starred: boolean | null;
  read_status: ReadStatus | null;
  progress: number | null;
  reading_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
}

/** 列表/详情返回的收藏：扁平化的 tags 数组 */
export interface BookmarkWithTags extends Bookmark {
  tags: Tag[];
}

/** 相关收藏：附带一句关联原因 */
export interface RelatedBookmark {
  id: string;
  title: string | null;
  url: string;
  site_name: string | null;
  topic: string | null;
  ai_summary: string | null;
  created_at: string;
  reason: string;
}
