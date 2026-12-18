<?php

namespace Tests\Feature;

use App\Models\AiRecommendation;
use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\SmartCriteriaSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpClientRequest;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class AiApiTest extends TestCase
{
    use RefreshDatabase;

    protected function beforeRefreshingDatabase(): void
    {
        if (
            config('database.default') !== 'sqlite'
            || config('database.connections.sqlite.database') !== ':memory:'
        ) {
            throw new RuntimeException('Safety guard: AiApiTest hanya boleh berjalan di SQLite :memory:.');
        }
    }

    public function test_unauthenticated_ai_requests_return_401(): void
    {
        $this->getJson('/api/ai/status')->assertStatus(401);
        $this->getJson('/api/ai/recommendations')->assertStatus(401);
        $this->postJson('/api/ai/priority-insight')->assertStatus(401);
        $this->postJson('/api/ai/tasks/1/breakdown')->assertStatus(401);
        $this->deleteJson('/api/ai/recommendations/1')->assertStatus(401);
    }

    public function test_status_returns_unconfigured_without_leaking_key(): void
    {
        config([
            'services.gemini.api_key' => null,
            'services.gemini.model' => null,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/ai/status')
            ->assertStatus(200)
            ->assertJson([
                'data' => [
                    'configured' => false,
                    'model' => null,
                ],
            ]);

        $this->assertArrayNotHasKey('api_key', $response->json('data'));
    }

    public function test_breakdown_returns_503_when_gemini_is_not_configured(): void
    {
        config([
            'services.gemini.api_key' => '',
            'services.gemini.model' => '',
        ]);

        $user = User::factory()->create();
        $task = Task::query()->create([
            'user_id' => $user->id,
            'title' => 'Tugas Uji Belum Konfigurasi',
            'status' => 'pending',
            'smart_score' => 80.00,
            'priority_label' => 'critical',
        ]);

        Sanctum::actingAs($user);

        $this->postJson("/api/ai/tasks/{$task->id}/breakdown")
            ->assertStatus(503)
            ->assertJsonStructure(['message']);

        $this->assertDatabaseCount('ai_recommendations', 0);
    }

    public function test_breakdown_succeeds_sends_header_key_and_enforces_user_isolation(): void
    {
        $this->seed(SmartCriteriaSeeder::class);

        config([
            'services.gemini.api_key' => 'fake-key-secret-123',
            'services.gemini.model' => 'fake-model',
            'services.gemini.base_url' => 'https://generativelanguage.googleapis.com/v1beta',
        ]);

        $breakdownPayload = [
            'summary' => 'Fokus selesaikan rancangan dan uji fitur inti lebih dulu.',
            'estimated_total_hours' => 3.5,
            'subtasks' => [
                [
                    'step' => 1,
                    'title' => 'Susun kerangka laporan',
                    'description' => 'Buat outline tiap bab sesuai rubrik.',
                    'estimated_minutes' => 45,
                    'priority' => 'high',
                ],
                [
                    'step' => 2,
                    'title' => 'Uji endpoint utama',
                    'description' => 'Pastikan seluruh skenario berjalan normal.',
                    'estimated_minutes' => 60,
                    'priority' => 'medium',
                ],
            ],
            'tips' => ['Gunakan teknik Pomodoro 25 menit.'],
        ];

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'finishReason' => 'STOP',
                        'content' => [
                            'parts' => [
                                ['text' => json_encode($breakdownPayload)],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $course = Course::query()->create([
            'user_id' => $owner->id,
            'code' => 'IF501',
            'name' => 'Rekayasa Perangkat Lunak',
            'color' => '#6366f1',
        ]);

        $task = Task::query()->create([
            'user_id' => $owner->id,
            'course_id' => $course->id,
            'title' => 'Laporan Akhir & Demo',
            'status' => 'in_progress',
            'smart_score' => 92.50,
            'priority_label' => 'critical',
        ]);

        // Isolasi: user lain harus mendapat 404
        Sanctum::actingAs($otherUser);
        $this->postJson("/api/ai/tasks/{$task->id}/breakdown")->assertStatus(404);
        Http::assertNothingSent();

        // Pemilik sah: sukses 201
        Sanctum::actingAs($owner);
        $response = $this->postJson("/api/ai/tasks/{$task->id}/breakdown")
            ->assertStatus(201)
            ->assertJsonPath('data.type', 'task_breakdown')
            ->assertJsonPath('data.task_id', $task->id)
            ->assertJsonPath('data.model_name', 'fake-model')
            ->assertJsonPath('data.response_json.summary', $breakdownPayload['summary'])
            ->assertJsonCount(2, 'data.response_json.subtasks');

        $recommendationId = $response->json('data.id');
        $this->assertDatabaseHas('ai_recommendations', [
            'id' => $recommendationId,
            'user_id' => $owner->id,
            'task_id' => $task->id,
            'type' => 'task_breakdown',
        ]);

        Http::assertSent(function (HttpClientRequest $request): bool {
            return $request->hasHeader('x-goog-api-key', 'fake-key-secret-123')
                && ! str_contains($request->url(), 'fake-key-secret-123')
                && str_contains($request->url(), '/models/fake-model:generateContent');
        });
    }

    public function test_priority_insight_filters_fictitious_task_ids_and_handles_empty_active_tasks(): void
    {
        config([
            'services.gemini.api_key' => 'fake-key',
            'services.gemini.model' => 'fake-model',
            'services.gemini.base_url' => 'https://generativelanguage.googleapis.com/v1beta',
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Tidak ada tugas aktif -> 422
        $this->postJson('/api/ai/priority-insight')
            ->assertStatus(422)
            ->assertJson(['message' => 'Belum ada tugas aktif untuk dianalisis.']);

        $activeTask = Task::query()->create([
            'user_id' => $user->id,
            'title' => 'Tugas Aktif 1',
            'status' => 'pending',
            'smart_score' => 88.00,
            'priority_label' => 'critical',
        ]);

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'finishReason' => 'STOP',
                        'content' => [
                            'parts' => [
                                [
                                    'text' => json_encode([
                                        'overview' => 'Prioritaskan tugas kritis lebih awal.',
                                        'recommended_order' => [
                                            [
                                                'task_id' => $activeTask->id,
                                                'title' => 'Tugas Aktif 1',
                                                'reason' => 'Skor SMART tertinggi.',
                                                'suggested_action' => 'Kerjakan bagian utama hari ini.',
                                            ],
                                            [
                                                'task_id' => 999999,
                                                'title' => 'Tugas Fiktif Halusinasi AI',
                                                'reason' => 'Tidak boleh lolos.',
                                                'suggested_action' => 'Harus dibuang.',
                                            ],
                                        ],
                                        'weekly_focus' => ['Selesaikan tugas kritis.'],
                                        'risk_alerts' => ['Pantau tenggat terdekat.'],
                                    ]),
                                ],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $res = $this->postJson('/api/ai/priority-insight')
            ->assertStatus(201)
            ->assertJsonPath('data.type', 'priority_insight')
            ->assertJsonPath('data.task_id', null)
            ->assertJsonCount(1, 'data.response_json.recommended_order')
            ->assertJsonPath('data.response_json.recommended_order.0.task_id', $activeTask->id);

        $this->assertDatabaseHas('ai_recommendations', [
            'id' => $res->json('data.id'),
            'user_id' => $user->id,
            'type' => 'priority_insight',
        ]);
    }

    public function test_gemini_rate_limit_returns_429_without_saving_record(): void
    {
        config([
            'services.gemini.api_key' => 'fake-key',
            'services.gemini.model' => 'fake-model',
            'services.gemini.base_url' => 'https://generativelanguage.googleapis.com/v1beta',
        ]);

        $user = User::factory()->create();
        $task = Task::query()->create([
            'user_id' => $user->id,
            'title' => 'Tugas Rate Limit',
            'status' => 'pending',
            'smart_score' => 50.00,
            'priority_label' => 'high',
        ]);

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'error' => ['code' => 429, 'message' => 'Quota exceeded'],
            ], 429),
        ]);

        Sanctum::actingAs($user);

        $this->postJson("/api/ai/tasks/{$task->id}/breakdown")
            ->assertStatus(429)
            ->assertJsonStructure(['message']);

        $this->assertDatabaseCount('ai_recommendations', 0);
    }

    public function test_recommendations_history_and_delete_are_isolated_per_user(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $rec = AiRecommendation::query()->create([
            'user_id' => $owner->id,
            'task_id' => null,
            'type' => 'priority_insight',
            'prompt_summary' => 'Uji riwayat',
            'response_json' => ['overview' => 'Ringkas'],
            'model_name' => 'fake-model',
        ]);

        Sanctum::actingAs($other);
        $this->getJson('/api/ai/recommendations')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        $this->deleteJson("/api/ai/recommendations/{$rec->id}")
            ->assertStatus(404);

        Sanctum::actingAs($owner);
        $this->getJson('/api/ai/recommendations')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $rec->id);

        $this->deleteJson("/api/ai/recommendations/{$rec->id}")
            ->assertStatus(200);

        $this->assertDatabaseMissing('ai_recommendations', ['id' => $rec->id]);
    }
}
