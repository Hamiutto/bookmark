const DAY = 86_400_000

export function daysSince(iso: string | null) {
  if (!iso) return null
  return Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / DAY))
}

/** "3 天前" / "刚刚" 这类相对描述 */
export function relativeTime(iso: string | null) {
  if (!iso) return '从未查看'
  const diff = Date.now() - Date.parse(iso)
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} 天前`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} 个月前`
  return `${Math.floor(months / 12)} 年前`
}

export function absoluteDate(iso: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(iso))
}

export function shortDate(iso: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
  }).format(new Date(iso))
}

/** 是否已「沉睡」：从未打开且保存超 30 天，或距上次打开超 30 天 */
export function isDormant(
  lastViewedAt: string | null,
  savedAt: string,
  now = Date.now(),
): boolean {
  const ref = lastViewedAt ? Date.parse(lastViewedAt) : Date.parse(savedAt)
  return now - ref > 30 * DAY
}

/** 沉睡时长的文案，用于 Rediscover */
export function dormantLabel(iso: string | null) {
  const days = daysSince(iso)
  if (days === null) return '保存后从未打开'
  if (days < 60) return `${days} 天未查看`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} 个月未查看`
  return `${Math.floor(months / 12)} 年未查看`
}

export const readStatusLabel = {
  unread: '待阅读',
  reading: '阅读中',
  archived: '已读完',
} as const

export const toneClass = {
  1: 'bg-chart-1',
  2: 'bg-chart-2',
  3: 'bg-chart-3',
  4: 'bg-chart-4',
  5: 'bg-chart-5',
} as const

/** 根据主题名稳定地映射到 1-5 色板序号（同名永远同色） */
export function toneForTopic(name: string): 1 | 2 | 3 | 4 | 5 {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return ((hash % 5) + 1) as 1 | 2 | 3 | 4 | 5
}

/** 站点占位标识（2 个字符），用于 favicon 位 */
export function initialsFor(site: string, title?: string | null): string {
  const raw = (site || title || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .split(/[/?#]/)[0]
  const words = raw.split(/[^a-zA-Z0-9一-龥]+/).filter(Boolean)
  const first = words[0]?.[0] ?? ''
  const second = words[1]?.[0] ?? words[0]?.[1] ?? ''
  const result = (first + second).toUpperCase()
  return result || '?'
}

/** 估算阅读分钟数：中文约 400 字/分钟 */
export function estimateMinutes(text: string | null): number {
  if (!text) return 0
  const chars = text.replace(/\s+/g, '').length
  return Math.max(1, Math.round(chars / 400))
}
