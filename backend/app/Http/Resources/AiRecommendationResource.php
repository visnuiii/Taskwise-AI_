<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\AiRecommendation
 */
class AiRecommendationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'task_id' => $this->task_id,
            'task' => $this->whenLoaded('task', fn (): ?array => $this->task ? [
                'id' => $this->task->id,
                'title' => $this->task->title,
                'smart_score' => $this->task->smart_score !== null ? (float) $this->task->smart_score : null,
                'priority_label' => $this->task->priority_label,
            ] : null),
            'type' => $this->type,
            'prompt_summary' => $this->prompt_summary,
            'response_json' => $this->response_json,
            'model_name' => $this->model_name,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
