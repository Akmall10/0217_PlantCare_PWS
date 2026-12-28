# 0217_PlantCare_PWS — Backend Web Service (REST API)

Repositori proyek akhir mata kuliah **Pengembangan Web Service (PWS)** — Universitas Muhammadiyah Yogyakarta.

**PlantCare Backend Web Service** menyediakan layanan REST API berbasis JSON untuk mengelola koleksi tanaman hias, data master kategori dan jenis perawatan, jadwal perawatan berulang, serta jurnal pertumbuhan tanaman. Layanan ini dibangun dengan **Node.js, Express.js, PostgreSQL, Sequelize ORM, JWT + Refresh Token, RBAC, Rate Limiting, Layered Architecture (`Controller → Service → Repository`), Swagger UI, Jest/Supertest**, dan di-deploy online di **Vercel + Supabase**.

### Tautan Cepat (Online)
- **Repositori GitHub:** https://github.com/Akmall10/0217_PlantCare_PWS
- **Base URL API (Vercel):** https://0217-backend-pws.vercel.app
- **Health Check:** https://0217-backend-pws.vercel.app/api/health
- **Swagger UI (Online):** https://0217-backend-pws.vercel.app/api-docs
- **Tampilan Chatbot AI (Online):** https://0217-backend-pws.vercel.app/chatbot
- **Dokumen OpenAPI 3.0.3:** https://0217-backend-pws.vercel.app/openapi.json
- **Postman Collection:** `backend/docs/PlantCare-API.postman_collection.json` (29 request + 134 contoh respons sukses/error)

---

## Arsitektur & Teknologi

Backend menerapkan **Layered Architecture** (`Routes → Middleware → Controller → Service → Repository → Model/ORM → PostgreSQL`) sehingga lapisan HTTP, logika bisnis, dan akses basis data terpisah jelas dan mudah diuji dengan *mock repository*.

| Komponen | Teknologi | Status |
| --- | --- | --- |
| **Backend REST API** | Node.js, Express.js, Sequelize ORM, `pg`, `cors`, `dotenv` | Selesai |
| **Keamanan & Akses** | `bcrypt` (cost 10), JWT (`accessToken` 15m, `refreshToken` 7d revocable + `jwtid`), RBAC (`admin`/`user`), `express-rate-limit` | Selesai |
| **Arsitektur Berlapis** | `Routes → Middleware → Controller → Service → Repository → Model` + `AppError` | Selesai |
| **Basis Data** | PostgreSQL (Supabase Cloud & Lokal), 7 tabel & 7 model Sequelize berelasi (`CASCADE` & `RESTRICT`) | Selesai |
| **Dokumentasi API** | Swagger UI (`/api-docs`), OpenAPI 3.0.3 (`/openapi.json`), Postman Collection (29 endpoint) | Selesai |
| **Chatbot AI (Nilai Tambah)** | `POST /api/chatbot` (OpenRouter.ai client + fallback berbasis data DB) & Web UI interaktif di `/chatbot` | Selesai |
| **Pengujian Otomatis** | Swagger smoke test (3), Unit test mock repository (40), Integration test PostgreSQL (18) — Coverage **93.31% Stmts / 94.47% Lines** | Selesai |
| **Deployment** | Vercel (Serverless Backend) + Supabase (Cloud PostgreSQL) + config PM2 & contoh Nginx | Selesai & Online |

---

## Struktur Direktori

