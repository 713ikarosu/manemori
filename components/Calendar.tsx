'use client'

import { getTodayLocal } from '@/lib/utils/date'
import { DailyData } from '@/lib/actions/calendar'

interface CalendarProps {
  year: number
  month: number
  dailyData: { [key: string]: DailyData }
  monthlyBudget: number
  onDateClick: (date: string) => void
}

export default function Calendar({
  year,
  month,
  dailyData,
  monthlyBudget,
  onDateClick,
}: CalendarProps) {
  // カレンダーのグリッド配列を生成
  const generateCalendar = () => {
    const firstDay = new Date(year, month - 1, 1)
    const lastDay = new Date(year, month, 0)
    const daysInMonth = lastDay.getDate()
    const startDayOfWeek = firstDay.getDay() // 0=日曜

    const calendar = []

    // 前月の空白セル
    for (let i = 0; i < startDayOfWeek; i++) {
      calendar.push({
        date: null,
        day: null,
        actualAmount: 0,
        plannedAmount: 0,
      })
    }

    // 当月の日付セル
    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const data = dailyData[date] || { actualAmount: 0, plannedAmount: 0 }
      calendar.push({
        date,
        day,
        actualAmount: data.actualAmount,
        plannedAmount: data.plannedAmount,
      })
    }

    return calendar
  }

  // 色分けロジック
  const getDailyBudgetColor = (dayTotal: number) => {
    if (dayTotal === 0) return 'text-foreground-muted'
    if (monthlyBudget <= 0) return 'text-foreground'

    const daysInMonth = new Date(year, month, 0).getDate()
    const dailyAverage = monthlyBudget / daysInMonth

    if (dayTotal <= dailyAverage) return 'text-status-success'
    if (dayTotal <= dailyAverage * 1.5) return 'text-status-warning'
    return 'text-status-error'
  }

  const calendar = generateCalendar()
  const today = getTodayLocal()

  return (
    <div className="bg-surface rounded-2xl border border-border p-4">
      {/* 曜日ヘッダー */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {['日', '月', '火', '水', '木', '金', '土'].map((day, index) => (
          <div
            key={day}
            className={`text-center text-sm font-semibold py-2 ${
              index === 0 ? 'text-status-error' : index === 6 ? 'text-status-info' : 'text-foreground-muted'
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      {/* カレンダーグリッド */}
      <div className="grid grid-cols-7 gap-1">
        {calendar.map((cell, index) => {
          if (!cell.date) {
            return <div key={`empty-${index}`} className="aspect-square" />
          }

          const isToday = cell.date === today
          const colorClass = getDailyBudgetColor(cell.actualAmount)
          const hasActual = cell.actualAmount > 0
          const hasPlanned = cell.plannedAmount > 0

          return (
            <button
              key={cell.date}
              onClick={() => onDateClick(cell.date!)}
              className={`aspect-square p-1 rounded-lg hover:bg-secondary transition-colors ${
                isToday ? 'bg-secondary ring-2 ring-primary' : ''
              }`}
            >
              <div className="flex flex-col items-center justify-center h-full gap-0.5">
                <div
                  className={`text-sm ${
                    isToday ? 'font-bold text-primary' : 'text-foreground'
                  }`}
                >
                  {cell.day}
                </div>
                {hasActual && (
                  <div className={`text-xs font-semibold ${colorClass}`}>
                    {cell.actualAmount >= 10000
                      ? `${(cell.actualAmount / 1000).toFixed(1)}k`
                      : cell.actualAmount.toLocaleString()}
                  </div>
                )}
                {hasPlanned && (
                  <div className="text-[10px] font-normal text-foreground-muted">
                    ({cell.plannedAmount >= 10000
                      ? `${(cell.plannedAmount / 1000).toFixed(1)}k`
                      : cell.plannedAmount.toLocaleString()})
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>
      {/* 凡例 */}
      <div className="mt-4 pt-3 border-t border-border-subtle flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-foreground-muted">
        {monthlyBudget > 0 && (
          <>
            <span><span className="text-status-success font-semibold">●</span> 1日の目安以内</span>
            <span><span className="text-status-warning font-semibold">●</span> 目安の1.5倍まで</span>
            <span><span className="text-status-error font-semibold">●</span> 1.5倍超</span>
          </>
        )}
        <span>（ ）は出費予定</span>
      </div>
    </div>
  )
}
