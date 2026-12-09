'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import Calendar from './Calendar'
import DayDetailModal from './DayDetailModal'
import Header from './Header'
import CategoryBreakdown, { summarizeByCategory } from './CategoryBreakdown'
import { Category } from '@/lib/actions/categories'
import { DailyData } from '@/lib/actions/calendar'
import { ExpenseItem } from '@/lib/actions/expenses'
import { formatDateLabel } from '@/lib/utils/date'

interface HistoryClientProps {
  user: User
  year: number
  month: number
  monthlyBudget: number
  dailyData: { [key: string]: DailyData }
  expenses: ExpenseItem[]
  prevExpenses: ExpenseItem[]
  categories: Category[]
}

type View = 'calendar' | 'list'

export default function HistoryClient({
  user,
  year,
  month,
  monthlyBudget,
  dailyData,
  expenses,
  prevExpenses,
  categories,
}: HistoryClientProps) {
  const router = useRouter()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [view, setView] = useState<View>('calendar')
  const [filter, setFilter] = useState<string | null>(null) // category_id

  const goMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    router.push(`/history?year=${d.getFullYear()}&month=${d.getMonth() + 1}`)
  }

  const filtered = useMemo(
    () => (filter ? expenses.filter((e) => e.category_id === filter) : expenses),
    [expenses, filter]
  )
  const filteredPrev = useMemo(
    () => (filter ? prevExpenses.filter((e) => e.category_id === filter) : prevExpenses),
    [prevExpenses, filter]
  )

  const total = filtered.reduce((s, e) => s + e.amount, 0)
  const prevTotal = filteredPrev.reduce((s, e) => s + e.amount, 0)
  const diff = total - prevTotal

  // カテゴリで絞り込んだときはカレンダーの日別金額も絞り込み後の値にする
  const calendarData = useMemo(() => {
    if (!filter) return dailyData
    const data: { [key: string]: DailyData } = {}
    for (const e of filtered) {
      const d = data[e.expense_date] || { actualAmount: 0, plannedAmount: 0 }
      d.actualAmount += e.amount
      data[e.expense_date] = d
    }
    return data
  }, [dailyData, filtered, filter])

  const grouped = useMemo(() => {
    const map = new Map<string, ExpenseItem[]>()
    for (const e of filtered) {
      const list = map.get(e.expense_date) || []
      list.push(e)
      map.set(e.expense_date, list)
    }
    return [...map.entries()]
  }, [filtered])

  const prevByCategory = useMemo(() => {
    const rec: Record<string, number> = {}
    for (const e of prevExpenses) rec[e.category_name] = (rec[e.category_name] || 0) + e.amount
    return rec
  }, [prevExpenses])

  const usedCategoryIds = new Set(expenses.map((e) => e.category_id))
  const filterCategories = categories.filter((c) => usedCategoryIds.has(c.id))
  const filterName = categories.find((c) => c.id === filter)?.name

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />

      <main className="max-w-2xl mx-auto px-4 py-6 pb-16 space-y-5">
        {/* 月の切り替え */}
        <div className="flex items-center justify-between">
          <button onClick={() => goMonth(-1)} className="p-2 rounded-xl hover:bg-primary-subtle" aria-label="前の月">
            <svg className="w-6 h-6 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-2xl font-display font-medium text-foreground">
            {year}年{month}月
          </h1>
          <button onClick={() => goMonth(1)} className="p-2 rounded-xl hover:bg-primary-subtle" aria-label="次の月">
            <svg className="w-6 h-6 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* 月のまとめ */}
        <section className="bg-gradient-to-br from-secondary via-background-elevated to-background rounded-2xl border border-border p-5">
          <div className="text-sm text-foreground-muted">{filterName ? `${filterName}の出費` : '月の出費'}</div>
          <div className="flex items-baseline gap-1 text-foreground">
            <span className="text-lg font-mono opacity-70">¥</span>
            <span className="text-4xl font-display font-semibold financial-number">{total.toLocaleString()}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground-muted">
            {!filter && monthlyBudget > 0 && (
              <span>
                予算 ¥{monthlyBudget.toLocaleString()} / 残り{' '}
                <span className={monthlyBudget - total < 0 ? 'text-status-error font-semibold' : 'text-foreground font-semibold'}>
                  ¥{(monthlyBudget - total).toLocaleString()}
                </span>
              </span>
            )}
            {prevTotal > 0 && (
              <span>
                前の月より{' '}
                <span className={diff > 0 ? 'text-status-error font-semibold' : 'text-status-success font-semibold'}>
                  {diff > 0 ? '+' : diff < 0 ? '−' : '±'}¥{Math.abs(diff).toLocaleString()}
                </span>
              </span>
            )}
          </div>
        </section>

        {/* カテゴリで絞り込み */}
        {filterCategories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
            <FilterChip active={filter === null} onClick={() => setFilter(null)} label="すべて" />
            {filterCategories.map((c) => (
              <FilterChip key={c.id} active={filter === c.id} onClick={() => setFilter(c.id)} label={c.name} />
            ))}
          </div>
        )}

        {/* カレンダー / 一覧 切り替え */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-border-subtle">
          {(['calendar', 'list'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`py-2 rounded-lg text-sm font-medium transition-smooth ${
                view === v ? 'bg-surface text-foreground shadow-sm' : 'text-foreground-muted'
              }`}
            >
              {v === 'calendar' ? 'カレンダー' : '一覧'}
            </button>
          ))}
        </div>

        {view === 'calendar' ? (
          <Calendar
            year={year}
            month={month}
            dailyData={calendarData}
            monthlyBudget={filter ? 0 : monthlyBudget}
            onDateClick={setSelectedDate}
          />
        ) : (
          <section className="bg-surface rounded-2xl border border-border divide-y divide-border-subtle">
            {grouped.length === 0 ? (
              <p className="text-sm text-foreground-muted text-center py-10">この月の記録はありません</p>
            ) : (
              grouped.map(([date, items]) => (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className="w-full text-left px-4 py-3 hover:bg-secondary/40 transition-smooth"
                >
                  <div className="flex justify-between items-baseline mb-1.5">
                    <span className="text-sm font-semibold text-foreground">{formatDateLabel(date)}</span>
                    <span className="text-sm font-semibold financial-number text-foreground">
                      ¥{items.reduce((s, e) => s + e.amount, 0).toLocaleString()}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {items.map((e) => (
                      <li key={e.id} className="flex items-center gap-2 text-sm">
                        <span className="px-2 py-0.5 rounded-md bg-primary-subtle text-primary text-xs shrink-0">
                          {e.category_name}
                        </span>
                        <span className="flex-1 truncate text-foreground-muted">{e.memo}</span>
                        <span className="financial-number text-foreground">¥{e.amount.toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              ))
            )}
          </section>
        )}

        {!filter && (
          <CategoryBreakdown
            title="カテゴリ別"
            items={summarizeByCategory(expenses)}
            previous={prevExpenses.length > 0 ? prevByCategory : undefined}
          />
        )}
      </main>

      {selectedDate && (
        <DayDetailModal date={selectedDate} onClose={() => setSelectedDate(null)} categories={categories} />
      )}
    </div>
  )
}

function FilterChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border transition-smooth ${
        active ? 'bg-foreground text-white border-foreground' : 'bg-surface text-foreground-muted border-border'
      }`}
    >
      {label}
    </button>
  )
}
