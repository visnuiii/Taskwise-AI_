import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Spinner } from '@/components/ui/Spinner'
import { ApiError, coursesApi, criteriaApi, tasksApi } from '@/lib/api'
import { PRIORITY_META, formatDateTimeWIB } from '@/lib/format'
import { getDeadlineUrgency } from '@/lib/smart'
import type {
  Course,
  Criterion,
  PaginationMeta,
  PriorityLabel,
  Task,
  TaskListParams,
  TaskStatus,
} from '@/types/api'

type SortOption = NonNullable<TaskListParams['sort']>

const DEFAULT_SORT: SortOption = 'smart_score_desc'

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCourseId = searchParams.get('course_id') ?? ''

  const [tasks, setTasks] = useState<Task[]>([])
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
  })
  const [courses, setCourses] = useState<Course[]>([])
  const [criteria, setCriteria] = useState<Criterion[]>([])

  const [loading, setLoading] = useState(true)
  const [banner, setBanner] = useState<{ variant: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('')
  const [courseFilter, setCourseFilter] = useState<string>(initialCourseId)
  const [priorityFilter, setPriorityFilter] = useState<PriorityLabel | ''>('')
  const [sort, setSort] = useState<SortOption>(DEFAULT_SORT)
  const [page, setPage] = useState(1)

  const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [detailTask, setDetailTask] = useState<Task | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Sinkronkan perubahan query ?course_id=... dari navigasi eksternal
  useEffect(() => {
    const paramCourseId = searchParams.get('course_id') ?? ''
    setCourseFilter((prev) => (prev !== paramCourseId ? paramCourseId : prev))
    setPage(1)
  }, [searchParams])

  // Debounce pencarian 300ms
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => {
      window.clearTimeout(timer)
    }
  }, [searchInput])

  // Muat daftar mata kuliah & kriteria SMART satu kali
  useEffect(() => {
    let active = true
    Promise.all([coursesApi.list(), criteriaApi.list()])
      .then(([coursesRes, criteriaRes]) => {
        if (!active) return
        setCourses(coursesRes.data)
        setCriteria(criteriaRes.data)
      })
      .catch((err: unknown) => {
        if (!active) return
        const message =
          err instanceof ApiError ? err.message : 'Gagal memuat data mata kuliah dan kriteria.'
        setBanner({ variant: 'error', message })
      })

    return () => {
      active = false
    }
  }, [])

  const loadTasks = useCallback(async () => {
    setLoading(true)
    try {
      const params: TaskListParams = {
        sort,
        page,
        per_page: 15,
      }
      if (statusFilter) params.status = statusFilter
      if (courseFilter && /^\d+$/.test(courseFilter)) {
        params.course_id = Number(courseFilter)
      }
      if (priorityFilter) params.priority_label = priorityFilter
      if (debouncedSearch) params.search = debouncedSearch

      const res = await tasksApi.list(params)
      setTasks(res.data)
      setMeta(res.meta)
    } catch (err: unknown) {
      const message = err instanceof ApiError ? err.message : 'Gagal memuat daftar tugas.'
      setBanner({ variant: 'error', message })
    } finally {
      setLoading(false)
    }
  }, [sort, page, statusFilter, courseFilter, priorityFilter, debouncedSearch])

  useEffect(() => {
    void loadTasks()
  }, [loadTasks])

  const hasActiveFilter = useMemo(
    () =>
      Boolean(
        searchInput.trim() ||
          statusFilter ||
          courseFilter ||
          priorityFilter ||
          sort !== DEFAULT_SORT,
      ),
    [searchInput, statusFilter, courseFilter, priorityFilter, sort],
  )

  const handleCourseFilterChange = (nextCourseId: string) => {
    setCourseFilter(nextCourseId)
    setPage(1)

    const nextParams = new URLSearchParams(searchParams)
    if (nextCourseId) {
      nextParams.set('course_id', nextCourseId)
    } else {
      nextParams.delete('course_id')
    }
    setSearchParams(nextParams, { replace: true })
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setStatusFilter('')
    setPriorityFilter('')
    setSort(DEFAULT_SORT)
    handleCourseFilterChange('')
    setPage(1)
  }

  const handleQuickStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    if (task.status === nextStatus) return
    setStatusUpdatingId(task.id)
    try {
      const res = await tasksApi.updateStatus(task.id, nextStatus)
      setTasks((prev) => prev.map((item) => (item.id === task.id ? res.data : item)))
      setBanner({ variant: 'success', message: res.message })
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal memperbarui status tugas.'
      setBanner({ variant: 'error', message })
    } finally {
      setStatusUpdatingId(null)
    }
  }

  const handleSavedTask = (_saved: Task, message: string) => {
    setBanner({ variant: 'success', message })
    void loadTasks()
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await tasksApi.remove(deleteTarget.id)
      setBanner({ variant: 'success', message: res.message })
      setDeleteTarget(null)
      await loadTasks()
    } catch (err: unknown) {
      const message = err instanceof ApiError ? err.message : 'Gagal menghapus tugas.'
      setBanner({ variant: 'error', message })
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const openCreateModal = () => {
    setEditingTask(null)
    setFormOpen(true)
  }

  const openEditModal = (task: Task) => {
    setEditingTask(task)
    setFormOpen(true)
  }

  return (
    <AppShell
      title="Tugas & Penilaian SMART"
      subtitle="Kelola tugas kuliah, bobot kriteria C1–C5, dan urutan prioritas otomatis"
      actions={
        <Button variant="primary" size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Tambah Tugas
        </Button>
      }
    >
      <div className="space-y-5">
        {banner && (
          <Alert
            variant={banner.variant}
            message={banner.message}
            onClose={() => setBanner(null)}
          />
        )}

        {/* Filter & Kontrol Bar */}
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative sm:col-span-2 lg:col-span-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  aria-label="Cari tugas"
                  placeholder="Cari judul atau deskripsi..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="block w-full rounded-lg border border-slate-800 bg-[#060a12] py-2 pl-9 pr-3 text-sm text-[#f1f5f9] placeholder:text-slate-500 transition-colors hover:border-slate-700 focus:border-red-600 focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as TaskStatus | '')
                  setPage(1)
                }}
                className="block w-full rounded-lg border border-slate-800 bg-[#060a12] px-3 py-2 text-sm text-[#f1f5f9] transition-colors hover:border-slate-700 focus:border-red-600 focus:outline-none"
              >
                <option value="">Semua Status</option>
                <option value="pending">Menunggu</option>
                <option value="in_progress">Dikerjakan</option>
                <option value="completed">Selesai</option>
              </select>

              <select
                aria-label="Filter mata kuliah"
                value={courseFilter}
                onChange={(e) => handleCourseFilterChange(e.target.value)}
                className="block w-full rounded-lg border border-slate-800 bg-[#060a12] px-3 py-2 text-sm text-[#f1f5f9] transition-colors hover:border-slate-700 focus:border-red-600 focus:outline-none"
              >
                <option value="">Semua Mata Kuliah</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code ? `${course.code} — ${course.name}` : course.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter prioritas"
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value as PriorityLabel | '')
                  setPage(1)
                }}
                className="block w-full rounded-lg border border-slate-800 bg-[#060a12] px-3 py-2 text-sm text-[#f1f5f9] transition-colors hover:border-slate-700 focus:border-red-600 focus:outline-none"
              >
                <option value="">Semua Prioritas</option>
                <option value="critical">Kritis</option>
                <option value="high">Tinggi</option>
                <option value="medium">Sedang</option>
                <option value="low">Rendah</option>
              </select>

              <select
                aria-label="Urutkan tugas"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as SortOption)
                  setPage(1)
                }}
                className="block w-full rounded-lg border border-slate-800 bg-[#060a12] px-3 py-2 text-sm text-[#f1f5f9] transition-colors hover:border-slate-700 focus:border-red-600 focus:outline-none"
              >
                <option value="smart_score_desc">Skor SMART Tertinggi</option>
                <option value="smart_score_asc">Skor SMART Terendah</option>
                <option value="deadline_asc">Tenggat Terdekat</option>
                <option value="deadline_desc">Tenggat Terjauh</option>
                <option value="created_at_desc">Terbaru Dibuat</option>
              </select>
            </div>

            {hasActiveFilter && (
              <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs text-slate-400">
                <span>Menampilkan hasil terfilter ({meta.total} tugas ditemukan)</span>
                <Button variant="ghost" size="sm" onClick={handleResetFilters}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filter
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Konten Daftar Tugas */}
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-slate-800/80 bg-[#0c1322] p-8">
            <Spinner size="lg" className="text-red-500" />
            <p className="text-sm text-slate-400">Memuat daftar tugas...</p>
          </div>
        ) : tasks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-700/50 bg-red-950/50 text-red-400">
                <CheckSquare className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-white">
                  {hasActiveFilter ? 'Tidak Ada Tugas yang Cocok' : 'Belum Ada Tugas'}
                </h2>
                <p className="max-w-md text-sm text-slate-400">
                  {hasActiveFilter
                    ? 'Coba ubah kata kunci pencarian atau reset filter yang sedang aktif.'
                    : 'Tambahkan tugas pertama Anda beserta penilaian kriteria SMART C1–C5.'}
                </p>
              </div>
              {hasActiveFilter ? (
                <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filter
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={openCreateModal}>
                  <Plus className="h-4 w-4" />
                  Tambah Tugas Pertama
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Desktop Table */}
            <Card className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-[#0c1322] text-xs uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3.5 font-medium">Tugas</th>
                      <th className="px-4 py-3.5 font-medium">Tenggat (WIB)</th>
                      <th className="px-4 py-3.5 font-medium">Skor SMART</th>
                      <th className="px-4 py-3.5 font-medium">Status</th>
                      <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {tasks.map((task) => {
                      const priorityMeta = task.priority_label
                        ? PRIORITY_META[task.priority_label]
                        : PRIORITY_META.low
                      const urgency = getDeadlineUrgency(task.deadline, task.status)
                      const isRowUpdating = statusUpdatingId === task.id

                      return (
                        <tr
                          key={task.id}
                          className="transition-colors hover:bg-[#16213a]/50"
                        >
                          <td className="max-w-md px-5 py-4">
                            <button
                              type="button"
                              onClick={() => setDetailTask(task)}
                              className="cursor-pointer text-left font-medium text-white transition-colors hover:text-red-400"
                            >
                              {task.title}
                            </button>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              {task.course ? (
                                <span className="inline-flex items-center gap-1.5 rounded border border-slate-700/80 bg-[#060a12] px-2 py-0.5 text-[11px] font-medium text-slate-300">
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: task.course.color }}
                                  />
                                  {task.course.code ?? task.course.name}
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-500">Tanpa matkul</span>
                              )}
                              {task.is_team_task && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                  <Users className="h-3 w-3" />
                                  Tim
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <p className="text-xs text-slate-200">
                              {formatDateTimeWIB(task.deadline)}
                            </p>
                            {urgency === 'overdue' && (
                              <Badge className="mt-1 border-red-700/70 bg-red-950/70 text-[11px] text-red-300">
                                Terlambat
                              </Badge>
                            )}
                            {urgency === 'due_soon' && (
                              <Badge className="mt-1 border-amber-500/50 bg-amber-950/60 text-[11px] text-amber-300">
                                Segera
                              </Badge>
                            )}
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`font-mono text-sm font-bold tabular-nums ${priorityMeta.textClass}`}
                              >
                                {task.smart_score !== null ? task.smart_score.toFixed(2) : '-'}
                              </span>
                              <Badge className={priorityMeta.badgeClass}>
                                {priorityMeta.label}
                              </Badge>
                            </div>
                            <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-slate-900">
                              <div
                                className={`h-full rounded-full ${priorityMeta.barClass}`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, task.smart_score ?? 0))}%`,
                                }}
                              />
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Ubah status ${task.title}`}
                                value={task.status}
                                disabled={isRowUpdating}
                                onChange={(e) => {
                                  void handleQuickStatusChange(task, e.target.value as TaskStatus)
                                }}
                                className="rounded-lg border border-slate-700/80 bg-[#060a12] px-2.5 py-1.5 text-xs text-slate-200 transition-colors hover:border-slate-600 focus:border-red-600 focus:outline-none disabled:opacity-50"
                              >
                                <option value="pending">Menunggu</option>
                                <option value="in_progress">Dikerjakan</option>
                                <option value="completed">Selesai</option>
                              </select>
                              {isRowUpdating && <Spinner size="sm" className="text-red-400" />}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Rincian SMART"
                                aria-label={`Rincian ${task.title}`}
                                onClick={() => setDetailTask(task)}
                                className="px-2"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Edit tugas"
                                aria-label={`Edit ${task.title}`}
                                onClick={() => openEditModal(task)}
                                className="px-2"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Hapus tugas"
                                aria-label={`Hapus ${task.title}`}
                                onClick={() => setDeleteTarget(task)}
                                className="px-2 text-red-400 hover:bg-red-950/50 hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {tasks.map((task) => {
                const priorityMeta = task.priority_label
                  ? PRIORITY_META[task.priority_label]
                  : PRIORITY_META.low
                const urgency = getDeadlineUrgency(task.deadline, task.status)
                const isRowUpdating = statusUpdatingId === task.id

                return (
                  <Card key={task.id}>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {task.course && (
                              <span className="inline-flex items-center gap-1.5 rounded border border-slate-700/80 bg-[#060a12] px-2 py-0.5 text-[11px] font-medium text-slate-300">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: task.course.color }}
                                />
                                {task.course.code ?? task.course.name}
                              </span>
                            )}
                            {task.is_team_task && (
                              <Badge className="border-slate-700/80 bg-slate-900 text-[11px] text-slate-300">
                                Tim
                              </Badge>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setDetailTask(task)}
                            className="cursor-pointer text-left text-sm font-semibold text-white hover:text-red-400"
                          >
                            {task.title}
                          </button>
                        </div>

                        <div className="shrink-0 rounded-lg border border-slate-800 bg-[#060a12] px-2.5 py-1 text-right">
                          <p className="text-[10px] uppercase tracking-wider text-slate-500">SMART</p>
                          <p
                            className={`font-mono text-sm font-bold tabular-nums ${priorityMeta.textClass}`}
                          >
                            {task.smart_score !== null ? task.smart_score.toFixed(2) : '-'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400">{formatDateTimeWIB(task.deadline)}</span>
                        <div className="flex items-center gap-1.5">
                          <Badge className={priorityMeta.badgeClass}>{priorityMeta.label}</Badge>
                          {urgency === 'overdue' && (
                            <Badge className="border-red-700/70 bg-red-950/70 text-red-300">
                              Terlambat
                            </Badge>
                          )}
                          {urgency === 'due_soon' && (
                            <Badge className="border-amber-500/50 bg-amber-950/60 text-amber-300">
                              Segera
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Ubah status ${task.title}`}
                            value={task.status}
                            disabled={isRowUpdating}
                            onChange={(e) => {
                              void handleQuickStatusChange(task, e.target.value as TaskStatus)
                            }}
                            className="rounded-lg border border-slate-700/80 bg-[#060a12] px-2.5 py-1.5 text-xs text-slate-200 focus:border-red-600 focus:outline-none disabled:opacity-50"
                          >
                            <option value="pending">Menunggu</option>
                            <option value="in_progress">Dikerjakan</option>
                            <option value="completed">Selesai</option>
                          </select>
                          {isRowUpdating && <Spinner size="sm" className="text-red-400" />}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailTask(task)}
                            className="px-2"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Rincian
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(task)}
                            className="px-2"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(task)}
                            className="px-2 text-red-400 hover:bg-red-950/50 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Pagination Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#0c1322] px-4 py-3 text-xs text-slate-400">
              <span>
                Halaman <span className="font-medium text-white">{meta.current_page}</span> dari{' '}
                <span className="font-medium text-white">{meta.last_page}</span> • Total{' '}
                <span className="font-medium text-white">{meta.total}</span> tugas
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={meta.current_page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={meta.current_page >= meta.last_page}
                  onClick={() => setPage((prev) => Math.min(meta.last_page, prev + 1))}
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal Tambah / Edit Tugas */}
      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        task={editingTask}
        courses={courses}
        criteria={criteria}
        onSaved={handleSavedTask}
      />

      {/* Modal Rincian SMART */}
      <TaskDetailModal
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        task={detailTask}
        onEdit={openEditModal}
      />

      {/* Konfirmasi Hapus Tugas */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          void handleConfirmDelete()
        }}
        loading={deleting}
        title="Hapus Tugas?"
        description={`Anda yakin ingin menghapus tugas "${deleteTarget?.title ?? ''}" beserta rincian skor SMART-nya? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus"
      />
    </AppShell>
  )
}
