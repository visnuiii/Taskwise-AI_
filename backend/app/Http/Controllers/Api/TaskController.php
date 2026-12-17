<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Task\StoreTaskRequest;
use App\Http\Requests\Task\UpdateTaskRequest;
use App\Http\Requests\Task\UpdateTaskStatusRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Services\SmartCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = $request->user()
            ->tasks()
            ->with(['course', 'scores.criterion']);

        if ($request->filled('status')) {
            $status = (string) $request->input('status');
            if (in_array($status, ['pending', 'in_progress', 'completed'], true)) {
                $query->where('status', $status);
            }
        }

        if ($request->filled('course_id') && ctype_digit((string) $request->input('course_id'))) {
            $query->where('course_id', (int) $request->input('course_id'));
        }

        if ($request->filled('priority_label')) {
            $priority = (string) $request->input('priority_label');
            if (in_array($priority, ['critical', 'high', 'medium', 'low'], true)) {
                $query->where('priority_label', $priority);
            }
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            if ($search !== '') {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('title', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            }
        }

        match ((string) $request->input('sort', 'smart_score_desc')) {
            'smart_score_asc' => $query->orderBy('smart_score')->orderByRaw('deadline IS NULL ASC')->orderBy('deadline'),
            'deadline_asc' => $query->orderByRaw('deadline IS NULL ASC')->orderBy('deadline')->orderByDesc('smart_score'),
            'deadline_desc' => $query->orderByRaw('deadline IS NULL ASC')->orderByDesc('deadline')->orderByDesc('smart_score'),
            'created_at_desc' => $query->orderByDesc('created_at'),
            default => $query->orderByDesc('smart_score')->orderByRaw('deadline IS NULL ASC')->orderBy('deadline'),
        };

        $perPage = max(1, min(100, (int) $request->input('per_page', 20)));
        $tasks = $query->paginate($perPage);

        return response()->json([
            'data' => TaskResource::collection($tasks->items()),
            'meta' => [
                'current_page' => $tasks->currentPage(),
                'last_page' => $tasks->lastPage(),
                'per_page' => $tasks->perPage(),
                'total' => $tasks->total(),
            ],
        ], 200);
    }

    public function store(StoreTaskRequest $request, SmartCalculator $calculator): JsonResponse
    {
        $validated = $request->validated();
        $scores = array_map('intval', $validated['scores']);
        $status = $validated['status'] ?? 'pending';

        $task = DB::transaction(function () use ($request, $validated, $scores, $status, $calculator): Task {
            $created = $request->user()->tasks()->create([
                'course_id' => $validated['course_id'] ?? null,
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'deadline' => $validated['deadline'] ?? null,
                'status' => $status,
                'estimated_hours' => $validated['estimated_hours'] ?? null,
                'is_team_task' => (bool) ($validated['is_team_task'] ?? false),
                'grade_weight_percent' => $validated['grade_weight_percent'] ?? null,
                'completed_at' => $status === 'completed' ? now() : null,
            ]);

            return $calculator->applyToTask($created, $scores);
        });

        return response()->json([
            'message' => 'Tugas berhasil dibuat.',
            'data' => new TaskResource($task),
        ], 201);
    }

    public function show(Request $request, string $task): JsonResponse
    {
        $taskModel = $this->findUserTask($request, $task);

        return response()->json([
            'data' => new TaskResource($taskModel),
        ], 200);
    }

    public function update(UpdateTaskRequest $request, string $task, SmartCalculator $calculator): JsonResponse
    {
        $taskModel = $this->findUserTask($request, $task);
        $validated = $request->validated();

        $scores = isset($validated['scores']) ? array_map('intval', $validated['scores']) : null;
        unset($validated['scores']);

        if (array_key_exists('status', $validated)) {
            if ($validated['status'] === 'completed' && $taskModel->status !== 'completed') {
                $validated['completed_at'] = now();
            } elseif ($validated['status'] !== 'completed') {
                $validated['completed_at'] = null;
            }
        }

        $updatedTask = DB::transaction(function () use ($taskModel, $validated, $scores, $calculator): Task {
            if ($validated !== []) {
                $taskModel->update($validated);
            }

            if ($scores !== null) {
                return $calculator->applyToTask($taskModel, $scores);
            }

            return $taskModel->fresh(['course', 'scores.criterion']) ?? $taskModel;
        });

        return response()->json([
            'message' => 'Tugas berhasil diperbarui.',
            'data' => new TaskResource($updatedTask),
        ], 200);
    }

    public function updateStatus(UpdateTaskStatusRequest $request, string $task): JsonResponse
    {
        $taskModel = $this->findUserTask($request, $task);
        $status = $request->validated('status');

        $taskModel->update([
            'status' => $status,
            'completed_at' => $status === 'completed' ? ($taskModel->completed_at ?? now()) : null,
        ]);

        $taskModel->load(['course', 'scores.criterion']);

        return response()->json([
            'message' => 'Status tugas berhasil diperbarui.',
            'data' => new TaskResource($taskModel),
        ], 200);
    }

    public function destroy(Request $request, string $task): JsonResponse
    {
        $taskModel = $this->findUserTask($request, $task);
        $taskModel->delete();

        return response()->json([
            'message' => 'Tugas berhasil dihapus.',
        ], 200);
    }

    private function findUserTask(Request $request, string $taskId): Task
    {
        if (! ctype_digit($taskId)) {
            abort(404);
        }

        return $request->user()
            ->tasks()
            ->with(['course', 'scores.criterion'])
            ->findOrFail((int) $taskId);
    }
}
