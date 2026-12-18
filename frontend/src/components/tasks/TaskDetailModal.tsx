import { useEffect, useState } from 'react'
import { Clock, Cpu, Pencil, RefreshCw, Sparkles, Trash2, Users } from 'lucide-react'
import { TaskBreakdownPanel } from '@/components/ai/TaskBreakdownPanel'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { Spinner } from '@/components/ui/Spinner'
import { ApiError, aiApi } from '@/lib/api'
import { PRIORITY_META, STATUS_META, formatDateTimeWIB } from '@/lib/format'
import { getDeadlineUrgency } from '@/lib/smart'
import type { AiRecommendation, AiStatus, Task, TaskBreakdownResponse } from '@/types/api'

interface TaskDetailModalProps {
  open: boolean
  onClose: () => void
  task: Task | null
  onEdit: (task: Task) => void
}

export function TaskDetailModal({ open, onClose, task, onEdit }: TaskDetailModalProps) {
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null)
  const [breakdown, setBreakdown] = useState<AiRecommendation<TaskBreakdownResponse> | null>(null)
  const [loadingAi, setLoadingAi] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!open || !task) return

    let active = true
    setLoadingAi(true)
    setAiError(null)
    setBreakdown(null)
    setConfirmDeleteOpen(false)

    Promise.all([
      aiApi.status(),
      aiApi.list({ type: 'task_breakdown', task_id: task.id, per_page: 1 }),
    ])
      .then(([statusRes, listRes]) => {
        if (!active) return
        setAiStatus(statusRes.data)
        const latest = listRes.data[0] as AiRecommendation<TaskBreakdownResponse> | undefined
        setBreakdown(latest ?? null)
      })
      .catch((err: unknown) => {
        if (!active) return
        const message =
          err instanceof ApiError
            ? err.message
            : 'Gagal memuat status dan riwayat AI untuk tugas ini.'
        setAiError(message)
      })
      .finally(() => {
        if (active) {
          setLoadingAi(false)
        }
      })

    return () => {
      active = false
    }
  }, [open, task])

  if (!task) return null

  const priorityMeta = task.priority_label
    ? PRIORITY_META[task.priority_label]
    : PRIORITY_META.low
  const statusMeta = STATUS_META[task.status]
  const urgency = getDeadlineUrgency(task.deadline, task.status)
  const isConfigured = Boolean(aiStatus?.configured)

  const handleGenerateBreakdown = async () => {
    if (!isConfigured || generating) return
    setGenerating(true)
    setAiError(null)
    try {
      const res = await aiApi.generateBreakdown(task.id)
      setBreakdown(res.data)
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Gagal menghasilkan breakdown tugas dari Gemini AI.'
      setAiError(message)
    } finally {
      setGenerating(false)
    }
  }

  const handleConfirmDeleteBreakdown = async () => {
    if (!breakdown || deleting) return
    setDeleting(true)
    setAiError(null)
    try {
      await aiApi.remove(breakdown.id)
      setBreakdown(null)
      setConfirmDeleteOpen(false)
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal menghapus riwayat breakdown AI.'
      setAiError(message)
      setConfirmDeleteOpen(false)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={task.title}
        subtitle="Rincian metadata tugas dan transparansi perhitungan Metode SMART"
        size="3xl"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Tutup
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose()
                onEdit(task)
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Tugas
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          {/* Badge & Status Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {task.course ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#111a2e] px-2.5 py-1 text-xs font-medium text-slate-200">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: task.course.color }}
                />
                {task.course.code ? `${task.course.code} · ${task.course.name}` : task.course.name}
              </span>
            ) : (
              <Badge className="border-slate-700/80 bg-slate-900 text-slate-400">
                Tanpa Mata Kuliah
              </Badge>
            )}

            <Badge className={statusMeta.badgeClass}>{statusMeta.label}</Badge>
            <Badge className={priorityMeta.badgeClass}>Prioritas {priorityMeta.label}</Badge>

            {urgency === 'overdue' && (
              <Badge className="border-red-700/70 bg-red-950/70 text-red-300">Terlambat</Badge>
            )}
            {urgency === 'due_soon' && (
              <Badge className="border-amber-500/50 bg-amber-950/60 text-amber-300">Segera</Badge>
            )}
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800/90 bg-[#111a2e] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500">Tenggat Waktu</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-100">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {formatDateTimeWIB(task.deadline)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500">Estimasi Waktu</p>
              <p className="mt-1 font-mono text-xs font-medium text-slate-100">
                {task.estimated_hours !== null ? `${task.estimated_hours} jam` : '-'}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500">Bobot Nilai</p>
              <p className="mt-1 font-mono text-xs font-medium text-slate-100">
                {task.grade_weight_percent !== null ? `${task.grade_weight_percent}%` : '-'}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500">
                Jenis Pengerjaan
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-100">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                {task.is_team_task ? 'Tugas Kelompok' : 'Tugas Individu'}
              </p>
            </div>
          </div>

          {task.description && (
            <div className="space-y-1.5 rounded-xl border border-slate-800/80 bg-[#060a12]/80 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Deskripsi Tugas
              </p>
              <p className="whitespace-pre-line text-sm leading-6 text-slate-300">
                {task.description}
              </p>
            </div>
          )}

          {/* Tabel Transparansi Metode SMART */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Transparansi Perhitungan SMART
              </h3>
              <span className="font-mono text-[11px] text-slate-400">
                u_i = (c_i - 1) / 4 · Skor = Σ(w_i × u_i) × 100
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800/90 bg-[#060a12]">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0c1322] text-slate-400">
                    <th className="px-4 py-2.5 font-medium">Kriteria</th>
                    <th className="px-3 py-2.5 text-right font-medium">Bobot (w_i)</th>
                    <th className="px-3 py-2.5 text-right font-medium">Nilai (c_i)</th>
                    <th className="px-3 py-2.5 text-right font-medium">Utilitas (u_i)</th>
                    <th className="px-4 py-2.5 text-right font-medium">Terbobot (w_i·u_i)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {(task.scores ?? []).map((item) => (
                    <tr key={item.criterion_code} className="hover:bg-[#111a2e]/50">
                      <td className="px-4 py-2.5 text-slate-200">
                        <span className="mr-2 rounded border border-slate-700 bg-[#111a2e] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-red-400">
                          {item.criterion_code}
                        </span>
                        {item.criterion_name}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                        {item.weight.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white">
                        {item.raw_value} / 5
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                        {item.utility_value.toFixed(4)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-slate-100">
                        {item.weighted_value.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-700/80 bg-[#111a2e]">
                    <td colSpan={4} className="px-4 py-3 font-semibold text-white">
                      Total Skor Akhir SMART &amp; Label Prioritas
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2.5">
                        <Badge className={priorityMeta.badgeClass}>{priorityMeta.label}</Badge>
                        <span
                          className={`font-mono text-base font-bold tabular-nums ${priorityMeta.textClass}`}
                        >
                          {task.smart_score !== null ? task.smart_score.toFixed(2) : '-'}
                        </span>
                      </div>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Section Breakdown Subtugas AI */}
          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-red-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Breakdown Subtugas AI
                </h3>
                {aiStatus && (
                  <Badge
                    className={
                      aiStatus.configured
                        ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-950/50 text-amber-300'
                    }
                  >
                    {aiStatus.configured ? `Aktif · ${aiStatus.model}` : 'Belum Dikonfigurasi'}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {breakdown && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={generating || loadingAi}
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="text-red-400 hover:bg-red-950/50 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </Button>
                )}
                <Button
                  variant={breakdown ? 'secondary' : 'primary'}
                  size="sm"
                  loading={generating}
                  disabled={!isConfigured || loadingAi || generating}
                  onClick={() => {
                    void handleGenerateBreakdown()
                  }}
                >
                  {breakdown ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      Buat Ulang
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Buat Breakdown AI
                    </>
                  )}
                </Button>
              </div>
            </div>

            {aiError && (
              <Alert variant="error" message={aiError} onClose={() => setAiError(null)} />
            )}

            {loadingAi ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-800/80 bg-[#060a12] p-4 text-xs text-slate-400">
                <Spinner size="sm" className="text-red-400" />
                <span>Memuat status dan riwayat breakdown AI...</span>
              </div>
            ) : !isConfigured && !breakdown ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs leading-5 text-amber-200">
                Gemini AI belum dikonfigurasi. Isi{' '}
                <code className="rounded bg-black/40 px-1 py-0.5 font-mono">GEMINI_API_KEY</code>{' '}
                dan <code className="rounded bg-black/40 px-1 py-0.5 font-mono">GEMINI_MODEL</code>{' '}
                di <code className="rounded bg-black/40 px-1 py-0.5 font-mono">backend/.env</code>{' '}
                lalu restart server backend.
              </div>
            ) : breakdown ? (
              <TaskBreakdownPanel recommendation={breakdown} />
            ) : (
              <div className="rounded-xl border border-slate-800/80 bg-[#060a12]/70 px-4 py-4 text-xs text-slate-400">
                Belum ada breakdown AI tersimpan untuk tugas ini. Klik{' '}
                <span className="font-medium text-slate-200">Buat Breakdown AI</span> untuk
                memecah tugas menjadi langkah kerja terukur.
              </div>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          void handleConfirmDeleteBreakdown()
        }}
        loading={deleting}
        title="Hapus Breakdown AI?"
        description="Riwayat pemecahan subtugas AI untuk tugas ini akan dihapus dari database."
        confirmLabel="Ya, Hapus"
      />
    </>
  )
}
