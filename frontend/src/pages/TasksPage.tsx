import { Link } from 'react-router-dom'
import { CheckSquare, SlidersHorizontal } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'

export function TasksPage() {
  return (
    <AppShell
      title="Tugas & Penilaian SMART"
      subtitle="Manajemen daftar tugas beserta skor C1–C5"
    >
      <Card>
        <CardContent className="flex flex-col items-start gap-4 py-10 sm:px-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-700/50 bg-red-950/50 text-red-400">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-white">
                Modul Tugas &amp; Form SMART C1–C5
              </h2>
              <Badge className="border-slate-700 bg-slate-900 text-slate-300">
                Phase 7 Langkah 2
              </Badge>
            </div>
            <p className="max-w-xl text-sm leading-6 text-slate-400">
              Halaman ini disiapkan untuk CRUD tugas lengkap, filter status &amp; prioritas, serta
              formulir penilaian interaktif 5 kriteria SMART (C1–C5) pada Phase 7 Langkah 2.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to="/">
              <Button variant="secondary" size="sm">
                <SlidersHorizontal className="h-4 w-4" />
                Kembali ke Dashboard
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </AppShell>
  )
}
