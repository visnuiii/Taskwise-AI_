<?php

namespace Database\Seeders;

use App\Models\Criterion;
use App\Models\CriterionScale;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SmartCriteriaSeeder extends Seeder
{
    public function run(): void
    {
        $criteria = [
            [
                'code' => 'C1',
                'name' => 'Deadline / Urgensi',
                'description' => 'Seberapa dekat batas waktu pengumpulan tugas.',
                'type' => 'benefit',
                'default_weight' => 0.3500,
                'sort_order' => 1,
                'scales' => [
                    ['score' => 1, 'label' => '> 14 hari', 'description' => 'Sangat longgar, masih lebih dari dua minggu.'],
                    ['score' => 2, 'label' => '8–14 hari', 'description' => 'Cukup longgar, sekitar satu hingga dua minggu.'],
                    ['score' => 3, 'label' => '4–7 hari', 'description' => 'Sedang, tersisa kurang dari seminggu.'],
                    ['score' => 4, 'label' => '2–3 hari', 'description' => 'Mendesak, tersisa beberapa hari lagi.'],
                    ['score' => 5, 'label' => '≤ 24 jam', 'description' => 'Sangat mendesak, jatuh tempo hari ini atau besok.'],
                ],
            ],
            [
                'code' => 'C2',
                'name' => 'Bobot Nilai',
                'description' => 'Besarnya kontribusi tugas terhadap nilai akhir mata kuliah.',
                'type' => 'benefit',
                'default_weight' => 0.2500,
                'sort_order' => 2,
                'scales' => [
                    ['score' => 1, 'label' => '< 5%', 'description' => 'Pengaruh sangat kecil terhadap nilai akhir.'],
                    ['score' => 2, 'label' => '5–9%', 'description' => 'Tugas latihan rutin atau kuis ringan.'],
                    ['score' => 3, 'label' => '10–19%', 'description' => 'Tugas terstruktur atau praktikum menengah.'],
                    ['score' => 4, 'label' => '20–29%', 'description' => 'Komponen besar seperti proyek atau UTS.'],
                    ['score' => 5, 'label' => '≥ 30%', 'description' => 'Komponen krusial penentu nilai akhir mata kuliah.'],
                ],
            ],
            [
                'code' => 'C3',
                'name' => 'Kompleksitas',
                'description' => 'Tingkat kesulitan teknis atau kedalaman analisis tugas.',
                'type' => 'benefit',
                'default_weight' => 0.1500,
                'sort_order' => 3,
                'scales' => [
                    ['score' => 1, 'label' => 'Sangat ringan', 'description' => 'Bisa dikerjakan langsung dalam satu langkah.'],
                    ['score' => 2, 'label' => 'Ringan', 'description' => 'Butuh pemahaman dasar tanpa riset berat.'],
                    ['score' => 3, 'label' => 'Menengah', 'description' => 'Perlu referensi, analisis, atau debugging ringan.'],
                    ['score' => 4, 'label' => 'Tinggi', 'description' => 'Melibatkan integrasi beberapa konsep atau modul.'],
                    ['score' => 5, 'label' => 'Sangat tinggi', 'description' => 'Proyek besar, riset mendalam, atau multi-komponen.'],
                ],
            ],
            [
                'code' => 'C4',
                'name' => 'Estimasi Waktu',
                'description' => 'Perkiraan total jam fokus yang diperlukan hingga selesai.',
                'type' => 'benefit',
                'default_weight' => 0.1500,
                'sort_order' => 4,
                'scales' => [
                    ['score' => 1, 'label' => '< 1 jam', 'description' => 'Selesai dalam satu sesi singkat.'],
                    ['score' => 2, 'label' => '1–2 jam', 'description' => 'Butuh satu sesi belajar fokus.'],
                    ['score' => 3, 'label' => '3–5 jam', 'description' => 'Memerlukan sekitar setengah hari pengerjaan.'],
                    ['score' => 4, 'label' => '6–10 jam', 'description' => 'Perlu dicicil dalam beberapa sesi kerja.'],
                    ['score' => 5, 'label' => '> 10 jam', 'description' => 'Butuh perencanaan bertahap beberapa hari.'],
                ],
            ],
            [
                'code' => 'C5',
                'name' => 'Dampak Tim',
                'description' => 'Seberapa besar keterlambatan tugas menghambat anggota kelompok lain.',
                'type' => 'benefit',
                'default_weight' => 0.1000,
                'sort_order' => 5,
                'scales' => [
                    ['score' => 1, 'label' => 'Mandiri penuh', 'description' => 'Hanya memengaruhi diri sendiri.'],
                    ['score' => 2, 'label' => 'Koordinasi ringan', 'description' => 'Tugas individu dengan diskusi singkat.'],
                    ['score' => 3, 'label' => 'Berbagi hasil', 'description' => 'Output dipakai sebagai bahan diskusi kelompok.'],
                    ['score' => 4, 'label' => 'Menghambat sebagian', 'description' => 'Keterlambatan menunda bagian anggota tim lain.'],
                    ['score' => 5, 'label' => 'Kritis bagi tim', 'description' => 'Jalur utama presentasi atau proyek kelompok.'],
                ],
            ],
        ];

        DB::transaction(function () use ($criteria): void {
            foreach ($criteria as $item) {
                $scales = $item['scales'];
                unset($item['scales']);

                $criterion = Criterion::query()->updateOrCreate(
                    ['code' => $item['code']],
                    array_merge($item, ['is_active' => true]),
                );

                foreach ($scales as $scale) {
                    CriterionScale::query()->updateOrCreate(
                        [
                            'criterion_id' => $criterion->id,
                            'score' => $scale['score'],
                        ],
                        [
                            'label' => $scale['label'],
                            'description' => $scale['description'],
                        ],
                    );
                }
            }
        });
    }
}
