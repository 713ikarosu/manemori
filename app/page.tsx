import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getMonthlyBudget } from '@/lib/actions/budgets'
import {
  getExpenses,
  getMonthlyExpenseList,
  getUsageStats,
  getWeeklyExpenses,
} from '@/lib/actions/expenses'
import { getMonthlyPlannedExpenses } from '@/lib/actions/plannedExpenses'
import { getCategories } from '@/lib/actions/categories'
import { getMonthRange, getTodayLocal, getTodayPartsJST } from '@/lib/utils/date'
import RemainingSection from '@/components/RemainingSection'
import QuickAddSheet from '@/components/QuickAddSheet'
import TodayExpenses from '@/components/TodayExpenses'
import PlannedExpenses from '@/components/PlannedExpenses'
import OverduePlanned from '@/components/OverduePlanned'
import CategoryBreakdown, { summarizeByCategory } from '@/components/CategoryBreakdown'
import Header from '@/components/Header'
import Link from 'next/link'

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // サーバーはUTCで動くため、年月日は必ず日本時間で求める
  const { year, month, day } = getTodayPartsJST()
  const todayStr = getTodayLocal()
  const { daysInMonth } = getMonthRange(year, month)

  const [monthlyBudget, monthList, weeklyExpenses, todayExpenses, plannedExpenses, categories, usage] =
    await Promise.all([
      getMonthlyBudget(year, month),
      getMonthlyExpenseList(year, month),
      getWeeklyExpenses(),
      getExpenses(todayStr),
      getMonthlyPlannedExpenses(year, month),
      getCategories(),
      getUsageStats(),
    ])

  const monthSpent = monthList.reduce((sum, e) => sum + e.amount, 0)
  const todayTotal = todayExpenses.reduce((sum, exp) => sum + exp.amount, 0)

  // 未回答の予定（過ぎたものも含む）は残りから引いたままにする
  const plannedTotal = plannedExpenses.reduce((sum, exp) => sum + exp.amount, 0)
  const overduePlanned = plannedExpenses.filter((p) => p.planned_date < todayStr)
  const upcomingPlanned = plannedExpenses.filter((p) => p.planned_date >= todayStr)

  const weeklyAverageBudget = Math.floor((monthlyBudget / daysInMonth) * 7)
  const weekRemaining = weeklyAverageBudget - weeklyExpenses

  // よく使う順（同数なら設定の並び順）
  const orderedCategories = [...categories].sort(
    (a, b) => (usage.categoryCounts[b.id] || 0) - (usage.categoryCounts[a.id] || 0) || a.sort_order - b.sort_order
  )

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />

      <main className="max-w-2xl mx-auto px-4 py-6 pb-32 space-y-5">
        <RemainingSection
          year={year}
          month={month}
          day={day}
          daysInMonth={daysInMonth}
          budget={monthlyBudget}
          monthSpent={monthSpent}
          plannedTotal={plannedTotal}
          weekRemaining={weekRemaining}
          todayTotal={todayTotal}
        />

        <OverduePlanned items={overduePlanned} />

        <TodayExpenses expenses={todayExpenses} categories={orderedCategories} />

        <CategoryBreakdown title={`${month}月のカテゴリ別`} items={summarizeByCategory(monthList)} />

        <PlannedExpenses
          plannedExpenses={upcomingPlanned}
          categories={orderedCategories}
          year={year}
          month={month}
        />

        <div className="text-center">
          <Link
            href="/history"
            className="inline-block text-primary font-semibold px-6 py-3 rounded-xl border border-primary/30 hover:bg-primary-subtle transition-smooth"
          >
            履歴を見る →
          </Link>
        </div>
      </main>

      <QuickAddSheet categories={orderedCategories} presets={usage.presets} />
    </div>
  )
}
