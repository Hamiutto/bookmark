export type SaveResult = {
  bookmark: { id: string };
  suggestedTags?: string[];
  fetchError?: string | null;
  /** true 表示该 URL 之前已收藏，本次直接返回已有条目（未重复入库） */
  existing?: boolean;
};

/** POST /api/bookmarks —— 抓取 + AI 增强 + 入库 */
export async function saveBookmark(url: string): Promise<SaveResult> {
  const res = await fetch("/api/bookmarks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "保存失败");
  return data as SaveResult;
}

/** PATCH /api/bookmarks/:id */
export async function updateBookmark(
  id: string,
  patch: Record<string, unknown>
): Promise<void> {
  const res = await fetch(`/api/bookmarks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "更新失败");
}

/** POST /api/bookmarks/:id/open —— 单独记录一次详情页打开 */
export async function markBookmarkOpened(id: string): Promise<void> {
  const res = await fetch(`/api/bookmarks/${id}/open`, { method: "POST" });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "打开打点失败");
}

/** DELETE /api/bookmarks/:id */
export async function deleteBookmark(id: string): Promise<void> {
  const res = await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "删除失败");
}
