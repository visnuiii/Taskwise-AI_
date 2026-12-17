<?php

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
