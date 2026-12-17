<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Criterion extends Model
{
    protected $table = 'criteria';

    protected $fillable = [
        'code',
        'name',
        'description',
        'type',
        'default_weight',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'default_weight' => 'decimal:4',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function scales(): HasMany
    {
        return $this->hasMany(CriterionScale::class)->orderBy('score');
    }

    public function taskScores(): HasMany
    {
        return $this->hasMany(TaskScore::class);
    }
}
