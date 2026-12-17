import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Layers, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/context/AuthContext'
import { ApiError } from '@/lib/api'

export function LoginPage() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setGeneralError(null)
    setFieldErrors({})
    setSubmitting(true)

    try {
      await login(email.trim(), password)
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setGeneralError(err.message)
        if (err.errors) {
          setFieldErrors(err.errors)
        }
      } else {
        setGeneralError('Tidak dapat terhubung ke server. Periksa koneksi backend.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemoAccount = () => {
    setEmail('demo@taskwise.local')
    setPassword('password')
    setGeneralError(null)
    setFieldErrors({})
  }

  return (
    <div className="flex min-h-screen bg-[#060a12] text-[#f1f5f9]">
      {/* Panel kiri desktop */}
      <div className="hidden w-1/2 flex-col justify-between border-r border-slate-800/80 bg-[#0c1322] p-12 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-600/50 bg-red-950/60 text-red-500">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight text-white">TaskWise AI</p>
            <p className="text-xs text-slate-400">Sistem Prioritas Tugas Mahasiswa</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-700/40 bg-red-950/40 px-3 py-1 text-xs font-medium text-red-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Metode SMART Multi-Kriteria
          </div>
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Fokus pada tugas yang paling menentukan nilai dan tenggat Anda.
          </h2>
          <p className="text-sm leading-6 text-slate-400">
            Evaluasi objektif berdasarkan urgensi deadline, bobot nilai, kompleksitas, estimasi
            waktu, dan dampak tim dalam satu ruang kerja terstruktur.
          </p>
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-lg border border-slate-800/90 bg-[#111a2e] p-3">
              <p className="text-xs text-slate-400">Kriteria</p>
              <p className="mt-1 text-lg font-semibold text-white">C1–C5</p>
            </div>
            <div className="rounded-lg border border-slate-800/90 bg-[#111a2e] p-3">
              <p className="text-xs text-slate-400">Skor Akhir</p>
              <p className="mt-1 text-lg font-semibold text-red-400">0–100</p>
            </div>
            <div className="rounded-lg border border-slate-800/90 bg-[#111a2e] p-3">
              <p className="text-xs text-slate-400">Prioritas</p>
              <p className="mt-1 text-lg font-semibold text-white">4 Tingkat</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">TaskWise AI · Laravel Sanctum &amp; SMART Engine</p>
      </div>

      {/* Panel form login */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-600/50 bg-red-950/60 text-red-500">
              <Layers className="h-5 w-5" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">TaskWise AI</span>
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Masuk ke Akun</h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Kelola mata kuliah, skor SMART, dan prioritas tugas harian Anda.
            </p>
          </div>

          <Card>
            <CardContent>
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
                {generalError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-700/60 bg-red-950/50 px-3.5 py-2.5 text-xs leading-5 text-red-200"
                  >
                    {generalError}
                  </div>
                )}

                <Input
                  label="Email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="nama@mahasiswa.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={fieldErrors.email}
                />

                <Input
                  label="Kata Sandi"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  showPasswordToggle
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={fieldErrors.password}
                />

                <Button type="submit" loading={submitting} className="w-full">
                  Masuk
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              {import.meta.env.DEV && (
                <div className="mt-5 rounded-lg border border-slate-800 bg-[#0c1322] p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-200">Akun Demo Lokal</p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                        demo@taskwise.local / password
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={fillDemoAccount}
                      className="shrink-0"
                    >
                      Isi Akun Demo
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <p className="text-center text-sm text-slate-400">
            Belum punya akun?{' '}
            <Link
              to="/register"
              className="font-medium text-red-400 transition-colors hover:text-red-300"
            >
              Daftar sekarang
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
