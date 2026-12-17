import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  ListTodo,
  RefreshCw,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import { ApiError, dashboardApi } from '@/lib/api'
import {
  PRIORITY_META,
  STATUS_META,
  formatDateTimeWIB,
  isOverdue,
} from '@/lib/format'
import type { DashboardSummary, PriorityLabel } from '@/types/api'

const PRIORITY_ORDER: PriorityLabel[] = ['critical', 'high', 'medium', 'low']

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSummary = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await dashboardApi.summary()
      setSummary(res.data)
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Gagal memuat ringkasan dashboard dari server.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSummary()
  }, [loadSummary])

  const activePriorityTotal = summary
    ? PRIORITY_ORDER.reduce((acc, key) => acc + (summary.priority_counts[key] ?? 0), 0)
    : 0

  const metrics = summary
    ? [
        {
          label: 'Total Tugas',
          value: summary.total_tasks,
          icon: ListTodo,
          accent: 'text-slate-200',
          box: 'border-slate-700/80 bg-slate-800/60 text-slate-300',
        },
        {
          label: 'Sedang Dikerjakan',
          value: summary.in_progress_tasks,
          icon: Flame,
          accent: 'text-sky-400',
          box: 'border-sky-500/30 bg-sky-950/40 text-sky-400',
        },
        {
          label: 'Jatuh Tempo <= 3 Hari',
          value: summary.due_soon_tasks,
          icon: Clock,
          accent: 'text-amber-400',
          box: 'border-amber-500/30 bg-amber-950/40 text-amber-400',
        },
        {
          label: 'Terlambat',
          value: summary.overdue_tasks,
          icon: AlertTriangle,
          accent: 'text-red-400',
          box: 'border-red-700/50 bg-red-950/50 text-red-400',
        },
        {
          label: 'Mata Kuliah',
          value: summary.total_courses,
          icon: BookOpen,
          accent: 'text-slate-200',
          box: 'border-slate-700/80 bg-slate-800/60 text-slate-300',
        },
        {
          label: 'Selesai',
          value: summary.completed_tasks,
          icon: CheckCircle2,
          accent: 'text-emerald-400',
          box: 'border-emerald-500/30 bg-emerald-950/40 text-emerald-400',
        },
      ]
    : []

  return (
    <AppShell
      title="Dashboard Prioritas"
      subtitle="Ringkasan beban tugas akademik dan peringkat skor SMART aktif"
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          onClick={() => {
            void loadSummary()
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Muat Ulang
        </Button>
      }
    >
      {loading && !summary ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-slate-800/80 bg-[#0c1322] p-8">
          <Spinner size="lg" className="text-red-500" />
          <p className="text-sm text-slate-400">Memuat ringkasan dashboard...</p>
        </div>
      ) : error && !summary ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
            <p className="text-sm text-red-300">{error}</p>
            <Button variant="primary" size="sm" onClick={() => void loadSummary()}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      ) : summary ? (
        <div className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-700/60 bg-red-950/40 px-4 py-2.5 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          {/* Kartu Metrik */}
          <section
            aria-label="Ringkasan metrik tugas"
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6"
          >
            {metrics.map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.label} className="transition-colors hover:border-slate-700">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-400">{item.label}</span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${item.box}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <p className={`mt-3 text-2xl font-semibold tracking-tight ${item.accent}`}>
                      {item.value}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Distribusi Prioritas SMART */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Distribusi Prioritas</h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Tugas aktif yang belum selesai ({activePriorityTotal})
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {PRIORITY_ORDER.map((key) => {
                  const count = summary.priority_counts[key] ?? 0
                  const pct =
                    activePriorityTotal > 0 ? Math.round((count / activePriorityTotal) * 100) : 0
                  const meta = PRIORITY_META[key]

                  return (
                    <div key={key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-slate-200">
                          <span className={`h-2 w-2 rounded-full ${meta.barClass}`} />
                          {meta.label}
                        </span>
                        <span className="font-mono text-slate-400">
                          {count} tugas ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}

                <div className="border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                  Menunggu: <span className="font-medium text-slate-200">{summary.pending_tasks}</span>{' '}
                  · Dikerjakan:{' '}
                  <span className="font-medium text-slate-200">{summary.in_progress_tasks}</span> ·
                  Selesai: <span className="font-medium text-slate-200">{summary.completed_tasks}</span>
                </div>
              </CardContent>
            </Card>

            {/* 5 Tugas Prioritas Tertinggi */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      5 Tugas Prioritas Tertinggi
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Diurutkan berdasarkan skor SMART tertinggi dan tenggat terdekat
                    </p>
                  </div>
                  <Link
                    to="/tasks"
                    className="text-xs font-medium text-red-400 transition-colors hover:text-red-300"
                  >
                    Lihat semua tugas →
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {summary.top_tasks.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-slate-400">
                    Belum ada tugas aktif yang menunggu atau sedang dikerjakan.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/80">
                    {summary.top_tasks.map((task, index) => {
                      const priorityMeta = task.priority_label
                        ? PRIORITY_META[task.priority_label]
                        : PRIORITY_META.low
                      const statusMeta = STATUS_META[task.status]
                      const overdue = isOverdue(task.deadline, task.status)

                      return (
                        <div
                          key={task.id}
                          className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#16213a]/60 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs text-slate-500">
                                #{index + 1}
                              </span>
                              {task.course && (
                                <span className="inline-flex items-center gap-1.5 rounded border border-slate-700/80 bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: task.course.color }}
                                  />
                                  {task.course.code ?? task.course.name}
                                </span>
                              )}
                              <Badge className={statusMeta.badgeClass}>{statusMeta.label}</Badge>
                            </div>
                            <Link
                              to="/tasks"
                              className="block truncate text-sm font-medium text-white transition-colors hover:text-red-400"
                            >
                              {task.title}
                            </Link>
                            <p
                              className={`text-xs ${
                                overdue ? 'font-medium text-red-400' : 'text-slate-400'
                              }`}
                            >
                              Tenggat: {formatDateTimeWIB(task.deadline)}
                              {overdue ? ' (Terlambat)' : ''}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
                            <Badge className={priorityMeta.badgeClass}>
                              {priorityMeta.label}
                            </Badge>
                            <div className="min-w-[68px] rounded-lg border border-slate-800 bg-[#060a12] px-3 py-1.5 text-right">
                              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                                SMART
                              </p>
                              <p className={`font-mono text-sm font-semibold ${priorityMeta.textClass}`}>
                                {task.smart_score !== null ? task.smart_score.toFixed(2) : '-'}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </AppShell>
  )
}
