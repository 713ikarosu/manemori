import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getMonthlyBudget } from '@/lib/actions/budgets'
import { getMonthlyDataByDay } from '@/lib/actions/calendar'
import { getCategories } from '@/lib/actions/categories'
import { getMonthlyExpenseList } from '@/lib/actions/expenses'
import { getTodayLocal, prevMonthOf } from '@/lib/utils/date'
import HistoryClient from '@/components/HistoryClient'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: '履歴',
  description: 'カレンダー形式で過去の出費を確認できます。',
}

interface HistoryPageProps {
  searchParams: Promise<{ year?: string; month?: string }>
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const params = await searchParams

  // 日本時間の今日の日付を取得
  const todayStr = getTodayLocal() // "2025-11-13"
  const [defaultYear, defaultMonth] = todayStr.split('-').map(Number)

  const year = params.year ? parseInt(params.year) : defaultYear
  const month = params.month ? parseInt(params.month) : defaultMonth

  const prev = prevMonthOf(year, month)

  const [monthlyBudget, dailyData, categories, expenses, prevExpenses] = await Promise.all([
    getMonthlyBudget(year, month),
    getMonthlyDataByDay(year, month),
    getCategories(),
    getMonthlyExpenseList(year, month),
    getMonthlyExpenseList(prev.year, prev.month),
  ])

  return (
    <HistoryClient
      user={user}
      year={year}
      month={month}
      monthlyBudget={monthlyBudget}
      dailyData={dailyData}
      expenses={expenses}
      prevExpenses={prevExpenses}
      categories={categories}
    />
  )
}
