<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\AiRecommendationResource;
use App\Models\AiRecommendation;
use App\Services\GeminiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiController extends Controller
{
    public function status(GeminiService $gemini): JsonResponse
    {
        return response()->json([
            'data' => [
                'configured' => $gemini->isConfigured(),
                'model' => $gemini->modelName(),
            ],
        ], 200);
    }

    public function index(Request $request): JsonResponse
    {
        $query = $request->user()
            ->aiRecommendations()
            ->with('task')
            ->latest();

        if ($request->filled('type')) {
            $type = (string) $request->input('type');
            if (in_array($type, ['task_breakdown', 'priority_insight'], true)) {
                $query->where('type', $type);
            }
        }

        if ($request->filled('task_id') && ctype_digit((string) $request->input('task_id'))) {
            $query->where('task_id', (int) $request->input('task_id'));
        }

        $perPage = max(1, min(50, (int) $request->input('per_page', 20)));
        $recommendations = $query->paginate($perPage);

        return response()->json([
            'data' => AiRecommendationResource::collection($recommendations->items()),
            'meta' => [
                'current_page' => $recommendations->currentPage(),
                'last_page' => $recommendations->lastPage(),
                'per_page' => $recommendations->perPage(),
                'total' => $recommendations->total(),
            ],
        ], 200);
    }

    public function breakdown(Request $request, string $task, GeminiService $gemini): JsonResponse
    {
        if (! ctype_digit($task)) {
            abort(404);
        }

        $taskModel = $request->user()
            ->tasks()
            ->with(['course', 'scores.criterion'])
            ->findOrFail((int) $task);

        try {
            $result = $gemini->generateTaskBreakdown($taskModel);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], $e->statusCode);
        }

        $recommendation = AiRecommendation::query()->create([
            'user_id' => $request->user()->id,
            'task_id' => $taskModel->id,
            'type' => 'task_breakdown',
            'prompt_summary' => "Breakdown subtugas: {$taskModel->title}",
            'response_json' => $result,
            'model_name' => $gemini->modelName(),
        ]);

        $recommendation->load('task');

        return response()->json([
            'message' => 'Rekomendasi pemecahan tugas berhasil dibuat.',
            'data' => new AiRecommendationResource($recommendation),
        ], 201);
    }

    public function priorityInsight(Request $request, GeminiService $gemini): JsonResponse
    {
        $activeTasks = $request->user()
            ->tasks()
            ->with('course')
            ->where('status', '!=', 'completed')
            ->orderByDesc('smart_score')
            ->orderByRaw('deadline IS NULL ASC')
            ->orderBy('deadline')
            ->limit(10)
            ->get();

        if ($activeTasks->isEmpty()) {
            return response()->json([
                'message' => 'Belum ada tugas aktif untuk dianalisis.',
            ], 422);
        }

        try {
            $result = $gemini->generatePriorityInsight($activeTasks);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], $e->statusCode);
        }

        $recommendation = AiRecommendation::query()->create([
            'user_id' => $request->user()->id,
            'task_id' => null,
            'type' => 'priority_insight',
            'prompt_summary' => "Insight prioritas untuk {$activeTasks->count()} tugas aktif",
            'response_json' => $result,
            'model_name' => $gemini->modelName(),
        ]);

        return response()->json([
            'message' => 'Insight prioritas tugas berhasil dibuat.',
            'data' => new AiRecommendationResource($recommendation),
        ], 201);
    }

    public function destroy(Request $request, string $recommendation): JsonResponse
    {
        if (! ctype_digit($recommendation)) {
            abort(404);
        }

        $item = $request->user()
            ->aiRecommendations()
            ->findOrFail((int) $recommendation);

        $item->delete();

        return response()->json([
            'message' => 'Riwayat rekomendasi AI berhasil dihapus.',
        ], 200);
    }
}
