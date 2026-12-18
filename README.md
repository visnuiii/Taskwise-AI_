# TaskWise AI

**TaskWise AI** adalah aplikasi web full-stack Sistem Pendukung Keputusan (SPK) untuk membantu mahasiswa menyusun prioritas tugas akademik secara objektif menggunakan metode **SMART (Simple Multi-Attribute Rating Technique)** serta integrasi **Gemini AI** di sisi server.

---

## 1. Fitur Utama

- **Autentikasi Berbasis Token (Laravel Sanctum):** Registrasi, login, pemeriksaan sesi (`/api/auth/me`), dan logout yang mencabut token aktif.
- **Manajemen Mata Kuliah:** CRUD mata kuliah (kode, nama, dosen pengampu, warna penanda) dengan isolasi data per pengguna.
- **Manajemen Tugas & Filter Lanjutan:** CRUD tugas lengkap dengan pencarian (debounce 300ms), filter status/mata kuliah/prioritas, pengurutan, pembaruan status cepat, dan pagination.
- **Kalkulasi & Transparansi Skor SMART (`C1`–`C5`):**
  - Penilaian 5 kriteria skala `1–5` beserta saran nilai otomatis dari metadata tugas.
  - Pratinjau skor SMART secara real-time di formulir dan verifikasi perhitungan akhir di backend dalam transaksi database.
  - Modal rincian tugas menampilkan tabel transparansi bobot ($w_i$), nilai ($c_i$), utilitas ($u_i$), dan nilai terbobot ($w_i \cdot u_i$).
- **Dashboard Ringkasan:** Statistik jumlah tugas, tugas jatuh tempo $\le 3$ hari, tugas terlambat, distribusi prioritas SMART, serta 5 tugas prioritas tertinggi.
- **Asisten Gemini AI (Server-Side):**
  - **Breakdown Subtugas Tugas:** Memecah satu tugas menjadi langkah kerja konkret, estimasi durasi per langkah, prioritas, dan tips pengerjaan.
  - **Analisis Prioritas SMART:** Menganalisis hingga 10 tugas aktif teratas untuk menghasilkan urutan fokus, fokus mingguan, dan peringatan risiko tenggat.
  - **Riwayat Rekomendasi Tersimpan:** Menyimpan hasil AI di database agar dapat ditinjau ulang atau dihapus tanpa pemanggilan API berulang.

---

## 2. Arsitektur & Tech Stack

Aplikasi dijalankan secara lokal **tanpa Docker** dengan arsitektur terpisah antara SPA frontend dan REST API backend:

- **Backend (`backend/`):** Laravel `13.48.0`, Laravel Sanctum `v4.5.0`, PHP `8.3.6`
- **Database:** MariaDB `10.11.14` (database `taskwise_ai`, timezone `Asia/Jakarta`)
- **Frontend (`frontend/`):** React `^19.3.1`, TypeScript `~7.0.2`, Vite `^8.4.3`, Tailwind CSS `^4.3.5` (`@tailwindcss/vite`), `lucide-react ^1.94.0`, `react-router-dom ^7.18.8`
- **Linting Frontend:** Script `npm run lint` menggunakan `tsc -b` (tanpa `oxlint`) agar kompatibel penuh dengan CPU yang tidak memiliki instruksi AVX/AVX2 (misalnya Intel Celeron N4020).
- **Integrasi Proxy Dev:** Vite meneruskan request `/api` dan `/sanctum` ke `http://127.0.0.1:8000`.

---

## 3. Metode SMART (Simple Multi-Attribute Rating Technique)

Seluruh kriteria saat ini bertipe **benefit** dengan rentang skor mentah $c_i \in \{1, 2, 3, 4, 5\}$:

| Kode | Kriteria | Tipe | Bobot ($w_i$) |
| :--- | :--- | :--- | :---: |
| `C1` | Deadline / Urgensi | Benefit | `0.35` (35%) |
| `C2` | Bobot Nilai | Benefit | `0.25` (25%) |
| `C3` | Kompleksitas | Benefit | `0.15` (15%) |
| `C4` | Estimasi Waktu | Benefit | `0.15` (15%) |
| `C5` | Dampak Tim | Benefit | `0.10` (10%) |
| **Total** | | | **`1.00` (100%)** |

