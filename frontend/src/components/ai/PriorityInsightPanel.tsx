import { AlertTriangle, ArrowRight, Compass, Cpu, Target } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { formatDateTimeWIB } from '@/lib/format'
import type { AiRecommendation, PriorityInsightResponse } from '@/types/api'

interface PriorityInsightPanelProps {
  recommendation: AiRecommendation<PriorityInsightResponse>
}

export function PriorityInsightPanel({ recommendation }: PriorityInsightPanelProps) {
  const data = recommendation.response_json

  return (
    <div className="space-y-4 rounded-xl border border-slate-800/90 bg-[#0c1322] p-4">
      <div className="space-y-1 border-b border-slate-800/80 pb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Ringkasan Beban Kerja
        </p>
        <p className="text-sm leading-6 text-slate-200">{data.overview}</p>
      </div>

      {data.recommended_order && data.recommended_order.length > 0 && (
        <div className="space-y-2.5">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Target className="h-3.5 w-3.5 text-red-400" />
            Urutan Fokus Disarankan ({data.recommended_order.length})
          </p>

          <ol className="space-y-2.5">
            {data.recommended_order.map((item, idx) => (
              <li
                key={`${item.task_id}-${idx}`}
                className="rounded-lg border border-slate-800/80 bg-[#111a2e]/80 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-red-700/50 bg-red-950/60 font-mono text-[11px] font-semibold text-red-300">
                      {idx + 1}
                    </span>
                    <p className="text-sm font-medium text-white">{item.title}</p>
                  </div>
                  <Badge className="border-slate-700/80 bg-[#060a12] font-mono text-[11px] text-slate-400">
                    ID #{item.task_id}
                  </Badge>
                </div>

                {item.reason && (
                  <p className="mt-2 text-xs leading-5 text-slate-400">{item.reason}</p>
                )}

                {item.suggested_action && (
                  <p className="mt-2 flex items-start gap-1.5 rounded border border-slate-800 bg-[#060a12]/80 px-2.5 py-1.5 text-xs text-slate-200">
                    <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                    <span>{item.suggested_action}</span>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {data.weekly_focus && data.weekly_focus.length > 0 && (
          <div className="space-y-2 rounded-lg border border-sky-500/30 bg-sky-950/20 p-3.5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Compass className="h-3.5 w-3.5" />
              Fokus Mingguan
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-5 text-slate-300">
              {data.weekly_focus.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {data.risk_alerts && data.risk_alerts.length > 0 && (
          <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-950/20 p-3.5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Peringatan Risiko
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-5 text-amber-100/90">
              {data.risk_alerts.map((alert, idx) => (
                <li key={idx}>{alert}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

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
