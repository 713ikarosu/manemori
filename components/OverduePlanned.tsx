'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { confirmPlannedExpense, deletePlannedExpense, PlannedExpense } from '@/lib/actions/plannedExpenses'
import { formatDateLabel } from '@/lib/utils/date'
import { useToast } from './Toast'

interface OverduePlannedProps {
  items: PlannedExpense[]
}

export default function OverduePlanned({ items }: OverduePlannedProps) {
  if (items.length === 0) return null

  return (
    <section className="bg-accent-muted/40 rounded-2xl border border-accent/30 p-5 animate-fade-in">
      <h2 className="text-base font-medium text-foreground mb-1">この予定、使った？</h2>
      <p className="text-xs text-foreground-muted mb-4">
        日付を過ぎた出費予定です。答えるまでは「予定込みの残り」から引いたままにしています
      </p>
      <div className="space-y-3">
        {items.map((item) => (
          <OverdueItem key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}

function OverdueItem({ item }: { item: PlannedExpense }) {
  const router = useRouter()
  const toast = useToast()
  const [amount, setAmount] = useState(String(item.amount))
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleUsed = async () => {
    const value = parseInt(amount, 10)
    if (isNaN(value) || value <= 0) {
      toast.show('金額を入力してください', { kind: 'error' })
      return
    }
    setBusy(true)
    try {
      await confirmPlannedExpense(item.id, value)
      router.refresh()
      toast.show(`¥${value.toLocaleString()} を出費として記録しました`)
    } catch (error) {
      console.error(error)
      toast.show('記録に失敗しました', { kind: 'error' })
      setBusy(false)
    }
  }

  const handleNotUsed = async () => {
    setBusy(true)
    try {
      await deletePlannedExpense(item.id)
      router.refresh()
      toast.show('予定を消しました', { kind: 'info' })
    } catch (error) {
      console.error(error)
      toast.show('削除に失敗しました', { kind: 'error' })
      setBusy(false)
    }
  }

  return (
    <div className="bg-surface rounded-xl border border-border-subtle p-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="text-xs text-foreground-muted">
            {formatDateLabel(item.planned_date)} · {item.categories?.name || 'カテゴリなし'}
          </div>
          {item.memo && <div className="text-sm text-foreground truncate">{item.memo}</div>}
        </div>
        {editing ? (
          <input
            type="text"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
            className="w-28 px-2 py-1 border-2 border-primary rounded-lg text-right font-mono"
            autoFocus
          />
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="text-lg font-semibold financial-number text-foreground underline decoration-dotted underline-offset-4"
            aria-label="金額を直す"
          >
            ¥{parseInt(amount || '0', 10).toLocaleString()}
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleNotUsed}
          disabled={busy}
          className="flex-1 py-2.5 rounded-lg border border-border bg-background text-sm font-medium text-foreground-muted disabled:opacity-50"
        >
          使わなかった
        </button>
        <button
          onClick={handleUsed}
          disabled={busy}
          className="flex-1 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-50"
        >
          使った
        </button>
      </div>
    </div>
  )
}
