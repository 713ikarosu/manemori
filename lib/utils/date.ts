const JST_OFFSET_MS = 9 * 60 * 60 * 1000

/**
 * 現在の日付を日本時間（JST）でYYYY-MM-DD形式で取得
 * サーバー環境でも確実に日本時間を取得するため、UTCから+9時間で計算
 */
export function getTodayLocal(): string {
  const now = new Date()
  return formatDateJST(now)
}

/**
 * DateオブジェクトをローカルタイムゾーンでYYYY-MM-DD形式にフォーマット
 */
export function formatDateLocal(date: Date): string {
  return formatDateJST(date)
}

/**
 * Dateオブジェクトを日本時間（JST = UTC+9）でYYYY-MM-DD形式にフォーマット
 */
export function formatDateJST(date: Date): string {
  const jstDate = new Date(date.getTime() + JST_OFFSET_MS)

  const year = jstDate.getUTCFullYear()
  const month = String(jstDate.getUTCMonth() + 1).padStart(2, '0')
  const day = String(jstDate.getUTCDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

/**
 * 日本時間の今日の年・月・日・曜日（0=日曜）
 */
export function getTodayPartsJST() {
  const jst = new Date(Date.now() + JST_OFFSET_MS)
  return {
    year: jst.getUTCFullYear(),
    month: jst.getUTCMonth() + 1,
    day: jst.getUTCDate(),
    dayOfWeek: jst.getUTCDay(),
  }
}

/**
 * YYYY-MM-DD に日数を足す（タイムゾーンに依存しない）
 */
export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return date.toISOString().slice(0, 10)
}

/**
 * 日本時間で今週の月曜日（YYYY-MM-DD）
 */
export function getWeekStartJST(): string {
  const { dayOfWeek } = getTodayPartsJST()
  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  return addDays(getTodayLocal(), diff)
}

export function getMonthRange(year: number, month: number) {
  const lastDay = new Date(year, month, 0).getDate()
  const mm = String(month).padStart(2, '0')
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
    daysInMonth: lastDay,
  }
}

export function prevMonthOf(year: number, month: number) {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 }
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/**
 * "2026-12-09" → "12/9(水)"
 */
export function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return `${m}/${d}(${WEEKDAYS[dow]})`
}
