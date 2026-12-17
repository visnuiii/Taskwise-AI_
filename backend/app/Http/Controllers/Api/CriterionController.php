<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Criterion;
use App\Models\CriterionScale;
use Illuminate\Http\JsonResponse;

class CriterionController extends Controller
{
    public function index(): JsonResponse
    {
        $criteria = Criterion::query()
            ->where('is_active', true)
            ->with('scales')
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Criterion $criterion): array => [
                'id' => $criterion->id,
                'code' => $criterion->code,
                'name' => $criterion->name,
                'description' => $criterion->description,
                'type' => $criterion->type,
                'default_weight' => (float) $criterion->default_weight,
                'sort_order' => $criterion->sort_order,
                'scales' => $criterion->scales->map(fn (CriterionScale $scale): array => [
                    'score' => $scale->score,
                    'label' => $scale->label,
                    'description' => $scale->description,
                ])->values()->all(),
            ])
            ->values();

        return response()->json([
            'data' => $criteria,
        ], 200);
    }
}
