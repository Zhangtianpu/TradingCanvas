import type { JournalKind } from '@/types'

export function journalPeriod(kind: Exclude<JournalKind, 'cycle'>, date: string) {
  const d = new Date(`${date}T00:00:00Z`)
  const y = d.getUTCFullYear(), m = d.getUTCMonth()
  const iso = (value: Date) => value.toISOString().slice(0, 10)
  let start = date, end = date, label = date
  if (kind === 'week') {
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7)
    start = iso(d)
    d.setUTCDate(d.getUTCDate() + 6)
    end = iso(d)
    label = `${start} 至 ${end}`
  } else if (kind === 'month') {
    start = iso(new Date(Date.UTC(y, m, 1)))
    end = iso(new Date(Date.UTC(y, m + 1, 0)))
    label = `${y}年${m + 1}月`
  } else if (kind === 'quarter') {
    const q = Math.floor(m / 3)
    start = iso(new Date(Date.UTC(y, q * 3, 1)))
    end = iso(new Date(Date.UTC(y, q * 3 + 3, 0)))
    label = `${y}年第${q + 1}季度`
  } else if (kind === 'year') {
    start = `${y}-01-01`
    end = `${y}-12-31`
    label = `${y}年`
  }
  return { key: start, start, end, label }
}
