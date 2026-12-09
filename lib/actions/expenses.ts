'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { addDays, getMonthRange, getTodayLocal, getWeekStartJST } from '@/lib/utils/date'

export interface Expense {
  id: string
  amount: number
  category_id: string
  expense_date: string
  memo: string | null
  categories: {
    name: string
  } | null
}

export async function getExpenses(date: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data, error } = await supabase
    .from('expenses')
    .select('id, amount, category_id, expense_date, memo, categories!inner(name)')
    .eq('user_id', user.id)
    .eq('expense_date', date)
    .order('created_at', { ascending: false })

  if (error) throw error

  // データを適切な型に変換
  const expenses = (data || []).map((item: any) => ({
    ...item,
    categories: Array.isArray(item.categories)
      ? item.categories[0]
      : item.categories
  }))

  return expenses as Expense[]
}

export async function getMonthlyExpenses(year: number, month: number) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const endDate = new Date(year, month, 0)
  const endDateStr = `${year}-${String(month).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`

  const { data, error } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', user.id)
    .gte('expense_date', startDate)
    .lte('expense_date', endDateStr)

  if (error) throw error

  return data.reduce((sum, expense) => sum + expense.amount, 0)
}

export async function getWeeklyExpenses() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const startDate = getWeekStartJST()
  const endDate = getTodayLocal()

  const { data, error } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', user.id)
    .gte('expense_date', startDate)
    .lte('expense_date', endDate)

  if (error) throw error

  return data.reduce((sum, expense) => sum + expense.amount, 0)
}

export async function addExpense(formData: {
  amount: number
  category_id: string
  memo: string
  expense_date: string
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data, error } = await supabase
    .from('expenses')
    .insert({
      user_id: user.id,
      amount: formData.amount,
      category_id: formData.category_id,
      memo: formData.memo || null,
      expense_date: formData.expense_date,
    })
    .select('id')
    .single()

  if (error) throw error

  revalidatePath('/')
  revalidatePath('/history')
  return data.id as string
}

export async function deleteExpense(expenseId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', expenseId)
    .eq('user_id', user.id)

  if (error) throw error

  revalidatePath('/')
  revalidatePath('/history')
}

export async function updateExpense(
  expenseId: string,
  formData: {
    amount: number
    category_id: string
    memo: string
    expense_date: string
  }
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('expenses')
    .update({
      amount: formData.amount,
      category_id: formData.category_id,
      memo: formData.memo || null,
      expense_date: formData.expense_date,
      updated_at: new Date().toISOString(),
    })
    .eq('id', expenseId)
    .eq('user_id', user.id)

  if (error) throw error

  revalidatePath('/')
}

export interface ExpenseItem {
  id: string
  amount: number
  category_id: string
  expense_date: string
  memo: string | null
  category_name: string
}

/**
 * 月の出費を明細で取得（新しい日付順）
 */
export async function getMonthlyExpenseList(year: number, month: number) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { start, end } = getMonthRange(year, month)

  const { data, error } = await supabase
    .from('expenses')
    .select('id, amount, category_id, expense_date, memo, categories(name)')
    .eq('user_id', user.id)
    .gte('expense_date', start)
    .lte('expense_date', end)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw error

  type Row = {
    id: string
    amount: number
    category_id: string
    expense_date: string
    memo: string | null
    categories: { name: string } | { name: string }[] | null
  }
  return ((data || []) as Row[]).map((item) => {
    const cat = Array.isArray(item.categories) ? item.categories[0] : item.categories
    return {
      id: item.id,
      amount: item.amount,
      category_id: item.category_id,
      expense_date: item.expense_date,
      memo: item.memo,
      category_name: cat?.name ?? 'カテゴリなし',
    } as ExpenseItem
  })
}

export interface QuickPreset {
  category_id: string
  memo: string
  amount: number
}

/**
 * 直近90日の記録から「よく使うカテゴリ順」と「よく使う組み合わせ」を求める
 */
export async function getUsageStats() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const today = getTodayLocal()
  const { data, error } = await supabase
    .from('expenses')
    .select('category_id, memo, amount')
    .eq('user_id', user.id)
    .gte('expense_date', addDays(today, -90))
    .lte('expense_date', today)

  if (error) throw error

  const categoryCounts: Record<string, number> = {}
  const presetCounts = new Map<string, { preset: QuickPreset; count: number }>()

  for (const row of data || []) {
    categoryCounts[row.category_id] = (categoryCounts[row.category_id] || 0) + 1
    const memo = (row.memo || '').trim()
    if (!memo) continue
    const key = `${row.category_id}|${memo}|${row.amount}`
    const entry = presetCounts.get(key)
    if (entry) entry.count++
    else presetCounts.set(key, { preset: { category_id: row.category_id, memo, amount: row.amount }, count: 1 })
  }

  const presets = [...presetCounts.values()]
    .filter((e) => e.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((e) => e.preset)

  return { categoryCounts, presets }
}
