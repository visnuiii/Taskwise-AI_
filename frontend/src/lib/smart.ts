import type { Criterion, PriorityLabel, TaskStatus } from '@/types/api'

const MIN_SCORE = 1
const MAX_SCORE = 5
const SCORE_RANGE = MAX_SCORE - MIN_SCORE

export interface SmartPreviewScoreItem {
  code: string
  rawValue: number
  utilityValue: number
  weightedValue: number
}

export interface SmartPreviewResult {
  smartScore: number
  priorityLabel: PriorityLabel
  scores: SmartPreviewScoreItem[]
}

export function labelForSmartScore(score: number): PriorityLabel {
  if (score >= 75) return 'critical'
  if (score >= 50) return 'high'
  if (score >= 25) return 'medium'
  return 'low'
}

export function calculateSmartPreview(
  criteria: Criterion[],
  rawValues: Record<string, number>,
): SmartPreviewResult | null {
  if (criteria.length === 0) return null

  let totalWeighted = 0
  const scores: SmartPreviewScoreItem[] = []

  for (const criterion of criteria) {
    const raw = rawValues[criterion.code]
    if (!Number.isInteger(raw) || raw < MIN_SCORE || raw > MAX_SCORE) {
      return null
    }

    const utility =
      criterion.type === 'cost'
        ? (MAX_SCORE - raw) / SCORE_RANGE
        : (raw - MIN_SCORE) / SCORE_RANGE

    const utilityRounded = Math.round(utility * 10000) / 10000
    const weightedRounded = Math.round(criterion.default_weight * utilityRounded * 10000) / 10000

    totalWeighted += weightedRounded
    scores.push({
      code: criterion.code,
      rawValue: raw,
      utilityValue: utilityRounded,
      weightedValue: weightedRounded,
    })
  }

  const smartScore = Math.round(totalWeighted * 100 * 100) / 100

  return {
    smartScore,
    priorityLabel: labelForSmartScore(smartScore),
    scores,
  }
}

interface MetadataSuggestionInput {
  deadlineLocalWib: string
  gradeWeightPercent: string
  estimatedHours: string
  isTeamTask: boolean
}

export function suggestScoresFromMetadata(
  input: MetadataSuggestionInput,
): Record<string, number> {
  const suggestions: Record<string, number> = {
    C5: input.isTeamTask ? 4 : 1,
  }

  const deadlineIso = fromDateTimeLocalWib(input.deadlineLocalWib)
  if (deadlineIso) {
    const deadlineMs = new Date(deadlineIso).getTime()
    if (!Number.isNaN(deadlineMs)) {
      const diffHours = (deadlineMs - Date.now()) / 3_600_000
      if (diffHours <= 24) {
        suggestions.C1 = 5
      } else if (diffHours <= 72) {
        suggestions.C1 = 4
      } else if (diffHours <= 168) {
        suggestions.C1 = 3
      } else if (diffHours <= 336) {
        suggestions.C1 = 2
      } else {
        suggestions.C1 = 1
      }
    }
  }

  if (input.gradeWeightPercent.trim() !== '') {
    const weight = Number(input.gradeWeightPercent)
    if (!Number.isNaN(weight) && weight >= 0) {
      if (weight >= 30) {
        suggestions.C2 = 5
      } else if (weight >= 20) {
        suggestions.C2 = 4
      } else if (weight >= 10) {
        suggestions.C2 = 3
      } else if (weight >= 5) {
        suggestions.C2 = 2
      } else {
        suggestions.C2 = 1
      }
    }
  }

  if (input.estimatedHours.trim() !== '') {
    const hours = Number(input.estimatedHours)
    if (!Number.isNaN(hours) && hours >= 0) {
      if (hours > 10) {
        suggestions.C4 = 5
      } else if (hours >= 6) {
        suggestions.C4 = 4
      } else if (hours >= 3) {
        suggestions.C4 = 3
      } else if (hours >= 1) {
        suggestions.C4 = 2
      } else {
        suggestions.C4 = 1
      }
    }
  }

  return suggestions
}

const wibPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function toDateTimeLocalWib(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const parts = wibPartsFormatter.formatToParts(date)
  const map: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value
    }
  }

  if (!map.year || !map.month || !map.day || !map.hour || !map.minute) {
    return ''
  }

  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`
}

export function fromDateTimeLocalWib(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  return `${trimmed}:00+07:00`
}

export function getDeadlineUrgency(
  iso: string | null,
  status: TaskStatus,
): 'overdue' | 'due_soon' | null {
  if (!iso || status === 'completed') return null
  const deadlineMs = new Date(iso).getTime()
  if (Number.isNaN(deadlineMs)) return null

  const diffMs = deadlineMs - Date.now()
  if (diffMs < 0) return 'overdue'
  if (diffMs <= 72 * 3_600_000) return 'due_soon'
  return null
}