```text
0217_PlantCare_PWS/
├── .gitignore
├── README.md
└── backend/
    ├── .env.example
    ├── .vercelignore
    ├── ecosystem.config.js           # Konfigurasi PM2 Process Manager
    ├── package.json
    ├── package-lock.json
    ├── server.js                     # Entry point Express & lazy DB init (Vercel)
    ├── vercel.json
    ├── docs/
    │   ├── openapi.json              # Spesifikasi OpenAPI 3.0.3 (28 operasi)
    │   ├── swagger.js                # Route /api-docs dan /openapi.json
    │   ├── PlantCare-API.postman_collection.json
    │   └── nginx-plantcare.conf      # Contoh reverse proxy Nginx
    ├── scripts/
    │   └── verify-backend.js         # Verifikasi skema, model, layer, route, OpenAPI, Postman
    ├── tests/
    │   ├── swagger.test.js           # Smoke test Swagger/OpenAPI & proteksi JWT
    │   ├── unit/                     # 7 suite unit test (40 test dengan mock repository)
    │   │   ├── authService.spec.js
    │   │   ├── kategoriService.spec.js
    │   │   ├── jenisPerawatanService.spec.js
    │   │   ├── tanamanService.spec.js
    │   │   ├── jadwalService.spec.js
    │   │   ├── jurnalService.spec.js
    │   │   └── utilsAndMiddleware.spec.js
    │   └── integration/
    │       └── api.spec.js           # Integration test Express + Sequelize + PostgreSQL asli
    └── src/
        ├── db.js                     # Koneksi Sequelize + SSL otomatis untuk production/Vercel
        ├── schema.sql                # DDL 7 tabel PostgreSQL + constraint CHECK/UNIQUE/FK
        ├── seed.js                   # Seeding idempotent admin, kategori, dan jenis perawatan
        ├── models/                   # 7 model Sequelize + asosiasi (index.js)
        ├── repositories/             # Lapisan akses data (6 modul)
        ├── services/                 # Lapisan logika bisnis & validasi (6 modul)
        ├── controllers/              # Lapisan HTTP tipis (6 modul)
        ├── middleware/
        │   ├── auth.js               # authenticateToken & requireAdmin
        │   └── rateLimit.js          # apiLimiter (300/15m) & authLimiter (10/15m)
        ├── routes/                   # 6 grup routing Express
        └── utils/
            ├── AppError.js           # Kelas AppError & handleControllerError
            ├── dateAttr.js           # Serialisasi DATEONLY konsisten UTC
            └── helpers.js            # Helper tanggal WIB (UTC+7) & adminReadOnly
```

---

## Skema Basis Data PostgreSQL (7 Entitas Berelasi)

Skema didefinisikan pada `backend/src/schema.sql` dan dipetakan ke 7 model Sequelize di `backend/src/models/`:

1. `users` — akun pengguna (`role`: `admin` / `user`, `password_hash` `bcrypt`).
2. `refresh_tokens` — penyimpanan *refresh token* berumur 7 hari dengan status `revoked` (`ON DELETE CASCADE` ke `users`).
3. `kategori` — master kategori tanaman dengan `kebutuhan_cahaya` (`rendah`, `sedang`, `tinggi`).
4. `jenis_perawatan` — master jenis perawatan (`Menyiram`, `Memupuk`, `Memangkas`, `Mengganti Media Tanam`).
5. `tanaman` — koleksi tanaman milik pengguna (`user_id` `ON DELETE CASCADE`, `kategori_id` `ON DELETE RESTRICT`).
6. `jadwal_perawatan` — aturan perawatan berulang per tanaman (`tanaman_id` `ON DELETE CASCADE`, `jenis_perawatan_id` `ON DELETE RESTRICT`).
7. `jurnal_pertumbuhan` — catatan pertumbuhan dan `foto_path` per tanaman (`tanaman_id` `ON DELETE CASCADE`).

---

## Panduan Instalasi, Menjalankan, dan Pengujian Lokal

### 1. Prasyarat
- Node.js versi LTS (v18+ / v22)
- PostgreSQL lokal (atau Supabase)

### 2. Instalasi & Konfigurasi `.env`
```bash
cd backend
npm install
```

Salin `backend/.env.example` menjadi `backend/.env` lalu sesuaikan kredensialnya (`.env` diabaikan oleh `.gitignore`):
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:password_anda@localhost:5432/plantcare_db
TEST_DATABASE_URL=postgresql://postgres:password_anda@localhost:5432/plantcare_test
JWT_SECRET=kunci_rahasia_access_token
JWT_REFRESH_SECRET=kunci_rahasia_refresh_token
ADMIN_EMAIL=admin@plantcare.com
ADMIN_PASSWORD=password_admin_kuat
```
> **Penting:** `TEST_DATABASE_URL` harus mengarah ke database terpisah yang namanya mengandung kata `test` (misalnya `plantcare_test`), karena integration test membersihkan skema database test sebelum berjalan.

### 3. Menjalankan Server & Pengujian
```bash
# Menjalankan server mode pengembangan (auto-reload)
npm run dev

