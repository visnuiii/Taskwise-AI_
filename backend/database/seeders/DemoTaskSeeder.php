<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Task;
use App\Models\User;
use App\Services\SmartCalculator;
use Illuminate\Database\Seeder;

class DemoTaskSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()->firstOrCreate(
            ['email' => 'demo@taskwise.local'],
            [
                'name' => 'Mahasiswa Demo',
                'password' => 'password',
                'email_verified_at' => now(),
            ],
        );

        $courseDefinitions = [
            ['code' => 'IF501', 'name' => 'Rekayasa Perangkat Lunak', 'lecturer' => 'Dosen RPL', 'color' => '#6366f1'],
            ['code' => 'IF502', 'name' => 'Keamanan Siber', 'lecturer' => 'Dosen Keamanan Siber', 'color' => '#ef4444'],
            ['code' => 'IF503', 'name' => 'Kecerdasan Buatan', 'lecturer' => 'Dosen AI', 'color' => '#10b981'],
            ['code' => 'IF504', 'name' => 'Jaringan Komputer', 'lecturer' => 'Dosen Jaringan', 'color' => '#f59e0b'],
        ];

        $coursesByCode = [];
        foreach ($courseDefinitions as $item) {
            $coursesByCode[$item['code']] = Course::query()->updateOrCreate(
                ['user_id' => $user->id, 'code' => $item['code']],
                [
                    'name' => $item['name'],
                    'lecturer' => $item['lecturer'],
                    'color' => $item['color'],
                ],
            );
        }

        $tasks = [
            [
                'course_code' => 'IF501',
                'title' => 'Laporan Akhir & Demo Proyek Web',
                'description' => 'Finalisasi dokumentasi, uji fitur utama, dan persiapan demo tim.',
                'deadline' => now()->addDay()->setTime(23, 59),
                'status' => 'in_progress',
                'estimated_hours' => 8.00,
                'is_team_task' => true,
                'grade_weight_percent' => 30.00,
                'scores' => ['C1' => 5, 'C2' => 5, 'C3' => 4, 'C4' => 4, 'C5' => 5],
            ],
            [
                'course_code' => 'IF502',
                'title' => 'Lab Eksploitasi & Laporan Kerentanan',
                'description' => 'Pengujian skenario SQL injection lokal dan penulisan langkah mitigasi.',
                'deadline' => now()->addDays(2)->setTime(23, 59),
                'status' => 'pending',
                'estimated_hours' => 6.00,
                'is_team_task' => false,
                'grade_weight_percent' => 20.00,
                'scores' => ['C1' => 4, 'C2' => 4, 'C3' => 4, 'C4' => 4, 'C5' => 1],
            ],
            [
                'course_code' => 'IF503',
                'title' => 'Presentasi Kelompok Algoritma Pencarian',
                'description' => 'Susun slide perbandingan BFS, DFS, dan A* beserta studi kasus singkat.',
                'deadline' => now()->addDays(5)->setTime(20, 0),
                'status' => 'pending',
                'estimated_hours' => 4.00,
                'is_team_task' => true,
                'grade_weight_percent' => 15.00,
                'scores' => ['C1' => 3, 'C2' => 3, 'C3' => 3, 'C4' => 3, 'C5' => 4],
            ],
            [
                'course_code' => 'IF504',
                'title' => 'Ringkasan Materi Protokol Routing',
                'description' => 'Rangkum perbedaan routing statis, RIP, dan OSPF dalam dua halaman.',
                'deadline' => now()->addDays(10)->setTime(23, 59),
                'status' => 'pending',
                'estimated_hours' => 2.00,
                'is_team_task' => false,
                'grade_weight_percent' => 10.00,
                'scores' => ['C1' => 2, 'C2' => 3, 'C3' => 2, 'C4' => 2, 'C5' => 1],
            ],
            [
                'course_code' => 'IF504',
                'title' => 'Latihan Soal Konsep Subnetting',
                'description' => 'Kerjakan lima soal latihan CIDR untuk persiapan kuis mendatang.',
                'deadline' => now()->addDays(18)->setTime(23, 59),
                'status' => 'pending',
                'estimated_hours' => 1.00,
                'is_team_task' => false,
                'grade_weight_percent' => 4.00,
                'scores' => ['C1' => 1, 'C2' => 1, 'C3' => 2, 'C4' => 1, 'C5' => 1],
            ],
        ];

        $calculator = app(SmartCalculator::class);

        foreach ($tasks as $data) {
            $scores = $data['scores'];
            $course = $coursesByCode[$data['course_code']];
            unset($data['scores'], $data['course_code']);

            $task = Task::query()->updateOrCreate(
                ['user_id' => $user->id, 'title' => $data['title']],
                array_merge($data, ['course_id' => $course->id]),
            );

            $calculator->applyToTask($task, $scores);
        }
    }
}
