import { Clock, Cpu, Lightbulb, ListChecks } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { formatDateTimeWIB } from '@/lib/format'
import type { AiRecommendation, AiSubtask, TaskBreakdownResponse } from '@/types/api'

interface TaskBreakdownPanelProps {
  recommendation: AiRecommendation<TaskBreakdownResponse>
}

const SUBTASK_PRIORITY_META: Record<
  AiSubtask['priority'],
  { label: string; badgeClass: string }
> = {
  high: {
    label: 'Tinggi',
    badgeClass: 'border-red-700/70 bg-red-950/60 text-red-300',
  },
  medium: {
    label: 'Sedang',
    badgeClass: 'border-amber-500/40 bg-amber-950/50 text-amber-300',
  },
  low: {
    label: 'Rendah',
    badgeClass: 'border-slate-600/60 bg-slate-800/80 text-slate-300',
  },
}

export function TaskBreakdownPanel({ recommendation }: TaskBreakdownPanelProps) {
  const data = recommendation.response_json

  return (
    <div className="space-y-4 rounded-xl border border-slate-800/90 bg-[#0c1322] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Ringkasan Strategi
          </p>
          <p className="text-sm leading-6 text-slate-200">{data.summary}</p>
        </div>
        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#060a12] px-3 py-1.5 text-xs font-medium text-slate-200">
          <Clock className="h-3.5 w-3.5 text-red-400" />
          <span className="font-mono tabular-nums">
            Total {Number(data.estimated_total_hours ?? 0).toFixed(1)} jam
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <ListChecks className="h-3.5 w-3.5 text-red-400" />
          Langkah Subtugas ({data.subtasks.length})
        </p>

        <ol className="space-y-2.5">
          {data.subtasks.map((subtask, idx) => {
            const pMeta = SUBTASK_PRIORITY_META[subtask.priority] ?? SUBTASK_PRIORITY_META.medium
            return (
              <li
                key={`${subtask.step}-${idx}`}
                className="rounded-lg border border-slate-800/80 bg-[#111a2e]/80 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-red-700/50 bg-red-950/60 font-mono text-[11px] font-semibold text-red-300">
                      {subtask.step}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-white">{subtask.title}</p>
                      {subtask.description && (
                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          {subtask.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge className={pMeta.badgeClass}>{pMeta.label}</Badge>
                    <span className="rounded border border-slate-700/80 bg-[#060a12] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      {subtask.estimated_minutes} mnt
                    </span>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {data.tips && data.tips.length > 0 && (
        <div className="space-y-2 rounded-lg border border-slate-800/80 bg-[#060a12]/80 p-3.5">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <Lightbulb className="h-3.5 w-3.5" />
            Tips Pengerjaan
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-5 text-slate-300">
            {data.tips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="h-3 w-3" />
          Model: <span className="font-mono text-slate-400">{recommendation.model_name ?? '-'}</span>
        </span>
        <span>Dibuat: {formatDateTimeWIB(recommendation.created_at)}</span>
      </div>
    </div>
  )
}
