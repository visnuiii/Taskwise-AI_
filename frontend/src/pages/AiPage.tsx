import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  History,
  ListChecks,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'
import { PriorityInsightPanel } from '@/components/ai/PriorityInsightPanel'
import { TaskBreakdownPanel } from '@/components/ai/TaskBreakdownPanel'
import { AppShell } from '@/components/layout/AppShell'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Spinner } from '@/components/ui/Spinner'
import { ApiError, aiApi, tasksApi } from '@/lib/api'
import { formatDateTimeWIB } from '@/lib/format'
import type {
  AiRecommendation,
  AiRecommendationType,
  AiStatus,
  PaginationMeta,
  PriorityInsightResponse,
  Task,
  TaskBreakdownResponse,
} from '@/types/api'

type HistoryFilter = 'all' | AiRecommendationType

export function AiPage() {
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')
  const [loadingInit, setLoadingInit] = useState(true)

  const [generatingInsight, setGeneratingInsight] = useState(false)
  const [latestInsight, setLatestInsight] =
    useState<AiRecommendation<PriorityInsightResponse> | null>(null)

  const [generatingBreakdown, setGeneratingBreakdown] = useState(false)
  const [latestBreakdown, setLatestBreakdown] =
    useState<AiRecommendation<TaskBreakdownResponse> | null>(null)

  const [history, setHistory] = useState<AiRecommendation[]>([])
  const [historyMeta, setHistoryMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  })
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all')
  const [historyPage, setHistoryPage] = useState(1)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({})

  const [deleteTarget, setDeleteTarget] = useState<AiRecommendation | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [banner, setBanner] = useState<{ variant: 'success' | 'error'; message: string } | null>(
    null,
  )

  useEffect(() => {
    let active = true
    setLoadingInit(true)

    Promise.all([
      aiApi.status(),
      tasksApi.list({ per_page: 50, sort: 'smart_score_desc' }),
    ])
      .then(([statusRes, tasksRes]) => {
        if (!active) return
        setAiStatus(statusRes.data)
        setTasks(tasksRes.data)

        const firstActive = tasksRes.data.find((t) => t.status !== 'completed') ?? tasksRes.data[0]
        if (firstActive) {
          setSelectedTaskId(String(firstActive.id))
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        const message =
          err instanceof ApiError ? err.message : 'Gagal memuat status Asisten AI dan daftar tugas.'
        setBanner({ variant: 'error', message })
      })
      .finally(() => {
        if (active) {
          setLoadingInit(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true)
    try {
      const res = await aiApi.list({
        type: historyFilter === 'all' ? undefined : historyFilter,
        page: historyPage,
        per_page: 10,
      })
      setHistory(res.data)
      setHistoryMeta(res.meta)
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal memuat riwayat rekomendasi AI.'
      setBanner({ variant: 'error', message })
    } finally {
      setLoadingHistory(false)
    }
  }, [historyFilter, historyPage])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  const activeTasks = useMemo(
    () => tasks.filter((task) => task.status !== 'completed'),
    [tasks],
  )

  const isConfigured = Boolean(aiStatus?.configured)

  const handleGeneratePriorityInsight = async () => {
    if (!isConfigured || generatingInsight || activeTasks.length === 0) return
    setGeneratingInsight(true)
    setBanner(null)

    try {
      const res = await aiApi.generatePriorityInsight()
      setLatestInsight(res.data)
      setBanner({ variant: 'success', message: res.message })
      setHistoryPage(1)
      void loadHistory()
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal menghasilkan analisis prioritas AI.'
      setBanner({ variant: 'error', message })
    } finally {
      setGeneratingInsight(false)
    }
  }

  const handleGenerateTaskBreakdown = async () => {
    if (!isConfigured || generatingBreakdown || !selectedTaskId) return
    setGeneratingBreakdown(true)
    setBanner(null)

    try {
      const res = await aiApi.generateBreakdown(Number(selectedTaskId))
      setLatestBreakdown(res.data)
      setBanner({ variant: 'success', message: res.message })
      setHistoryPage(1)
      void loadHistory()
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal menghasilkan breakdown subtugas AI.'
      setBanner({ variant: 'error', message })
    } finally {
      setGeneratingBreakdown(false)
    }
  }

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      const res = await aiApi.remove(deleteTarget.id)
      setBanner({ variant: 'success', message: res.message })
      if (latestInsight?.id === deleteTarget.id) setLatestInsight(null)
      if (latestBreakdown?.id === deleteTarget.id) setLatestBreakdown(null)
      setDeleteTarget(null)
      await loadHistory()
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal menghapus riwayat rekomendasi AI.'
      setBanner({ variant: 'error', message })
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AppShell
      title="Asisten AI"
      subtitle="Analisis urutan prioritas SMART dan pemecahan subtugas berbasis Gemini AI"
      actions={
        aiStatus ? (
          <Badge
            className={
              aiStatus.configured
                ? 'border-emerald-500/40 bg-emerald-950/50 px-2.5 py-1 text-emerald-300'
                : 'border-amber-500/40 bg-amber-950/50 px-2.5 py-1 text-amber-300'
            }
          >
            <Cpu className="h-3.5 w-3.5" />
            {aiStatus.configured ? `Aktif · ${aiStatus.model}` : 'Belum Dikonfigurasi'}
          </Badge>
        ) : null
      }
    >
      <div className="space-y-6">
        {banner && (
          <Alert
            variant={banner.variant}
            message={banner.message}
            onClose={() => setBanner(null)}
          />
        )}

        {!loadingInit && aiStatus && !aiStatus.configured && (
          <Card className="border-amber-500/40 bg-amber-950/15">
            <CardContent className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-200">
                  Integrasi Gemini AI Belum Dikonfigurasi
                </p>
                <p className="text-xs leading-5 text-amber-100/80">
                  Tambahkan <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">GEMINI_API_KEY</code>{' '}
                  dan <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">GEMINI_MODEL</code>{' '}
                  pada file <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">backend/.env</code>, lalu
                  restart proses <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">php artisan serve</code>.
                </p>
              </div>
              <Badge className="shrink-0 border-amber-500/40 bg-amber-950/60 text-amber-300">
                Server-Side Only
              </Badge>
            </CardContent>
          </Card>
        )}

        {/* Grid 2 Panel Aksi Utama */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Panel 1: Analisis Prioritas SMART */}
          <Card className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-red-400" />
                    <h2 className="text-sm font-semibold text-white">Analisis Prioritas SMART</h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    Evaluasi hingga 10 tugas aktif teratas untuk menyusun strategi fokus mingguan.
                  </p>
                </div>
                <Badge className="shrink-0 border-slate-700/80 bg-[#060a12] font-mono text-slate-300">
                  {activeTasks.length} tugas aktif
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-3">
                <p className="text-xs leading-5 text-slate-400">
                  AI hanya menerima ringkasan tugas (tanpa email atau kredensial akun) untuk
                  memberi rekomendasi urutan kerja dan peringatan risiko tenggat.
                </p>

                <Button
                  variant="primary"
                  loading={generatingInsight}
                  disabled={!isConfigured || loadingInit || generatingInsight || activeTasks.length === 0}
                  onClick={() => {
                    void handleGeneratePriorityInsight()
                  }}
                  className="w-full sm:w-auto"
                >
                  <Sparkles className="h-4 w-4" />
                  Analisis Prioritas Sekarang
                </Button>
              </div>

              {latestInsight && <PriorityInsightPanel recommendation={latestInsight} />}
            </CardContent>
          </Card>

          {/* Panel 2: Breakdown Subtugas Tugas */}
          <Card className="flex flex-col">
            <CardHeader>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-red-400" />
                  <h2 className="text-sm font-semibold text-white">Breakdown Subtugas Tugas</h2>
                </div>
                <p className="text-xs text-slate-400">
                  Pecah satu tugas menjadi langkah konkret berdurasi terukur dan tips pengerjaan.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="ai-task-select"
                    className="block text-xs font-medium tracking-wide text-slate-300"
                  >
                    Pilih Tugas
                  </label>
                  <select
                    id="ai-task-select"
                    value={selectedTaskId}
                    disabled={loadingInit || tasks.length === 0}
                    onChange={(e) => setSelectedTaskId(e.target.value)}
                    className="block w-full rounded-lg border border-slate-800 bg-[#060a12] px-3 py-2.5 text-sm text-[#f1f5f9] transition-colors hover:border-slate-700 focus:border-red-600 focus:outline-none disabled:opacity-50"
                  >
                    {tasks.length === 0 ? (
                      <option value="">Belum ada tugas tersedia</option>
                    ) : (
                      tasks.map((task) => {
                        const scoreText =
                          task.smart_score !== null ? task.smart_score.toFixed(1) : '-'
                        const statusText = task.status === 'completed' ? ' [Selesai]' : ''
                        return (
                          <option key={task.id} value={task.id}>
                            [{scoreText}] {task.title}
                            {statusText}
                          </option>
                        )
                      })
                    )}
                  </select>
                </div>

                <Button
                  variant="primary"
                  loading={generatingBreakdown}
                  disabled={!isConfigured || !selectedTaskId || loadingInit || generatingBreakdown}
                  onClick={() => {
                    void handleGenerateTaskBreakdown()
                  }}
                  className="w-full sm:w-auto"
                >
                  <Sparkles className="h-4 w-4" />
                  Buat Breakdown Subtugas
                </Button>
              </div>

              {latestBreakdown && <TaskBreakdownPanel recommendation={latestBreakdown} />}
            </CardContent>
          </Card>
        </div>

        {/* Riwayat Rekomendasi Tersimpan */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-red-400" />
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Riwayat Rekomendasi Tersimpan
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Tinjau ulang hasil AI sebelumnya tanpa memanggil API ulang.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'priority_insight', label: 'Analisis Prioritas' },
                    { key: 'task_breakdown', label: 'Breakdown Tugas' },
                  ] as const
                ).map((tab) => {
                  const active = historyFilter === tab.key
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setHistoryFilter(tab.key)
                        setHistoryPage(1)
                      }}
                      className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-red-700/60 bg-red-950/50 text-white'
                          : 'border-slate-800 bg-[#060a12] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {loadingHistory ? (
              <div className="flex items-center justify-center gap-3 py-10 text-xs text-slate-400">
                <Spinner size="md" className="text-red-500" />
                <span>Memuat riwayat rekomendasi AI...</span>
              </div>
            ) : history.length === 0 ? (
              <div className="rounded-xl border border-slate-800/80 bg-[#060a12]/70 px-5 py-10 text-center text-sm text-slate-400">
                Belum ada riwayat rekomendasi AI tersimpan pada kategori ini.
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item) => {
                  const expanded = Boolean(expandedIds[item.id])
                  const isBreakdown = item.type === 'task_breakdown'

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-800/90 bg-[#0c1322]/70 p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              className={
                                isBreakdown
                                  ? 'border-sky-500/40 bg-sky-950/50 text-sky-300'
                                  : 'border-red-700/60 bg-red-950/50 text-red-300'
                              }
                            >
                              {isBreakdown ? 'Breakdown Tugas' : 'Analisis Prioritas'}
                            </Badge>
                            {item.model_name && (
                              <span className="font-mono text-[11px] text-slate-400">
                                {item.model_name}
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500">
                              {formatDateTimeWIB(item.created_at)}
                            </span>
                          </div>

                          <p className="truncate text-sm font-medium text-white">
                            {item.prompt_summary ??
                              item.task?.title ??
                              `Rekomendasi #${item.id}`}
                          </p>
                          {item.task && (
                            <p className="text-xs text-slate-400">
                              Tugas terkait: <span className="text-slate-200">{item.task.title}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => toggleExpand(item.id)}
                          >
                            {expanded ? (
                              <>
                                <ChevronUp className="h-3.5 w-3.5" />
                                Tutup
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5" />
                                Lihat
                              </>
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Hapus riwayat ${item.id}`}
                            onClick={() => setDeleteTarget(item)}
                            className="px-2.5 text-red-400 hover:bg-red-950/50 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="mt-4">
                          {isBreakdown ? (
                            <TaskBreakdownPanel
                              recommendation={item as AiRecommendation<TaskBreakdownResponse>}
                            />
                          ) : (
                            <PriorityInsightPanel
                              recommendation={item as AiRecommendation<PriorityInsightResponse>}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {historyMeta.last_page > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                <span>
                  Halaman <span className="font-medium text-white">{historyMeta.current_page}</span>{' '}
                  dari <span className="font-medium text-white">{historyMeta.last_page}</span> • Total{' '}
                  <span className="font-medium text-white">{historyMeta.total}</span> riwayat
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={historyMeta.current_page <= 1}
                    onClick={() => setHistoryPage((prev) => Math.max(1, prev - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Sebelumnya
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={historyMeta.current_page >= historyMeta.last_page}
                    onClick={() =>
                      setHistoryPage((prev) => Math.min(historyMeta.last_page, prev + 1))
                    }
                  >
                    Berikutnya
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          void handleConfirmDelete()
        }}
        loading={deleting}
        title="Hapus Riwayat AI?"
        description={`Anda yakin ingin menghapus riwayat "${deleteTarget?.prompt_summary ?? 'Rekomendasi AI'}"?`}
        confirmLabel="Ya, Hapus"
      />
    </AppShell>
  )
}
