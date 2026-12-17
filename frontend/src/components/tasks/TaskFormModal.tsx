import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Sparkles, Users } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { ApiError, tasksApi } from '@/lib/api'
import { PRIORITY_META } from '@/lib/format'
import {
  calculateSmartPreview,
  fromDateTimeLocalWib,
  suggestScoresFromMetadata,
  toDateTimeLocalWib,
} from '@/lib/smart'
import type { Course, Criterion, Task, TaskStatus } from '@/types/api'

interface TaskFormModalProps {
  open: boolean
  onClose: () => void
  task: Task | null
  courses: Course[]
  criteria: Criterion[]
  onSaved: (saved: Task, message: string, isEdit: boolean) => void
}

interface TaskFormState {
  title: string
  course_id: string
  deadline: string
  status: TaskStatus
  estimated_hours: string
  grade_weight_percent: string
  is_team_task: boolean
  description: string
}

const DEFAULT_SCORE = 3

function buildInitialScores(criteria: Criterion[], task: Task | null): Record<string, number> {
  const map: Record<string, number> = {}
  for (const criterion of criteria) {
    const existing = task?.scores?.find((item) => item.criterion_code === criterion.code)
    map[criterion.code] = existing ? existing.raw_value : DEFAULT_SCORE
  }
  return map
}

