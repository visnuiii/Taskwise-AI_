<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaskScore extends Model
{
    protected $fillable = [
        'task_id',
        'criterion_id',
        'raw_value',
        'utility_value',
        'weighted_value',
    ];

    protected function casts(): array
    {
        return [
            'raw_value' => 'integer',
            'utility_value' => 'decimal:4',
            'weighted_value' => 'decimal:4',
        ];
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function criterion(): BelongsTo
    {
        return $this->belongsTo(Criterion::class);
    }
}