# Menjalankan server standar
npm start

# Verifikasi skema, model, layered architecture, route, OpenAPI, dan Postman Collection
npm run verify

# Menjalankan seluruh test (Swagger + Unit Test + Integration Test)
npm test

# Menjalankan test secara terpisah
npm run test:swagger
npm run test:unit
npm run test:integration

# Melihat laporan code coverage Jest
npm run test:coverage
```

Akses lokal saat server berjalan:
- **Swagger UI:** http://localhost:5000/api-docs
- **Health Check:** http://localhost:5000/api/health

---

## Dokumentasi Endpoint REST API (29 Endpoint)

Seluruh endpoint mengembalikan format respons JSON seragam:
```json
{
  "success": true,
  "message": "Deskripsi hasil operasi",
  "data": {}
}
```

Endpoint terlindungi mewajibkan header `Authorization: Bearer <access_token>`.

| Method | Endpoint | Deskripsi | Hak Akses | ID SRS |
| --- | --- | --- | --- | --- |
| `GET` | `/` | Status ringkas layanan API | Publik | - |
| `GET` | `/api/health` | Pemeriksaan kesehatan layanan backend | Publik | - |
| `POST` | `/api/auth/register` | Registrasi akun baru (`user`, password di-hash `bcrypt`) | Publik | `AUTH-01`..`AUTH-03`, `ROL-01` |
| `POST` | `/api/auth/login` | Login dan penerbitan `accessToken` (15m) & `refreshToken` (7d) | Publik | `AUTH-04`, `AUTH-06`, `ROL-01` |
| `POST` | `/api/auth/refresh` | Memperbarui `accessToken` memakai `refreshToken` aktif | Publik | `AUTH-06` |
| `POST` | `/api/auth/logout` | Mencabut `refreshToken` (`revoked = TRUE`) di database | Publik / Login | `AUTH-07` |
| `GET` | `/api/kategori?search=` | Daftar & pencarian kategori case-insensitive (`nama ASC`) | Login | `KAT-02`, `KAT-05` |
| `POST` | `/api/kategori` | Tambah kategori baru (validasi nama unik maks. 50 karakter & cahaya) | Admin | `KAT-01`, `KAT-06`, `ROL-04` |
| `PUT` | `/api/kategori/:id` | Ubah data kategori | Admin | `KAT-03`, `KAT-06`, `ROL-04` |
| `DELETE` | `/api/kategori/:id` | Hapus kategori (menolak `409` bila masih dipakai tanaman) | Admin | `KAT-04`, `KAT-06`, `ROL-04` |
| `GET` | `/api/jenis-perawatan?search=` | Daftar & pencarian jenis perawatan | Login | `JNS-02`, `JNS-05` |
| `POST` | `/api/jenis-perawatan` | Tambah master jenis perawatan | Admin | `JNS-01`, `ROL-04` |
| `PUT` | `/api/jenis-perawatan/:id` | Ubah master jenis perawatan | Admin | `JNS-03`, `ROL-04` |
| `DELETE` | `/api/jenis-perawatan/:id` | Hapus jenis perawatan (menolak `409` bila masih dipakai jadwal) | Admin | `JNS-04`, `ROL-04` |
| `GET` | `/api/tanaman?search=&kategori_id=` | Daftar tanaman milik user (atau seluruh tanaman mode baca untuk admin) | Login | `TAN-02`, `TAN-06`, `ROL-03` |
| `GET` | `/api/tanaman/:id` | Detail tanaman lengkap beserta daftar jadwal dan jurnal terkait | Pemilik / Admin | `TAN-03`, `TAN-07` |
| `POST` | `/api/tanaman` | Tambah tanaman baru (validasi tanggal tanam WIB & jumlah >= 1) | User | `TAN-01`, `ROL-03` |
| `PUT` | `/api/tanaman/:id` | Ubah data tanaman milik sendiri | User (Pemilik) | `TAN-04`, `TAN-07`, `ROL-03` |
| `DELETE` | `/api/tanaman/:id` | Hapus tanaman beserta jadwal & jurnal terkait (`CASCADE`) | User (Pemilik) | `TAN-05`, `TAN-07`, `ROL-03` |
| `GET` | `/api/jadwal?search=&status=` | Daftar jadwal perawatan terurut `tanggal_berikutnya ASC` | Login | `JDW-02`, `JDW-03`, `JDW-07` |
| `POST` | `/api/jadwal` | Tambah jadwal perawatan baru untuk tanaman milik sendiri | User | `JDW-01`, `ROL-03` |
| `PUT` | `/api/jadwal/:id` | Ubah jadwal perawatan milik sendiri | User (Pemilik) | `JDW-05`, `ROL-03` |
| `DELETE` | `/api/jadwal/:id` | Hapus jadwal perawatan milik sendiri | User (Pemilik) | `JDW-06`, `ROL-03` |
| `PATCH` | `/api/jadwal/:id/selesai` | Tandai selesai & hitung ulang `tanggal_berikutnya` (`hari ini WIB + interval_hari`) | User (Pemilik) | `JDW-04`, `ROL-03` |
| `GET` | `/api/jurnal?tanaman_id=&search=&kondisi=` | Daftar entri jurnal pertumbuhan terurut dari tanggal terbaru | Login | `JRN-02`, `JRN-03`, `JRN-06` |
| `POST` | `/api/jurnal` | Tambah entri jurnal pertumbuhan (validasi nilai non-negatif & tanggal WIB) | User | `JRN-01`, `ROL-03` |
| `PUT` | `/api/jurnal/:id` | Ubah entri jurnal (mempertahankan `foto_path` lama jika tidak dikirim) | User (Pemilik) | `JRN-04`, `ROL-03` |
| `DELETE` | `/api/jurnal/:id` | Hapus entri jurnal milik sendiri | User (Pemilik) | `JRN-05`, `ROL-03` |
| `POST` | `/api/chatbot` | Asisten chatbot perawatan tanaman (OpenRouter.ai + konteks tanaman & jadwal user) | Login | `CHT-01`..`CHT-02` |

Kode status HTTP: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `429` (rate limit), dan `500`.

### Cara Mencoba di Swagger UI & Postman
- **Swagger UI:** Buka https://0217-backend-pws.vercel.app/api-docs → jalankan `POST /api/auth/login` → salin `accessToken` → klik **Authorize** → tempel token **tanpa** awalan `Bearer ` → coba endpoint lain dengan **Try it out**.
- **Postman:** Impor file `backend/docs/PlantCare-API.postman_collection.json`. Variabel `{{baseUrl}}` sudah diarahkan ke URL Vercel, dan script test pada `POST /api/auth/login` otomatis menyimpan `{{accessToken}}` & `{{refreshToken}}`.

---

## Deployment (Vercel + Supabase)

1. **Supabase:** Buat project PostgreSQL lalu salin *Connection string* (**Transaction pooler**, port `6543`) sebagai `DATABASE_URL`.
2. **Vercel:** Impor repositori `0217_PlantCare_PWS` dan atur **Root Directory** ke `backend`.
3. Isi Environment Variables di Vercel:
   - `NODE_ENV=production`
   - `DATABASE_URL=<connection-string-supabase>`
   - `JWT_SECRET=<secret-acak-1>`
   - `JWT_REFRESH_SECRET=<secret-acak-2>`
   - `ADMIN_PASSWORD=<password-admin-kuat>`
   - `OPENROUTER_API_KEY=<opsional-api-key-openrouter>` *(opsional; tanpa API key, chatbot tetap berfungsi dengan mode asisten lokal berbasis data database)*
   - `OPENROUTER_MODEL=openrouter/free` *(opsional)*
4. Deploy. Skema 7 tabel dan seeding awal berjalan otomatis (*lazy init* idempotent) pada permintaan `/api/...` pertama, dengan koneksi SSL aktif otomatis di Vercel.
5. **Hasil Deployment Aktif:** https://0217-backend-pws.vercel.app/api-docs dan Chatbot UI https://0217-backend-pws.vercel.app/chatbot

*(Untuk deployment berbasis VPS/server mandiri, tersedia `backend/ecosystem.config.js` untuk PM2 dan `backend/docs/nginx-plantcare.conf` sebagai templat reverse proxy Nginx dengan `TRUST_PROXY=1`.)*

---

## Progress Mingguan

### Minggu 1 — Fondasi Backend REST API, Skema PostgreSQL, Autentikasi & CRUDS
- Menyiapkan proyek Node.js + Express, `.gitignore`, `.env.example`, endpoint `/api/health`, serta format respons JSON seragam.
- Membangun skema 7 tabel PostgreSQL (`schema.sql`) lengkap dengan relasi Foreign Key (`ON DELETE CASCADE`, `ON DELETE RESTRICT`), constraint `CHECK` dan `UNIQUE`, serta seeding awal admin dan 4 jenis perawatan wajib.
- Mengimplementasikan autentikasi JWT (`accessToken` + `refreshToken` revocable), hashing `bcrypt`, middleware RBAC (`authenticateToken`, `requireAdmin`), helper tanggal WIB, dan 28 endpoint CRUDS pada 6 grup fitur.

### Minggu 2 — Migrasi Sequelize ORM, Swagger/OpenAPI, dan Persiapan Deployment
- Migrasi seluruh lapisan akses data ke **Sequelize ORM** dengan 7 model dan asosiasi (`hasMany`, `belongsTo`).
- Menambahkan **Swagger UI** (`/api-docs`), dokumen **OpenAPI 3.0.3** (`/openapi.json`) untuk 28 operasi, dan smoke test `tests/swagger.test.js`.
- Memperbaiki keunikan *refresh token* menggunakan `jwtid` (mencegah bentrok saat login beruntun) dan menormalkan format tanggal `DATEONLY`.
- Menyiapkan konfigurasi Vercel (`vercel.json`, *lazy database initialization*) serta mengamankan `ADMIN_PASSWORD` melalui environment variable dan SSL otomatis di Vercel.

### Minggu 3 — Rate Limiting, Layered Architecture, Testing & Coverage, dan Deployment Online
- Menambahkan proteksi **Rate Limiting** (`apiLimiter`: 300 req/15m, `authLimiter`: 10 req/15m) dengan respons `429` JSON seragam.
- Memisahkan seluruh 6 modul fitur (`auth`, `kategori`, `jenisPerawatan`, `tanaman`, `jadwal`, `jurnal`) ke **Layered Architecture** (`Controller → Service → Repository`) beserta kelas error terpusat `AppError`.
- Menambahkan **7 suite unit test** (40 test menggunakan *mock repository*) dan memperluas **integration test** Jest/Supertest (18 test pada PostgreSQL terpisah `plantcare_test`), mencapai **61/61 test lulus** dengan coverage **93.31% Statements / 94.47% Lines**.
- Berhasil **deploy online ke Vercel + Supabase** (terverifikasi login admin, JWT Authorize, dan CRUD di https://0217-backend-pws.vercel.app/api-docs).
- Menambahkan **Postman Collection** (`PlantCare-API.postman_collection.json`, 29 request + 134 contoh respons sukses/error) serta konfigurasi PM2 dan contoh Nginx.
- Menambahkan fitur nilai tambah **Chatbot Asisten Perawatan Tanaman** (`POST /api/chatbot` berbasis klien **OpenRouter.ai** dengan konteks tanaman & jadwal pengguna serta *fallback* otomatis) lengkap dengan **tampilan web interaktif** di `/chatbot` beserta unit & integration test.
