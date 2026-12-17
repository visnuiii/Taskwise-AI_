import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

export type AlertVariant = 'success' | 'error' | 'info'

interface AlertProps {
  variant?: AlertVariant
  message: string
  onClose?: () => void
  className?: string
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: typeof CheckCircle2 }
> = {
  success: {
    container: 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200',
    icon: CheckCircle2,
  },
  error: {
    container: 'border-red-700/60 bg-red-950/50 text-red-200',
    icon: AlertTriangle,
  },
  info: {
    container: 'border-sky-500/40 bg-sky-950/40 text-sky-200',
    icon: Info,
  },
}

export function Alert({ variant = 'info', message, onClose, className = '' }: AlertProps) {
  const style = VARIANT_STYLES[variant]
  const Icon = style.icon

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs leading-5 ${style.container} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="cursor-pointer rounded p-0.5 opacity-75 transition-opacity hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
