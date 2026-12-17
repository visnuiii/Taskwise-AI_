import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Pencil, Plus, Trash2, User } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Spinner } from '@/components/ui/Spinner'
import { ApiError, coursesApi } from '@/lib/api'
import type { Course } from '@/types/api'

const PRESET_COLORS = [
  '#dc2626',
  '#6366f1',
  '#38bdf8',
  '#10b981',
  '#f59e0b',
  '#14b8a6',
  '#64748b',
]

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/

interface CourseFormState {
  code: string
  name: string
  lecturer: string
  color: string
}

const INITIAL_FORM: CourseFormState = {
  code: '',
  name: '',
  lecturer: '',
  color: '#6366f1',
}

export function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [banner, setBanner] = useState<{ variant: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [modalOpen, setModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [form, setForm] = useState<CourseFormState>(INITIAL_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadCourses = useCallback(async () => {
    setLoading(true)
    try {
      const res = await coursesApi.list()
      setCourses(res.data)
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal memuat daftar mata kuliah.'
      setBanner({ variant: 'error', message })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCourses()
  }, [loadCourses])

  const openCreateModal = () => {
    setEditingCourse(null)
    setForm(INITIAL_FORM)
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEditModal = (course: Course) => {
    setEditingCourse(course)
    setForm({
      code: course.code ?? '',
      name: course.name,
      lecturer: course.lecturer ?? '',
      color: course.color || '#6366f1',
    })
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})

    const trimmedName = form.name.trim()
    const trimmedColor = form.color.trim()

    if (!trimmedName) {
      setFieldErrors({ name: ['Nama mata kuliah wajib diisi.'] })
      return
    }

    if (trimmedColor && !HEX_COLOR_REGEX.test(trimmedColor)) {
      setFieldErrors({ color: ['Kode warna harus format hex 6 digit, misalnya #6366f1.'] })
      return
    }

    setSaving(true)

    try {
      const payload = {
        code: form.code.trim() || null,
        name: trimmedName,
        lecturer: form.lecturer.trim() || null,
        color: trimmedColor || '#6366f1',
      }

      if (editingCourse) {
        const res = await coursesApi.update(editingCourse.id, payload)
        setCourses((prev) =>
          prev
            .map((item) => (item.id === editingCourse.id ? res.data : item))
            .sort((a, b) => a.name.localeCompare(b.name, 'id')),
        )
        setBanner({ variant: 'success', message: res.message })
      } else {
        const res = await coursesApi.create(payload)
        setCourses((prev) =>
          [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name, 'id')),
        )
        setBanner({ variant: 'success', message: res.message })
      }

      setModalOpen(false)
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setFormError(err.message)
        if (err.errors) {
          setFieldErrors(err.errors)
        }
      } else {
        setFormError('Terjadi kesalahan jaringan saat menyimpan mata kuliah.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)

    try {
      const res = await coursesApi.remove(deleteTarget.id)
      setCourses((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setBanner({ variant: 'success', message: res.message })
      setDeleteTarget(null)
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : 'Gagal menghapus mata kuliah.'
      setBanner({ variant: 'error', message })
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AppShell
      title="Mata Kuliah"
      subtitle={`${courses.length} mata kuliah terdaftar untuk pengelompokan tugas`}
      actions={
        <Button variant="primary" size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Tambah Mata Kuliah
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

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-slate-800/80 bg-[#0c1322] p-8">
            <Spinner size="lg" className="text-red-500" />
            <p className="text-sm text-slate-400">Memuat daftar mata kuliah...</p>
          </div>
        ) : courses.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-700/50 bg-red-950/50 text-red-400">
                <BookOpen className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-white">Belum Ada Mata Kuliah</h2>
                <p className="max-w-md text-sm text-slate-400">
                  Tambahkan mata kuliah Anda terlebih dahulu agar tugas dapat dikelompokkan dan
                  difilter dengan rapi.
                </p>
              </div>
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Tambah Mata Kuliah Pertama
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Card
                key={course.id}
                className="flex flex-col justify-between overflow-hidden transition-colors hover:border-slate-700"
              >
                <div>
                  <div className="h-1.5 w-full" style={{ backgroundColor: course.color }} />
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: course.color }}
                          />
                          <span className="font-mono text-xs font-medium text-slate-400">
                            {course.code || 'TANPA KODE'}
                          </span>
                        </div>
                        <h2 className="truncate text-base font-semibold text-white">
                          {course.name}
                        </h2>
                      </div>
                      <Badge className="shrink-0 border-slate-700/80 bg-[#060a12] text-slate-300">
                        {course.tasks_count ?? 0} tugas
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <User className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="truncate">
                        {course.lecturer || 'Dosen pengampu belum diisi'}
                      </span>
                    </div>
                  </CardContent>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0c1322]/70 px-4 py-3">
                  <Link
                    to={`/tasks?course_id=${course.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-red-400"
                  >
                    Lihat tugas
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Edit ${course.name}`}
                      onClick={() => openEditModal(course)}
                      className="px-2.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Hapus ${course.name}`}
                      onClick={() => setDeleteTarget(course)}
                      className="px-2.5 text-red-400 hover:bg-red-950/50 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Mata Kuliah */}
      <Modal
        open={modalOpen}
        onClose={saving ? () => undefined : () => setModalOpen(false)}
        title={editingCourse ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah'}
        subtitle="Kelola identitas mata kuliah dan warna penanda pada daftar tugas."
        size="lg"
      >
        <form id="course-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {formError && <Alert variant="error" message={formError} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Kode (Opsional)"
              name="code"
              placeholder="IF501"
              maxLength={30}
              value={form.code}
              onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
              error={fieldErrors.code}
            />
            <div className="sm:col-span-2">
              <Input
                label="Nama Mata Kuliah"
                name="name"
                required
                placeholder="Rekayasa Perangkat Lunak"
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                error={fieldErrors.name}
              />
            </div>
          </div>

          <Input
            label="Dosen Pengampu (Opsional)"
            name="lecturer"
            placeholder="Nama dosen"
            maxLength={120}
            value={form.lecturer}
            onChange={(e) => setForm((prev) => ({ ...prev, lecturer: e.target.value }))}
            error={fieldErrors.lecturer}
          />

          <div className="space-y-2">
            <label className="block text-xs font-medium tracking-wide text-slate-300">
              Warna Penanda
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {PRESET_COLORS.map((preset) => {
                const selected = form.color.toLowerCase() === preset.toLowerCase()
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-label={`Pilih warna ${preset}`}
                    onClick={() => setForm((prev) => ({ ...prev, color: preset }))}
                    className={`h-8 w-8 cursor-pointer rounded-lg border transition-transform ${
                      selected
                        ? 'scale-110 border-white ring-2 ring-red-500/70'
                        : 'border-slate-700 hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset }}
                  />
                )
              })}
              <div className="w-32">
                <Input
                  aria-label="Kode warna hex kustom"
                  name="color"
                  placeholder="#6366f1"
                  maxLength={7}
                  value={form.color}
                  onChange={(e) => setForm((prev) => ({ ...prev, color: e.target.value }))}
                  className="py-1.5 font-mono text-xs"
                />
              </div>
            </div>
            {fieldErrors.color?.[0] && (
              <p className="text-xs text-red-400" role="alert">
                {fieldErrors.color[0]}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-800/80 pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              {editingCourse ? 'Simpan Perubahan' : 'Simpan Mata Kuliah'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Konfirmasi Hapus */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          void handleConfirmDelete()
        }}
        loading={deleting}
        title="Hapus Mata Kuliah?"
        description={`Anda yakin ingin menghapus mata kuliah "${deleteTarget?.name ?? ''}"? Tugas yang sudah ada di dalamnya TIDAK akan ikut terhapus dan status relasinya akan berubah menjadi "Tanpa Mata Kuliah".`}
        confirmLabel="Ya, Hapus"
      />
    </AppShell>
  )
}
