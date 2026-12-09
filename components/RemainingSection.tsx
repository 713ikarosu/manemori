import BudgetSection from './BudgetSection'

interface RemainingSectionProps {
  year: number
  month: number
  day: number
  daysInMonth: number
  budget: number
  monthSpent: number
  plannedTotal: number
  weekRemaining: number
  todayTotal: number
}

export default function RemainingSection({
  year,
  month,
  day,
  daysInMonth,
  budget,
  monthSpent,
  plannedTotal,
  weekRemaining,
  todayTotal,
}: RemainingSectionProps) {
  const monthRemaining = budget - monthSpent
  const remainingWithPlanned = monthRemaining - plannedTotal
  const daysLeft = daysInMonth - day + 1
  const perDay = Math.max(0, Math.floor(remainingWithPlanned / daysLeft))

  const elapsedPct = Math.round((day / daysInMonth) * 100)
  const usedPct = budget > 0 ? Math.round((monthSpent / budget) * 100) : 0

  const status =
    monthRemaining < 0
      ? { text: 'text-status-error', bar: 'bg-status-error', label: '予算オーバー' }
      : usedPct > elapsedPct + 10
        ? { text: 'text-status-warning', bar: 'bg-status-warning', label: 'ちょっと使いすぎ' }
        : { text: 'text-status-success', bar: 'bg-status-success', label: 'いいペース' }

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-secondary via-background-elevated to-background rounded-2xl border border-border p-6 animate-fade-in">
      <div className="flex justify-center mb-4">
        <BudgetSection year={year} month={month} budgetAmount={budget} />
      </div>

      {/* 今月の残り */}
      <div className="text-center mb-5">
        <h2 className="text-sm font-medium text-foreground-muted mb-1">今月の残り</h2>
        <div className={`inline-flex items-baseline gap-1 ${status.text}`}>
          <span className="text-xl font-mono opacity-70">¥</span>
          <span className="text-6xl font-display font-semibold tracking-tight financial-number">
            {monthRemaining.toLocaleString()}
          </span>
        </div>
      </div>

      {/* 月の経過と予算の消化 */}
      {budget > 0 && (
        <div className="mb-5">
          <div className="relative h-3 rounded-full bg-border-subtle overflow-visible">
            <div
              className={`absolute inset-y-0 left-0 rounded-full ${status.bar}`}
              style={{ width: `${Math.min(usedPct, 100)}%` }}
            />
            <div
              className="absolute -top-1 -bottom-1 w-0.5 bg-foreground/60 rounded"
              style={{ left: `${elapsedPct}%` }}
              aria-hidden
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-foreground-muted">
            <span>
              使った <span className={`font-semibold ${status.text}`}>{usedPct}%</span>
            </span>
            <span className={`font-medium ${status.text}`}>{status.label}</span>
            <span>
              月の経過 <span className="font-semibold text-foreground">{elapsedPct}%</span>
            </span>
          </div>
        </div>
      )}

      {/* 1日あたり */}
      <div className="mb-4 p-4 rounded-xl bg-surface/80 border border-border-subtle flex items-baseline justify-between">
        <div>
          <div className="text-sm font-medium text-foreground">月末まで1日あたり</div>
          <div className="text-xs text-foreground-muted">
            残り{daysLeft}日{plannedTotal > 0 && '・予定を引いて計算'}
          </div>
        </div>
        <div className="flex items-baseline gap-1 text-foreground">
          <span className="text-sm font-mono opacity-70">¥</span>
          <span className="text-3xl font-display font-semibold financial-number">{perDay.toLocaleString()}</span>
        </div>
      </div>

      {/* 小さい数字 */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <SmallStat label="予定込みの残り" value={remainingWithPlanned} negativeRed />
        <SmallStat label="今週の残り" value={weekRemaining} negativeRed />
        <SmallStat label="今日使った" value={todayTotal} />
      </div>
    </section>
  )
}

function SmallStat({ label, value, negativeRed }: { label: string; value: number; negativeRed?: boolean }) {
  return (
    <div className="rounded-xl bg-surface/60 border border-border-subtle py-3 px-1">
      <div className="text-[11px] text-foreground-muted mb-1">{label}</div>
      <div
        className={`text-base font-semibold financial-number ${
          negativeRed && value < 0 ? 'text-status-error' : 'text-foreground'
        }`}
      >
        ¥{value.toLocaleString()}
      </div>
    </div>
  )
}
