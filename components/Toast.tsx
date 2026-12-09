'use client'

import { createContext, useCallback, useContext, useRef, useState } from 'react'

type ToastKind = 'success' | 'error' | 'info'

interface ToastAction {
  label: string
  onClick: () => void | Promise<void>
}

interface ToastItem {
  id: number
  message: string
  kind: ToastKind
  action?: ToastAction
}

interface ToastContextValue {
  show: (message: string, options?: { kind?: ToastKind; action?: ToastAction; durationMs?: number }) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const show = useCallback<ToastContextValue['show']>(
    (message, options = {}) => {
      const id = nextId.current++
      const { kind = 'success', action, durationMs = action ? 5000 : 2500 } = options
      setToasts((prev) => [...prev.slice(-2), { id, message, kind, action }])
      setTimeout(() => dismiss(id), durationMs)
    },
    [dismiss]
  )

  const kindStyle: Record<ToastKind, string> = {
    success: 'bg-foreground text-white',
    error: 'bg-status-error text-white',
    info: 'bg-foreground text-white',
  }

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        className="fixed left-0 right-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-4 max-w-md w-full px-4 py-3 rounded-xl shadow-lg animate-fade-in ${kindStyle[t.kind]}`}
          >
            <span className="flex-1 text-sm">{t.message}</span>
            {t.action && (
              <button
                onClick={async () => {
                  dismiss(t.id)
                  await t.action!.onClick()
                }}
                className="text-sm font-semibold text-accent-muted underline underline-offset-2"
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
