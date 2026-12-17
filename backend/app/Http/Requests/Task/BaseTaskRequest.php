<?php

namespace App\Http\Requests\Task;

use App\Models\Criterion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

abstract class BaseTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<mixed>>
     */
    protected function taskRules(bool $isUpdate): array
    {
        $prefix = $isUpdate ? ['sometimes'] : [];

        $rules = [
            'course_id' => [...$prefix, 'nullable', 'integer', Rule::exists('courses', 'id')->where('user_id', $this->user()->id)],
            'title' => [...$prefix, 'required', 'string', 'max:180'],
            'description' => [...$prefix, 'nullable', 'string', 'max:5000'],
            'deadline' => [...$prefix, 'nullable', 'date'],
            'status' => ['sometimes', 'string', 'in:pending,in_progress,completed'],
            'estimated_hours' => [...$prefix, 'nullable', 'numeric', 'min:0', 'max:999.99'],
            'is_team_task' => ['sometimes', 'boolean'],
            'grade_weight_percent' => [...$prefix, 'nullable', 'numeric', 'min:0', 'max:100'],
            'scores' => [...$prefix, 'required', 'array'],
        ];

        $codes = Criterion::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->pluck('code')
            ->all();

        if ($codes === []) {
            $codes = ['C1', 'C2', 'C3', 'C4', 'C5'];
        }

        $scorePresenceRule = $isUpdate ? 'required_with:scores' : 'required';

        foreach ($codes as $code) {
            $rules["scores.{$code}"] = [$scorePresenceRule, 'integer', 'between:1,5'];
        }

        return $rules;
    }
}