- **Fungsi Utilitas (Benefit):**
  $$u_i = \frac{c_i - 1}{5 - 1} = \frac{c_i - 1}{4}$$
- **Skor Akhir SMART ($0\text{–}100$):**
  $$\text{Skor SMART} = \text{round}\left(\left(\sum_{i=1}^{5} w_i \cdot u_i\right) \times 100,\; 2\right)$$
- **Ambang Label Prioritas:**
  - `critical` (Kritis): $\text{Skor} \ge 75$
  - `high` (Tinggi): $50 \le \text{Skor} < 75$
  - `medium` (Sedang): $25 \le \text{Skor} < 50$
  - `low` (Rendah): $\text{Skor} < 25$

---

## 4. Prasyarat & Cara Menjalankan Lokal

### Prasyarat
- PHP `>= 8.3` (dengan ekstensi `pdo_mysql`, `pdo_sqlite`, `mbstring`, `openssl`, `curl`, `xml`)
- Composer
- Node.js & npm
- MariaDB Server (`10.11+`)

### Langkah Setup

1. **Siapkan Database MariaDB:**
   Buat database `taskwise_ai` dan user lokal (contoh `taskwise_user`) lalu berikan hak akses ke database `taskwise_ai`.

2. **Setup Backend (`backend/`):**
   ```bash
   cd backend
   composer install
   cp .env.example .env
   ```
   Sesuaikan konfigurasi database di `backend/.env` (`DB_CONNECTION=mariadb`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=taskwise_ai`, `DB_USERNAME=...`, `DB_PASSWORD=...`), lalu jalankan:
   ```bash
   php artisan key:generate
   php artisan migrate --seed
   ```
   > **Akun Demo Lokal:** Pada environment `local` atau `testing`, seeder otomatis membuat akun demo `demo@taskwise.local` dengan kata sandi `password`, beserta 4 mata kuliah dan 5 tugas contoh.

3. **Setup Frontend (`frontend/`):**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Jalankan Aplikasi (2 Terminal Terpisah):**
   - Terminal 1 (Backend):
     ```bash
     cd backend
     php artisan serve --host=127.0.0.1 --port=8000
     ```
   - Terminal 2 (Frontend):
     ```bash
     cd frontend
     npm run dev
     ```
   Buka browser ke `http://localhost:5173`.

---

## 5. Konfigurasi Gemini AI

Fitur Asisten AI bersifat opsional dan dikonfigurasi **sepenuhnya di sisi server** melalui `backend/.env`:

```env
GEMINI_API_KEY=isi_api_key_google_ai_studio_anda
GEMINI_MODEL=isi_nama_model_aktif_gemini
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
GEMINI_TIMEOUT=30
```

- Gunakan nama model aktif dari Google AI Studio pada `GEMINI_MODEL`.
- Setelah mengubah `backend/.env`, **restart** proses `php artisan serve`.
- **Keamanan Key:** `GEMINI_API_KEY` hanya dibaca oleh `GeminiService` di backend dan dikirim ke Google API melalui HTTP header `x-goog-api-key` (bukan query parameter URL). API key tidak pernah dikembalikan melalui `/api/ai/status` maupun diekspos ke frontend.

---

## 6. Ringkasan Endpoint API (`/api`)

Total terdapat **23 route** pada prefix `/api`:

### System
- `GET /api/health` — Cek kesehatan aplikasi dan koneksi MariaDB.

### Auth
- `POST /api/auth/register` — Registrasi akun baru (`throttle:10,1`).
- `POST /api/auth/login` — Login dan penerbitan token Sanctum (`throttle:10,1`).
- `GET /api/auth/me` — Profil pengguna yang sedang login (`auth:sanctum`).
- `POST /api/auth/logout` — Pencabutan token Sanctum yang sedang dipakai (`auth:sanctum`).

### Criteria & Dashboard (`auth:sanctum`)
- `GET /api/criteria` — Daftar 5 kriteria SMART aktif beserta skala `1–5`.
- `GET /api/dashboard/summary` — Ringkasan metrik tugas, distribusi prioritas, dan 5 tugas teratas.

### Courses (`auth:sanctum`)
- `GET /api/courses` — Daftar mata kuliah milik user beserta `tasks_count`.
- `POST /api/courses` — Tambah mata kuliah baru.
- `GET /api/courses/{course}` — Detail satu mata kuliah milik user.
- `PUT|PATCH /api/courses/{course}` — Perbarui mata kuliah milik user.
- `DELETE /api/courses/{course}` — Hapus mata kuliah (tugas terkait tetap tersimpan dengan `course_id = null`).

### Tasks (`auth:sanctum`)
- `GET /api/tasks` — Daftar tugas milik user (filter `status`, `course_id`, `priority_label`, `search`, `sort`, pagination).
- `POST /api/tasks` — Tambah tugas baru beserta penilaian `C1`–`C5` dan kalkulasi skor SMART.
- `GET /api/tasks/{task}` — Detail tugas beserta rincian `scores`.
- `PUT|PATCH /api/tasks/{task}` — Perbarui metadata tugas dan/atau hitung ulang skor SMART.
- `PATCH /api/tasks/{task}/status` — Ubah status tugas (`pending`, `in_progress`, `completed`) dan sinkronkan `completed_at`.
- `DELETE /api/tasks/{task}` — Hapus tugas beserta `task_scores` terkait.

### AI (`auth:sanctum`)
- `GET /api/ai/status` — Status kesiapan konfigurasi Gemini AI (`configured`, `model`).
- `GET /api/ai/recommendations` — Daftar riwayat rekomendasi AI milik user (filter `type`, `task_id`, pagination).
- `POST /api/ai/tasks/{task}/breakdown` — Hasilkan breakdown subtugas untuk tugas milik user (`throttle:10,1`).
- `POST /api/ai/priority-insight` — Hasilkan analisis urutan fokus hingga 10 tugas aktif teratas (`throttle:10,1`).
- `DELETE /api/ai/recommendations/{recommendation}` — Hapus satu riwayat rekomendasi AI milik user.

---

## 7. Pengujian & Build

- **Backend Feature & Unit Tests** (berjalan di SQLite `:memory:` sesuai `backend/phpunit.xml` tanpa menyentuh MariaDB lokal):
  ```bash
  cd backend
  php artisan test
  ```
- **Frontend Type-Check & Production Build:**
  ```bash
  npm --prefix frontend run lint
  npm --prefix frontend run build
  ```

---

## 8. Struktur Direktori Singkat & Catatan Keamanan

```text
TaskWiseAi/
├── backend/
│   ├── app/
│   │   ├── Exceptions/GeminiException.php
│   │   ├── Http/Controllers/Api/   # Auth, Course, Criterion, Dashboard, Task, Ai
│   │   ├── Http/Requests/          # FormRequest validasi Auth, Course, Task
│   │   ├── Http/Resources/         # CourseResource, TaskResource, AiRecommendationResource
│   │   ├── Models/                 # User, Course, Criterion, CriterionScale, Task, TaskScore, AiRecommendation
│   │   └── Services/               # SmartCalculator, GeminiService
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/                # SmartCriteriaSeeder, DemoTaskSeeder, DatabaseSeeder
│   ├── routes/api.php
│   └── tests/Feature/AiApiTest.php
├── frontend/
│   └── src/
│       ├── components/             # ai/, auth/, layout/, tasks/, ui/
│       ├── context/AuthContext.tsx
│       ├── lib/                    # api.ts, format.ts, smart.ts
│       ├── pages/                  # Login, Register, Dashboard, Tasks, Courses, Ai
│       └── types/api.ts
└── README.md
```

**Catatan Keamanan Dasar:**
- Timezone aplikasi dikonfigurasi ke `Asia/Jakarta` (WIB).
- Seluruh query dan mutasi `Course`, `Task`, serta `AiRecommendation` terisolasi ke `$request->user()` (akses ke resource milik user lain mengembalikan `404` JSON).
- Endpoint autentikasi (`/auth/register`, `/auth/login`) dan generasi AI (`/ai/tasks/{task}/breakdown`, `/ai/priority-insight`) dilindungi rate limit `throttle:10,1`.
- Output Gemini AI dirender sebagai teks JSX biasa di frontend tanpa `dangerouslySetInnerHTML`.
- File `.env`, database lokal `*.sqlite*`, `node_modules/`, `vendor/`, dan `dist/` diabaikan oleh `.gitignore` dan tidak pernah di-commit ke Git.
