<?php

use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\CriterionController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    try {
        DB::select('SELECT 1');

        return response()->json([
            'status' => 'ok',
            'app' => config('app.name'),
            'laravel' => app()->version(),
            'database' => [
                'status' => 'connected',
                'driver' => DB::connection()->getDriverName(),
                'name' => DB::connection()->getDatabaseName(),
            ],
            'timestamp' => now()->toIso8601String(),
        ]);
    } catch (\Throwable) {
        return response()->json([
            'status' => 'error',
            'app' => config('app.name'),
            'database' => [
                'status' => 'disconnected',
            ],
            'timestamp' => now()->toIso8601String(),
        ], 503);
    }
});

Route::prefix('auth')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/criteria', [CriterionController::class, 'index']);
    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
    Route::apiResource('courses', CourseController::class);
    Route::patch('/tasks/{task}/status', [TaskController::class, 'updateStatus']);
    Route::apiResource('tasks', TaskController::class);

    Route::prefix('ai')->group(function (): void {
        Route::get('/status', [AiController::class, 'status']);
        Route::get('/recommendations', [AiController::class, 'index']);
        Route::delete('/recommendations/{recommendation}', [AiController::class, 'destroy']);
        Route::post('/tasks/{task}/breakdown', [AiController::class, 'breakdown'])->middleware('throttle:10,1');
        Route::post('/priority-insight', [AiController::class, 'priorityInsight'])->middleware('throttle:10,1');
    });
});
