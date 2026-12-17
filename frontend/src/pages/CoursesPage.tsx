import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'

export function CoursesPage() {
  return (
    <AppShell title="Mata Kuliah" subtitle="Daftar mata kuliah dan label warna pengelompokan">
      <Card>
        <CardContent className="flex flex-col items-start gap-4 py-10 sm:px-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-700/50 bg-red-950/50 text-red-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-white">Modul CRUD Mata Kuliah</h2>
              <Badge className="border-slate-700 bg-slate-900 text-slate-300">
                Phase 7 Langkah 2
              </Badge>
            </div>
            <p className="max-w-xl text-sm leading-6 text-slate-400">
              Halaman ini disiapkan untuk pengelolaan kode mata kuliah, nama dosen, dan warna
              identitas pada Phase 7 Langkah 2.
            </p>
          </div>
          <Link to="/">
            <Button variant="secondary" size="sm">
              Kembali ke Dashboard
            </Button>
          </Link>
        </CardContent>
      </Card>
    </AppShell>
  )
}
