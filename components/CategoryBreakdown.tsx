interface CategoryBreakdownProps {
  title: string
  items: { name: string; amount: number }[]
  previous?: Record<string, number> // カテゴリ名 → 前月の合計
}

const BAR_COLORS = ['#7a8f65', '#d4a574', '#7a8f9e', '#c97064', '#9db088', '#b39ddb', '#e0b0a0', '#8fb3a8']

export function summarizeByCategory(list: { category_name: string; amount: number }[]) {
  const map = new Map<string, number>()
  for (const e of list) map.set(e.category_name, (map.get(e.category_name) || 0) + e.amount)
  return [...map.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount)
}

export default function CategoryBreakdown({ title, items, previous }: CategoryBreakdownProps) {
  const total = items.reduce((s, i) => s + i.amount, 0)

  return (
    <section className="bg-surface rounded-2xl border border-border p-5 animate-fade-in">
      <h2 className="text-lg font-display font-medium text-foreground mb-4">{title}</h2>

      {items.length === 0 ? (
        <p className="text-sm text-foreground-muted text-center py-6">まだ記録がありません</p>
      ) : (
        <>
          {/* 割合の帯 */}
          <div className="flex h-3 rounded-full overflow-hidden mb-4">
            {items.map((item, i) => (
              <div
                key={item.name}
                style={{ width: `${(item.amount / total) * 100}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }}
              />
            ))}
          </div>

          <ul className="space-y-2.5">
            {items.map((item, i) => {
              const pct = Math.round((item.amount / total) * 100)
              const prev = previous?.[item.name]
              const diff = prev !== undefined ? item.amount - prev : undefined
              return (
                <li key={item.name} className="flex items-center gap-3">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }}
                  />
                  <span className="flex-1 text-sm text-foreground">{item.name}</span>
                  {diff !== undefined && diff !== 0 && (
                    <span className={`text-xs ${diff > 0 ? 'text-status-error' : 'text-status-success'}`}>
                      {diff > 0 ? '+' : '−'}¥{Math.abs(diff).toLocaleString()}
                    </span>
                  )}
                  <span className="text-xs text-foreground-muted w-9 text-right">{pct}%</span>
                  <span className="text-sm font-semibold financial-number w-24 text-right">
                    ¥{item.amount.toLocaleString()}
                  </span>
                </li>
              )
            })}
          </ul>
          {previous && <p className="text-[11px] text-foreground-muted mt-3">赤・緑の数字は前の月との差</p>}
        </>
      )}
    </section>
  )
}
