'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { addExpense, deleteExpense, QuickPreset } from '@/lib/actions/expenses'
import { Category } from '@/lib/actions/categories'
import { addDays, getTodayLocal } from '@/lib/utils/date'
import { useToast } from './Toast'

interface QuickAddSheetProps {
  categories: Category[] // よく使う順に並んでいる
  presets: QuickPreset[]
}

type DateMode = 'today' | 'yesterday' | 'custom'

export default function QuickAddSheet({ categories, presets }: QuickAddSheetProps) {
  const router = useRouter()
  const toast = useToast()
  const amountRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '')
  const [dateMode, setDateMode] = useState<DateMode>('today')
  const [customDate, setCustomDate] = useState(getTodayLocal())
  const [showMemo, setShowMemo] = useState(false)
  const [memo, setMemo] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? ''

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, isLoading])

  const openSheet = () => {
    setAmount('')
    setMemo('')
    setShowMemo(false)
    setDateMode('today')
    setCustomDate(getTodayLocal())
    setCategoryId(categories[0]?.id || '')
    setOpen(true)
    setTimeout(() => amountRef.current?.focus(), 50)
  }

  const resolveDate = () => {
    const today = getTodayLocal()
    if (dateMode === 'yesterday') return addDays(today, -1)
    if (dateMode === 'custom') return customDate
    return today
  }

  const record = async (data: { amount: number; category_id: string; memo: string; expense_date: string }) => {
    setIsLoading(true)
    try {
      const id = await addExpense(data)
      setOpen(false)
      router.refresh()
      toast.show(`${categoryName(data.category_id)} ¥${data.amount.toLocaleString()} を記録しました`, {
        action: {
          label: '取り消し',
          onClick: async () => {
            try {
              await deleteExpense(id)
              router.refresh()
              toast.show('記録を取り消しました', { kind: 'info' })
            } catch {
              toast.show('取り消しに失敗しました', { kind: 'error' })
            }
          },
        },
      })
    } catch (error) {
      console.error('Error adding expense:', error)
      toast.show('記録に失敗しました', { kind: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const value = parseInt(amount, 10)
    if (!amount || isNaN(value) || value <= 0) {
      toast.show('金額を入力してください', { kind: 'error' })
      amountRef.current?.focus()
      return
    }
    if (!categoryId) {
      toast.show('カテゴリを選んでください', { kind: 'error' })
      return
    }
    record({ amount: value, category_id: categoryId, memo, expense_date: resolveDate() })
  }

  const dateButton = (mode: DateMode, label: string) => (
    <button
      type="button"
      onClick={() => setDateMode(mode)}
      className={`px-4 py-2 rounded-full text-sm font-medium border transition-smooth ${
        dateMode === mode
          ? 'bg-foreground text-white border-foreground'
          : 'bg-background text-foreground-muted border-border'
      }`}
    >
      {label}
    </button>
  )

  return (
    <>
      {/* 固定の＋ボタン */}
      <button
        onClick={openSheet}
        className="fixed z-40 bottom-6 right-1/2 translate-x-1/2 sm:right-8 sm:translate-x-0 flex items-center gap-2 pl-5 pr-6 h-14 rounded-full bg-primary hover:bg-primary-dark text-white shadow-lg transition-smooth active:scale-95"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="出費を記録"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
        </svg>
        <span className="font-semibold">記録する</span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-50 animate-fade-in"
            onClick={() => !isLoading && setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="出費を記録"
            className="fixed inset-x-0 bottom-0 z-50 max-w-2xl mx-auto bg-surface rounded-t-3xl shadow-xl animate-sheet-up max-h-[92vh] overflow-y-auto"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1.5 rounded-full bg-border" />
            </div>

            <form onSubmit={handleSubmit} className="px-5 pt-2 space-y-5">
              {/* よく使う組み合わせ */}
              {presets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-foreground-muted">よく使う（タップですぐ記録）</p>
                  <div className="flex gap-2 overflow-x-auto pb-1 -mx-5 px-5">
                    {presets.map((p) => (
                      <button
                        key={`${p.category_id}-${p.memo}-${p.amount}`}
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          record({ amount: p.amount, category_id: p.category_id, memo: p.memo, expense_date: resolveDate() })
                        }
                        className="shrink-0 px-3 py-2 rounded-xl border border-accent/40 bg-accent-muted/40 text-left disabled:opacity-50"
                      >
                        <div className="text-sm font-medium text-foreground whitespace-nowrap">{p.memo}</div>
                        <div className="text-xs text-foreground-muted whitespace-nowrap">
                          {categoryName(p.category_id)} · ¥{p.amount.toLocaleString()}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 金額 */}
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-foreground-muted font-mono">¥</span>
                <input
                  ref={amountRef}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full pl-12 pr-4 py-4 border-2 border-border rounded-2xl focus:border-primary focus:outline-none text-3xl font-mono text-foreground bg-background financial-number"
                  placeholder="0"
                  disabled={isLoading}
                  aria-label="金額"
                />
              </div>

              {/* カテゴリ */}
              <div className="grid grid-cols-3 gap-2">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className={`py-3 rounded-xl text-sm font-medium border-2 transition-smooth ${
                      categoryId === c.id
                        ? 'bg-primary text-white border-primary'
                        : 'bg-background text-foreground border-border-subtle'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              {/* 日付 */}
              <div className="flex flex-wrap items-center gap-2">
                {dateButton('today', '今日')}
                {dateButton('yesterday', '昨日')}
                {dateButton('custom', '日付を選ぶ')}
                {dateMode === 'custom' && (
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="px-3 py-2 border-2 border-border rounded-xl text-sm bg-background focus:border-primary focus:outline-none"
                  />
                )}
              </div>

              {/* メモ */}
              {showMemo ? (
                <input
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-border rounded-xl focus:border-primary focus:outline-none text-foreground bg-background"
                  placeholder="例: 昼食、コンビニ"
                  autoFocus
                  disabled={isLoading}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setShowMemo(true)}
                  className="text-sm text-primary font-medium"
                >
                  ＋ メモを付ける
                </button>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 rounded-2xl bg-primary hover:bg-primary-dark text-white font-semibold text-lg shadow-sm disabled:opacity-50 transition-smooth"
              >
                {isLoading ? '記録中...' : '記録する'}
              </button>
            </form>
          </div>
        </>
      )}
    </>
  )
}
