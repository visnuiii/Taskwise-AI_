<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $now = now();
        $soonEnd = $now->copy()->addDays(3);

        $totalCourses = $user->courses()->count();

        $tasksQuery = $user->tasks();
        $totalTasks = (clone $tasksQuery)->count();
        $pendingTasks = (clone $tasksQuery)->where('status', 'pending')->count();
        $inProgressTasks = (clone $tasksQuery)->where('status', 'in_progress')->count();
        $completedTasks = (clone $tasksQuery)->where('status', 'completed')->count();

        $activeTasksQuery = $user->tasks()->where('status', '!=', 'completed');

        $overdueTasks = (clone $activeTasksQuery)
            ->whereNotNull('deadline')
            ->where('deadline', '<', $now)
            ->count();

        $dueSoonTasks = (clone $activeTasksQuery)
            ->whereNotNull('deadline')
            ->whereBetween('deadline', [$now, $soonEnd])
            ->count();

        $priorityRows = (clone $activeTasksQuery)
            ->selectRaw('priority_label, COUNT(*) as total')
            ->groupBy('priority_label')
            ->pluck('total', 'priority_label');

        $topTasks = (clone $activeTasksQuery)
            ->with(['course', 'scores.criterion'])
            ->orderByDesc('smart_score')
            ->orderByRaw('deadline IS NULL ASC')
            ->orderBy('deadline')
            ->limit(5)
            ->get();

        return response()->json([
            'data' => [
                'total_courses' => $totalCourses,
                'total_tasks' => $totalTasks,
                'pending_tasks' => $pendingTasks,
                'in_progress_tasks' => $inProgressTasks,
                'completed_tasks' => $completedTasks,
                'overdue_tasks' => $overdueTasks,
                'due_soon_tasks' => $dueSoonTasks,
                'priority_counts' => [
                    'critical' => (int) ($priorityRows['critical'] ?? 0),
                    'high' => (int) ($priorityRows['high'] ?? 0),
                    'medium' => (int) ($priorityRows['medium'] ?? 0),
                    'low' => (int) ($priorityRows['low'] ?? 0),
                ],
                'top_tasks' => TaskResource::collection($topTasks),
            ],
        ], 200);
    }
}
