import { useCallback, useEffect, useRef, useState } from 'react'

interface HealthDatabase {
  status: string
  driver?: string
  name?: string
}

interface HealthResponse {
  status: string
  app: string
  laravel?: string
  database: HealthDatabase
  timestamp: string
}

type ConnectionState =
  | { phase: 'loading' }
  | { phase: 'ok'; data: HealthResponse }
  | { phase: 'error'; message: string }

function App() {
  const [state, setState] = useState<ConnectionState>({ phase: 'loading' })
  const abortRef = useRef<AbortController | null>(null)

  const checkHealth = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setState({ phase: 'loading' })

    try {
      const response = await fetch('/api/health', {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })

      const contentType = response.headers.get('content-type') ?? ''
      if (!contentType.includes('application/json')) {
        throw new Error(
          `Server mengembalikan HTTP ${response.status} (bukan JSON). Pastikan server Laravel aktif di 127.0.0.1:8000.`,
        )
      }

      const payload = (await response.json()) as HealthResponse

      if (!response.ok || payload.status !== 'ok') {
        throw new Error(
          `Backend merespons HTTP ${response.status} — database: ${payload.database?.status ?? 'tidak diketahui'}.`,
        )
      }

      setState({ phase: 'ok', data: payload })
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server backend Laravel.'
      setState({ phase: 'error', message })
    }
  }, [])

  useEffect(() => {
    void checkHealth()
    return () => {
      abortRef.current?.abort()
    }
  }, [checkHealth])

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300">
            Phase 4 · System Check
          </span>

          {state.phase === 'loading' && (
            <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              Menghubungkan...
            </span>
          )}
          {state.phase === 'ok' && (
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
              Terhubung ke Backend
            </span>
          )}
          {state.phase === 'error' && (
            <span className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-400">
              Koneksi Gagal
            </span>
          )}
        </div>

        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white">
          TaskWise AI
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Pengujian koneksi langsung dari React ke Laravel melalui proxy{' '}
          <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-200">
            /api/health
          </code>
          .
        </p>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-5">
          {state.phase === 'loading' && (
            <p className="text-sm text-slate-400">
              Memeriksa status API Laravel dan koneksi MariaDB...
            </p>
          )}

          {state.phase === 'ok' && (
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  Aplikasi
                </dt>
                <dd className="mt-1 font-medium text-slate-100">
                  {state.data.app}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  Versi Laravel
                </dt>
                <dd className="mt-1 font-medium text-slate-100">
                  {state.data.laravel ?? '-'}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  Database
                </dt>
                <dd className="mt-1 font-medium text-emerald-400">
                  {state.data.database.status} ({state.data.database.driver ?? '-'}{' '}
                  / {state.data.database.name ?? '-'})
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  Waktu Respons
                </dt>
                <dd className="mt-1 font-medium text-slate-100">
                  {new Date(state.data.timestamp).toLocaleString('id-ID')}
                </dd>
              </div>
            </dl>
          )}

          {state.phase === 'error' && (
            <p className="text-sm leading-6 text-rose-300">{state.message}</p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end">
          <button
            type="button"
            onClick={() => {
              void checkHealth()
            }}
            disabled={state.phase === 'loading'}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Uji Ulang Koneksi
          </button>
        </div>
      </div>
    </main>
  )
}

export default App
