import type { PriorityLabel, TaskStatus } from '@/types/api'

const wibDateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const wibDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function formatDateTimeWIB(iso: string | null | undefined): string {
  if (!iso) return 'Tanpa tenggat'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak valid'
  return `${wibDateTimeFormatter.format(date)} WIB`
}

export function formatDateWIB(iso: string | null | undefined): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  return wibDateFormatter.format(date)
}

export function isOverdue(deadline: string | null | undefined, status: TaskStatus): boolean {
  if (!deadline || status === 'completed') return false
  const ts = new Date(deadline).getTime()
  return !Number.isNaN(ts) && ts < Date.now()
}

export const PRIORITY_META: Record<
  PriorityLabel,
  {
    label: string
    badgeClass: string
    barClass: string
    textClass: string
  }
> = {
  critical: {
    label: 'Kritis',
    badgeClass: 'border-red-700/70 bg-red-950/70 text-red-300',
    barClass: 'bg-red-600',
    textClass: 'text-red-400',
  },
  high: {
    label: 'Tinggi',
    badgeClass: 'border-amber-500/40 bg-amber-950/50 text-amber-300',
    barClass: 'bg-amber-500',
    textClass: 'text-amber-400',
  },
  medium: {
    label: 'Sedang',
    badgeClass: 'border-sky-500/40 bg-sky-950/50 text-sky-300',
    barClass: 'bg-sky-400',
    textClass: 'text-sky-400',
  },
  low: {
    label: 'Rendah',
    badgeClass: 'border-slate-600/60 bg-slate-800/80 text-slate-300',
    barClass: 'bg-slate-400',
    textClass: 'text-slate-400',
  },
}

export const STATUS_META: Record<
  TaskStatus,
  {
    label: string
    badgeClass: string
  }
> = {
  pending: {
    label: 'Menunggu',
    badgeClass: 'border-slate-600/60 bg-slate-800/80 text-slate-300',
  },
  in_progress: {
    label: 'Dikerjakan',
    badgeClass: 'border-sky-500/40 bg-sky-950/50 text-sky-300',
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300',
  },
}
