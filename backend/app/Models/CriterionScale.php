<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CriterionScale extends Model
{
    protected $fillable = [
        'criterion_id',
        'score',
        'label',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
        ];
    }

    public function criterion(): BelongsTo
    {
        return $this->belongsTo(Criterion::class);
    }
}
