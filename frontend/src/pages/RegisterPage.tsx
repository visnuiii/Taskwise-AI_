import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Layers } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/context/AuthContext'
import { ApiError } from '@/lib/api'

export function RegisterPage() {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setGeneralError(null)
    setFieldErrors({})
    setSubmitting(true)

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      })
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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#060a12] px-4 py-10 text-[#f1f5f9]">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-600/50 bg-red-950/60 text-red-500">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight text-white">TaskWise AI</p>
            <p className="text-xs text-slate-400">Buat ruang kerja akademik baru</p>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Daftar Akun Baru</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Mulai menyusun prioritas tugas kuliah berbasis skor SMART.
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
                label="Nama Lengkap"
                type="text"
                name="name"
                autoComplete="name"
                required
                placeholder="Nama mahasiswa"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={fieldErrors.name}
              />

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
                autoComplete="new-password"
                required
                showPasswordToggle
                hint="Minimal 8 karakter."
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
              />

              <Input
                label="Konfirmasi Kata Sandi"
                type="password"
                name="password_confirmation"
                autoComplete="new-password"
                required
                showPasswordToggle
                placeholder="Ulangi kata sandi"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                error={fieldErrors.password_confirmation}
              />

              <Button type="submit" loading={submitting} className="w-full">
                Buat Akun
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-slate-400">
          Sudah punya akun?{' '}
          <Link
            to="/login"
            className="font-medium text-red-400 transition-colors hover:text-red-300"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  )
}
