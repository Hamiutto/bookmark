import { NOW } from './mock-data'

const DAY = 86_400_000

export function daysSince(iso: string | null) {
  if (!iso) return null
  return Math.max(0, Math.floor((NOW.getTime() - Date.parse(iso)) / DAY))
}

/** "3 天前" / "刚刚" 这类相对描述 */
export function relativeTime(iso: string | null) {
  if (!iso) return '从未查看'
  const diff = NOW.getTime() - Date.parse(iso)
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

const DATE_FORMAT_TIME_ZONE = 'UTC'

export function absoluteDate(iso: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: DATE_FORMAT_TIME_ZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(iso))
}

export function shortDate(iso: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: DATE_FORMAT_TIME_ZONE,
    month: 'numeric',
    day: 'numeric',
  }).format(new Date(iso))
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
