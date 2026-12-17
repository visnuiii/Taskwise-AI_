<?php

namespace App\Services;

use App\Models\Criterion;
use App\Models\Task;
use App\Models\TaskScore;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class SmartCalculator
{
    public const MIN_SCORE = 1;

    public const MAX_SCORE = 5;

    /**
     * Hitung utilitas, nilai terbobot, skor akhir (0-100), dan label prioritas SMART.
     *
     * @param  iterable<int, Criterion>  $criteria
     * @param  array<string, mixed>  $rawValuesByCode
     * @return array{
     *     smart_score: float,
     *     priority_label: string,
     *     scores: list<array{
     *         criterion_id: int,
     *         code: string,
     *         raw_value: int,
     *         utility_value: float,
     *         weighted_value: float
     *     }>
     * }
     */
    public function calculate(iterable $criteria, array $rawValuesByCode): array
    {
        $criteriaCollection = Collection::make($criteria)->values();

        if ($criteriaCollection->isEmpty()) {
            throw new InvalidArgumentException('Kriteria SMART aktif belum tersedia.');
        }

        $totalWeight = $criteriaCollection->sum(fn (Criterion $c): float => (float) $c->default_weight);

        if (abs($totalWeight - 1.0) > 0.0001) {
            throw new InvalidArgumentException(
                'Total bobot kriteria aktif harus sama dengan 1.0000 (saat ini: '.number_format($totalWeight, 4).').'
            );
        }

        $range = self::MAX_SCORE - self::MIN_SCORE;
        $scores = [];
        $totalWeighted = 0.0;

        foreach ($criteriaCollection as $criterion) {
            $code = $criterion->code;

            if (! array_key_exists($code, $rawValuesByCode)) {
                throw new InvalidArgumentException("Nilai untuk kriteria {$code} wajib diisi.");
            }

            $rawValue = $rawValuesByCode[$code];

            if (! is_int($rawValue) || $rawValue < self::MIN_SCORE || $rawValue > self::MAX_SCORE) {
                throw new InvalidArgumentException(
                    "Nilai kriteria {$code} harus bilangan bulat antara ".self::MIN_SCORE.' dan '.self::MAX_SCORE.'.'
                );
            }

            $utility = match ($criterion->type) {
                'benefit' => ($rawValue - self::MIN_SCORE) / $range,
                'cost' => (self::MAX_SCORE - $rawValue) / $range,
                default => throw new InvalidArgumentException("Tipe kriteria tidak dikenali: {$criterion->type}."),
            };

            $weight = (float) $criterion->default_weight;
            $utilityRounded = round($utility, 4);
            $weightedRounded = round($weight * $utilityRounded, 4);

            $totalWeighted += $weightedRounded;

            $scores[] = [
                'criterion_id' => $criterion->id,
                'code' => $code,
                'raw_value' => $rawValue,
                'utility_value' => $utilityRounded,
                'weighted_value' => $weightedRounded,
            ];
        }

        $smartScore = round($totalWeighted * 100, 2);

        return [
            'smart_score' => $smartScore,
            'priority_label' => $this->labelForScore($smartScore),
            'scores' => $scores,
        ];
    }

    /**
     * Hitung dan simpan rincian nilai SMART ke database dalam satu transaksi.
     *
     * @param  array<string, mixed>  $rawValuesByCode
     */
    public function applyToTask(Task $task, array $rawValuesByCode): Task
    {
        $criteria = Criterion::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $result = $this->calculate($criteria, $rawValuesByCode);

        DB::transaction(function () use ($task, $result): void {
            foreach ($result['scores'] as $item) {
                TaskScore::query()->updateOrCreate(
                    [
                        'task_id' => $task->id,
                        'criterion_id' => $item['criterion_id'],
                    ],
                    [
                        'raw_value' => $item['raw_value'],
                        'utility_value' => $item['utility_value'],
                        'weighted_value' => $item['weighted_value'],
                    ],
                );
            }

            $task->update([
                'smart_score' => $result['smart_score'],
                'priority_label' => $result['priority_label'],
            ]);
        });

        return $task->fresh(['course', 'scores.criterion']) ?? $task;
    }

    public function labelForScore(float $score): string
    {
        return match (true) {
            $score >= 75.0 => 'critical',
            $score >= 50.0 => 'high',
            $score >= 25.0 => 'medium',
            default => 'low',
        };
    }
}
