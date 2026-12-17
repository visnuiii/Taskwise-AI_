<?php

namespace App\Http\Resources;

use App\Models\TaskScore;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Task
 */
class TaskResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'course' => $this->whenLoaded('course', fn (): ?array => $this->course ? [
                'id' => $this->course->id,
                'code' => $this->course->code,
                'name' => $this->course->name,
                'color' => $this->course->color,
            ] : null),
            'title' => $this->title,
            'description' => $this->description,
            'deadline' => $this->deadline?->toIso8601String(),
            'status' => $this->status,
            'estimated_hours' => $this->estimated_hours !== null ? (float) $this->estimated_hours : null,
            'is_team_task' => (bool) $this->is_team_task,
            'grade_weight_percent' => $this->grade_weight_percent !== null ? (float) $this->grade_weight_percent : null,
            'smart_score' => $this->smart_score !== null ? (float) $this->smart_score : null,
            'priority_label' => $this->priority_label,
            'completed_at' => $this->completed_at?->toIso8601String(),
            'scores' => $this->whenLoaded('scores', fn (): array => $this->scores
                ->sortBy(fn (TaskScore $score): int => $score->criterion?->sort_order ?? 0)
                ->values()
                ->map(fn (TaskScore $score): array => [
                    'criterion_code' => $score->criterion?->code,
                    'criterion_name' => $score->criterion?->name,
                    'weight' => $score->criterion ? (float) $score->criterion->default_weight : 0.0,
                    'raw_value' => (int) $score->raw_value,
                    'utility_value' => (float) $score->utility_value,
                    'weighted_value' => (float) $score->weighted_value,
                ])
                ->all()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
