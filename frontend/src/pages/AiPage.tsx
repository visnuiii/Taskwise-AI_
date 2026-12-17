import { Link } from 'react-router-dom'
import { Cpu } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'

export function AiPage() {
  return (
    <AppShell
      title="Asisten AI"
      subtitle="Rekomendasi penjadwalan dan pemecahan tugas berbasis Gemini AI"
    >
      <Card>
        <CardContent className="flex flex-col items-start gap-4 py-10 sm:px-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-700/50 bg-red-950/50 text-red-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-white">Integrasi Asisten Gemini AI</h2>
              <Badge className="border-slate-700 bg-slate-900 text-slate-300">Phase 8</Badge>
            </div>
            <p className="max-w-xl text-sm leading-6 text-slate-400">
              Halaman ini disiapkan untuk saran urutan pengerjaan tugas, breakdown langkah teknis,
              dan estimasi fokus belajar dari Gemini AI pada Phase 8.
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