export function TaskFormModal({
  open,
  onClose,
  task,
  courses,
  criteria,
  onSaved,
}: TaskFormModalProps) {
  const [form, setForm] = useState<TaskFormState>({
    title: '',
    course_id: '',
    deadline: '',
    status: 'pending',
    estimated_hours: '',
    grade_weight_percent: '',
    is_team_task: false,
    description: '',
  })
  const [scores, setScores] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [suggestionNote, setSuggestionNote] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    setForm({
      title: task?.title ?? '',
      course_id: task?.course_id !== null && task?.course_id !== undefined ? String(task.course_id) : '',
      deadline: toDateTimeLocalWib(task?.deadline ?? null),
      status: task?.status ?? 'pending',
      estimated_hours:
        task?.estimated_hours !== null && task?.estimated_hours !== undefined
          ? String(task.estimated_hours)
          : '',
      grade_weight_percent:
        task?.grade_weight_percent !== null && task?.grade_weight_percent !== undefined
          ? String(task.grade_weight_percent)
          : '',
      is_team_task: Boolean(task?.is_team_task),
      description: task?.description ?? '',
    })
    setScores(buildInitialScores(criteria, task))
    setFormError(null)
    setFieldErrors({})
    setSuggestionNote(null)
  }, [open, task, criteria])

  const preview = useMemo(() => calculateSmartPreview(criteria, scores), [criteria, scores])

  const handleApplySuggestion = () => {
    const suggested = suggestScoresFromMetadata({
      deadlineLocalWib: form.deadline,
      gradeWeightPercent: form.grade_weight_percent,
      estimatedHours: form.estimated_hours,
      isTeamTask: form.is_team_task,
    })

    setScores((prev) => ({
      ...prev,
      ...suggested,
    }))
    setSuggestionNote(
      'Saran skor untuk C1, C2, C4, dan C5 telah diterapkan (C3 tetap mengikuti pilihan Anda). Anda tetap bebas menyesuaikan semua nilai secara manual.',
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})

    const trimmedTitle = form.title.trim()
    if (!trimmedTitle) {
      setFieldErrors({ title: ['Judul tugas wajib diisi.'] })
      return
    }

    setSaving(true)

    try {
      const payload = {
        course_id: form.course_id ? Number(form.course_id) : null,
        title: trimmedTitle,
        description: form.description.trim() || null,
        deadline: fromDateTimeLocalWib(form.deadline),
        status: form.status,
        estimated_hours: form.estimated_hours.trim() !== '' ? Number(form.estimated_hours) : null,
        is_team_task: form.is_team_task,
        grade_weight_percent:
          form.grade_weight_percent.trim() !== '' ? Number(form.grade_weight_percent) : null,
        scores,
      }

      if (task) {
        const res = await tasksApi.update(task.id, payload)
        onSaved(res.data, res.message, true)
      } else {
        const res = await tasksApi.create(payload)
        onSaved(res.data, res.message, false)
      }

      onClose()
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setFormError(err.message)
        if (err.errors) {
          setFieldErrors(err.errors)
        }
      } else {
        setFormError('Terjadi kesalahan jaringan saat menyimpan tugas.')
      }
    } finally {
      setSaving(false)
    }
  }

  const previewMeta = preview ? PRIORITY_META[preview.priorityLabel] : PRIORITY_META.low

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title={task ? 'Edit Tugas & Skor SMART' : 'Tambah Tugas Baru'}
      subtitle="Lengkapi detail tugas dan tentukan nilai kriteria SMART C1–C5 untuk menghitung prioritas."
      size="3xl"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6" noValidate>
        {formError && <Alert variant="error" message={formError} />}

        {/* Bagian 1: Informasi Tugas */}
        <section className="space-y-4">
          <div className="border-b border-slate-800/80 pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              1. Informasi Tugas
            </h3>
          </div>

          <Input
            label="Judul Tugas"
            name="title"
            required
            maxLength={180}
            placeholder="Misalnya: Laporan Akhir & Demo Proyek Web"
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            error={fieldErrors.title}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="task-course-select"
                className="block text-xs font-medium tracking-wide text-slate-300"
              >
                Mata Kuliah (Opsional)
              </label>
              <select
                id="task-course-select"
                name="course_id"
                value={form.course_id}
                onChange={(e) => setForm((prev) => ({ ...prev, course_id: e.target.value }))}
                className={`block w-full rounded-lg border bg-[#060a12] px-3 py-2.5 text-sm text-[#f1f5f9] transition-colors focus:outline-none ${
                  fieldErrors.course_id
                    ? 'border-red-600/80 focus:border-red-500'
                    : 'border-slate-800 hover:border-slate-700 focus:border-red-600'
                }`}
              >
                <option value="">Tanpa Mata Kuliah</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code ? `${course.code} — ${course.name}` : course.name}
                  </option>
                ))}
              </select>
              {fieldErrors.course_id?.[0] && (
                <p className="text-xs text-red-400" role="alert">
                  {fieldErrors.course_id[0]}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="task-status-select"
                className="block text-xs font-medium tracking-wide text-slate-300"
              >
                Status Pengerjaan
              </label>
              <select
                id="task-status-select"
                name="status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as TaskStatus }))
                }
                className={`block w-full rounded-lg border bg-[#060a12] px-3 py-2.5 text-sm text-[#f1f5f9] transition-colors focus:outline-none ${
                  fieldErrors.status
                    ? 'border-red-600/80 focus:border-red-500'
                    : 'border-slate-800 hover:border-slate-700 focus:border-red-600'
                }`}
              >
                <option value="pending">Menunggu</option>
                <option value="in_progress">Dikerjakan</option>
                <option value="completed">Selesai</option>
              </select>
              {fieldErrors.status?.[0] && (
                <p className="text-xs text-red-400" role="alert">
                  {fieldErrors.status[0]}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Tenggat Waktu (WIB)"
              type="datetime-local"
              name="deadline"
              value={form.deadline}
              onChange={(e) => setForm((prev) => ({ ...prev, deadline: e.target.value }))}
              error={fieldErrors.deadline}
            />
            <Input
              label="Estimasi Jam"
              type="number"
              name="estimated_hours"
              min={0}
              max={999.99}
              step="0.25"
              placeholder="Contoh: 4"
              value={form.estimated_hours}
              onChange={(e) => setForm((prev) => ({ ...prev, estimated_hours: e.target.value }))}
              error={fieldErrors.estimated_hours}
            />
            <Input
              label="Bobot Nilai (%)"
              type="number"
              name="grade_weight_percent"
              min={0}
              max={100}
              step="0.5"
              placeholder="Contoh: 20"
              value={form.grade_weight_percent}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, grade_weight_percent: e.target.value }))
              }
              error={fieldErrors.grade_weight_percent}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-800/90 bg-[#060a12]/70 px-3.5 py-2.5">
            <label
              htmlFor="task-is-team"
              className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200"
            >
              <input
                id="task-is-team"
                type="checkbox"
                checked={form.is_team_task}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_team_task: e.target.checked }))
                }
                className="h-4 w-4 cursor-pointer rounded border-slate-700 bg-[#060a12] accent-red-600"
              />
              <Users className="h-4 w-4 text-slate-400" />
              <span>Tugas Kelompok (memengaruhi anggota tim lain)</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="task-description"
              className="block text-xs font-medium tracking-wide text-slate-300"
            >
              Deskripsi / Catatan (Opsional)
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={3}
              maxLength={5000}
              placeholder="Ringkasan ruang lingkup tugas, deliverable, atau referensi..."
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className={`block w-full rounded-lg border bg-[#060a12] px-3.5 py-2.5 text-sm text-[#f1f5f9] placeholder:text-slate-500 transition-colors focus:outline-none ${
                fieldErrors.description
                  ? 'border-red-600/80 focus:border-red-500'
                  : 'border-slate-800 hover:border-slate-700 focus:border-red-600'
              }`}
            />
            {fieldErrors.description?.[0] && (
              <p className="text-xs text-red-400" role="alert">
                {fieldErrors.description[0]}
              </p>
            )}
          </div>
        </section>

        {/* Bagian 2: Penilaian Kriteria SMART */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                2. Penilaian Kriteria SMART (C1–C5)
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Pilih skala 1–5 untuk setiap kriteria; skor akhir dihitung otomatis.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleApplySuggestion}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Isi Saran Skor dari Metadata
            </Button>
          </div>

          {suggestionNote && (
            <Alert
              variant="info"
              message={suggestionNote}
              onClose={() => setSuggestionNote(null)}
            />
          )}

          {fieldErrors.scores?.[0] && (
            <Alert variant="error" message={fieldErrors.scores[0]} />
          )}

          <div className="space-y-3">
            {criteria.map((criterion) => {
              const selectedScore = scores[criterion.code] ?? DEFAULT_SCORE
              const selectedScale = criterion.scales.find((s) => s.score === selectedScore)
              const weightPct = Math.round(criterion.default_weight * 100)
              const scoreError = fieldErrors[`scores.${criterion.code}`]?.[0]

              return (
                <div
                  key={criterion.id}
                  className={`rounded-xl border p-4 ${
                    scoreError
                      ? 'border-red-700/70 bg-red-950/20'
                      : 'border-slate-800/90 bg-[#111a2e]/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded border border-slate-700 bg-[#060a12] px-1.5 py-0.5 font-mono text-xs font-semibold text-red-400">
                          {criterion.code}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {criterion.name}
                        </span>
                      </div>
                      {criterion.description && (
                        <p className="mt-1 text-xs text-slate-400">{criterion.description}</p>
                      )}
                    </div>
                    <Badge className="border-slate-700/80 bg-[#060a12] font-mono text-slate-300">
                      Bobot {weightPct}%
                    </Badge>
                  </div>

                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((value) => {
                      const scaleItem = criterion.scales.find((s) => s.score === value)
                      const isSelected = selectedScore === value
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() =>
                            setScores((prev) => ({
                              ...prev,
                              [criterion.code]: value,
                            }))
                          }
                          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors ${
                            isSelected
                              ? 'border-red-600 bg-[#b91c1c] text-white shadow-sm'
                              : 'border-slate-800 bg-[#060a12] text-slate-300 hover:border-slate-600 hover:bg-[#16213a]'
                          }`}
                        >
                          <span className="font-mono text-sm font-semibold">{value}</span>
                          {scaleItem && (
                            <span
                              className={`mt-0.5 hidden truncate max-w-full text-[10px] sm:block ${
                                isSelected ? 'text-red-100' : 'text-slate-400'
                              }`}
                            >
                              {scaleItem.label}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {selectedScale && (
                    <p className="mt-2.5 text-xs text-slate-300">
                      <span className="font-medium text-white">
                        Skala {selectedScale.score} ({selectedScale.label}):
                      </span>{' '}
                      <span className="text-slate-400">{selectedScale.description}</span>
                    </p>
                  )}

                  {scoreError && (
                    <p className="mt-2 text-xs text-red-400" role="alert">
                      {scoreError}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Panel Pratinjau Skor SMART Live */}
        <section className="rounded-xl border border-slate-800 bg-[#060a12] p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Pratinjau Skor SMART Live
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Estimasi dihitung lokal; nilai final diverifikasi oleh server saat disimpan.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge className={previewMeta.badgeClass}>{previewMeta.label}</Badge>
              <span className={`font-mono text-2xl font-bold tabular-nums ${previewMeta.textClass}`}>
                {preview ? preview.smartScore.toFixed(2) : '-'}
              </span>
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className={`h-full rounded-full transition-all duration-200 ${previewMeta.barClass}`}
              style={{ width: `${Math.min(100, Math.max(0, preview?.smartScore ?? 0))}%` }}
            />
          </div>
        </section>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-800/80 pt-4">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={saving}>
            {task ? 'Simpan Perubahan' : 'Simpan Tugas'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
