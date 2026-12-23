const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']

export function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

export function formatDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDate(str: string): Date {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 周一为一周起始，返回该周周一的 YYYY-MM-DD */
export function getWeekKey(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return formatDate(d)
}

export function getWeekDates(weekKey: string): Date[] {
  const monday = parseDate(weekKey)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

export function shiftWeek(weekKey: string, delta: number): string {
  const d = parseDate(weekKey)
  d.setDate(d.getDate() + delta * 7)
  return getWeekKey(d)
}

export function formatWeekRange(weekKey: string): string {
  const dates = getWeekDates(weekKey)
  const start = dates[0]
  const end = dates[6]
  const startText = `${start.getMonth() + 1}月${start.getDate()}日`
  const endText = `${end.getMonth() + 1}月${end.getDate()}日`
  const startYear = start.getFullYear()
  const endYear = end.getFullYear()
  if (startYear !== endYear) return `${startYear}年${startText} – ${endYear}年${endText}`
  if (startYear !== new Date().getFullYear()) return `${startYear}年${startText} – ${endText}`
  return `${startText} – ${endText}`
}

/** ISO 8601 周数（周一为一周起始）。取该周周四所在的 ISO 年：
 *  周数 = floor(周四与该年 1 月 1 日的天数差 / 7) + 1（周四法，跨年周天然正确） */
export function getWeekNumber(weekKey: string): number {
  const monday = parseDate(weekKey)
  const thursday = new Date(monday)
  thursday.setDate(monday.getDate() + 3)
  const jan1 = Date.UTC(thursday.getFullYear(), 0, 1)
  const thu = Date.UTC(thursday.getFullYear(), thursday.getMonth(), thursday.getDate())
  return Math.floor((thu - jan1) / 604800000) + 1
}

export function weekdayLabel(index: number): string {
  return WEEKDAY_LABELS[index] ?? ''
}

export function isToday(dateStr: string): boolean {
  return dateStr === formatDate(new Date())
}

/** 按日偏移 YYYY-MM-DD */
export function shiftDate(dateStr: string, delta: number): string {
  const d = parseDate(dateStr)
  d.setDate(d.getDate() + delta)
  return formatDate(d)
}

export function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
