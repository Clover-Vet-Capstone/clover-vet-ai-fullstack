# Clover Vet — Backend API

Backend untuk sistem klinik hewan **Clover Vet**: booking, pasien, rekam medis, tagihan & pembayaran, penggajian karyawan, serta inbox chat WhatsApp yang terhubung ke chatbot AI ("Clovie").

Backend ini melayani tiga klien:

| Klien | Cara akses | Autentikasi |
|---|---|---|
| **Dashboard admin** (folder `Admin`) | REST `/api/*` | `Authorization: Bearer <JWT>` |
| **Chatbot AI** (server ke server) | REST `/api/chatbot/*`, `/api/availability`, `/api/bookings`, `/api/config` | `X-Service-Key: <SERVICE_KEY>` |
| **Evolution API** (WhatsApp gateway) | Webhook `POST /api/webhook/evolution` | Header `x-webhook-rahasia` |

> Dokumentasi lengkap ada di folder [`docs/`](./docs):
> [API.md](./docs/API.md) · [INTEGRASI-FE.md](./docs/INTEGRASI-FE.md) · [DATABASE.md](./docs/DATABASE.md) · [ARSITEKTUR.md](./docs/ARSITEKTUR.md)

---

## Tech stack

- **Runtime:** Node.js (ES Modules), **Express 5**
- **Database:** PostgreSQL (driver `pg`)
- **Validasi:** `zod`
- **Auth:** JWT (`jsonwebtoken`, HS256) + `bcryptjs`
- **Keamanan:** `helmet`, `cors`, `express-rate-limit`
- **Penyimpanan media:** Cloudflare R2 (`@aws-sdk/client-s3`) atau folder lokal `media-lokal/`
- **Test:** `node --test` (test runner bawaan Node)

## Struktur folder

```
Backend/
├── data/                  # katalog harga layanan (JSON) untuk seed
├── media-lokal/           # foto pelanggan (mode lokal)
├── scripts/
│   ├── cek-integrasi.js   # cek seluruh jalur data (config → DB → BE → FE → alur data)
│   ├── seedHargaLayanan.js
│   └── ujiChat.js         # simulasi pelanggan WhatsApp tanpa Evolution
└── src/
    ├── server.js          # titik masuk: cek .env wajib, jalankan server, sapu sesi, shutdown rapi
    ├── app.js             # susunan middleware + daftar route
    ├── config/            # aturan bisnis (jam buka, kapasitas slot, pembayaran, skema gaji)
    ├── db/                # pool.js, schema.sql, buatPengguna.js
    ├── routes/            # definisi endpoint (tipis: validasi → panggil service)
    ├── services/          # logika bisnis + query SQL
    ├── validasi/          # skema zod untuk body & query
    ├── middleware/        # autentikasi, rate limit, kunci layanan/webhook, log aktivitas, error handler
    ├── utils/             # galat, normalisasi (no HP, umur), waktu, tanda tangan media
    └── integrasi/         # tes integrasi API
```

Pola tiap modul: `routes/x.js` → `validasi/inputX.js` → `services/x.js`.

---

## Memulai (development)

### 1. Prasyarat

- Node.js 18 atau lebih baru (syarat Express 5)
- PostgreSQL
- (Opsional) Evolution API + service chatbot kalau mau menguji alur WhatsApp

### 2. Pasang dependensi

```bash
cd Backend
npm install
```

### 3. Siapkan database

```bash
createdb clover_vet
psql -d clover_vet -f src/db/schema.sql
```

`schema.sql` membuat seluruh tabel dari nol (urutan mengikuti foreign key). Lihat [DATABASE.md](./docs/DATABASE.md).

### 4. Isi `.env`

```bash
cp .env.example .env
```

Minimal yang **wajib** diisi (server langsung berhenti kalau kosong): `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_RAHASIA`, `SERVICE_KEY`.

Buat nilai acak yang kuat untuk `JWT_RAHASIA` (minimal 32 karakter) dan `SERVICE_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Isi data awal

```bash
npm run seed-harga          # isi katalog harga layanan & barang dari data/*.json
npm run buat-pengguna -- admin1 superadmin     # akan menanyakan kata sandi
```

Format: `npm run buat-pengguna -- <nama_pengguna> <superadmin|dokter|admin|paramedis_groomer> [karyawan_id]`

### 6. Jalankan

```bash
npm run dev      # auto-restart saat file berubah
npm start        # produksi
```

Cek: `GET http://localhost:3000/health` → `{ "status": "ok", "database": "terhubung", ... }`

---

## Script npm

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan server dengan `--watch` |
| `npm start` | Jalankan server |
| `npm test` | Jalankan semua unit test (`*.test.js`) |
| `npm run tes:integrasi` | Tes integrasi API (`src/integrasi/api.integrasi.js`) |
| `npm run cek:integrasi` | Laporan ✔/⚠/✘ untuk config, DB, backend, model intent, CORS, alur data. **Backend harus sedang berjalan** |
| `npm run seed-harga` | Seed katalog harga layanan & barang |
| `npm run buat-pengguna` | Buat akun login dari terminal |
| `npm run uji:chat` | Simulasi percakapan pelanggan WhatsApp (butuh `WEBHOOK_SIMULASI=1`) |

---

## Konfigurasi (`.env`)

| Variabel | Wajib | Bawaan | Keterangan |
|---|:--:|---|---|
| `PORT` | | `3000` | Port server |
| `NODE_ENV` | | `development` | `production` menutup CORS bila `CORS_ORIGIN` kosong |
| `TRUST_PROXY` | | kosong | Jumlah proxy di depan backend (mis. `1` untuk Cloudflare Tunnel). **Wajib diisi di belakang proxy**, kalau tidak rate limit menganggap semua orang satu IP |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | ✅ | — | Koneksi PostgreSQL |
| `JWT_RAHASIA` | ✅ | — | Kunci tanda tangan JWT (juga dipakai menandatangani URL media). Disarankan ≥ 32 karakter |
| `JWT_BERLAKU` | | `8h` | Masa berlaku token login |
| `SERVICE_KEY` | ✅ | — | Kunci untuk jalur server-ke-server (header `X-Service-Key`) |
| `CORS_ORIGIN` | | kosong | Daftar origin FE, pisah koma. Kosong = terbuka saat development, **tertutup** saat `NODE_ENV=production` |
| `LOGIN_MAKS_PERCOBAAN` | | `10` | Batas percobaan login gagal per IP per jendela |
| `LOGIN_JENDELA_MENIT` | | `15` | Lebar jendela rate limit login / kunci salah |
| `API_MAKS_PER_MENIT` | | `1200` | Batas request dashboard per IP per menit. Jangan terlalu kecil: FE melakukan polling |
| `KUNCI_SALAH_MAKS_PERCOBAAN` | | `30` | Batas percobaan dengan `X-Service-Key` / rahasia webhook yang salah |
| `INTENT_API_URL` `INTENT_TIMEOUT_MS` | | `http://127.0.0.1:8000`, `3000` | Service klasifikasi intent |
| `CHATBOT_URL` `CHATBOT_KEY` `CHATBOT_TIMEOUT_MS` | | `http://127.0.0.1:8001`, —, `30000` | Service chatbot "Clovie" |
| `MEDIA_BASE_URL` | | `http://localhost:3000/media` | Basis URL media untuk dashboard |
| `MEDIA_MAKS_MB` | | `8` | Batas ukuran foto |
| `MEDIA_DIR` | | `media-lokal` | Folder media lokal |
| `R2_ENDPOINT` `R2_ACCESS_KEY_ID` `R2_SECRET_ACCESS_KEY` `R2_BUCKET` `R2_PUBLIC_URL` | | kosong | Cloudflare R2. `R2_PUBLIC_URL` juga dipakai sebagai daftar host yang diizinkan untuk `path_media` |
| `EVOLUTION_API_URL` `EVOLUTION_API_KEY` `EVOLUTION_INSTANCE` | | kosong | Gateway WhatsApp. Kalau kosong, balasan staf dari dashboard **tidak terkirim** ke WhatsApp (hanya peringatan di log) |
| `NGROK_URL` | | kosong | URL publik untuk development |
| `EVOLUTION_WEBHOOK_RAHASIA` | ✅ untuk webhook | — | Rahasia webhook (header `x-webhook-rahasia`) |
| `EVOLUTION_WEBHOOK_IZINKAN_QUERY` | | `1` di contoh | Mengizinkan rahasia lewat `?rahasia=`. Hanya jalan sementara; **hapus di produksi** karena URL bisa tercatat di log proxy |
| `WEBHOOK_BODY_LIMIT` | | `15mb` | Batas body webhook (foto base64) |
| `WEBHOOK_DEBOUNCE_MS` | | — | Jeda menggabung pesan beruntun dari pelanggan |
| `WEBHOOK_JEDA_BUBBLE_MAKS_MS` | | `6000` | Jeda maksimum antar bubble balasan |
| `WEBHOOK_SIMULASI` | | — | `1` = balasan tidak dikirim ke WhatsApp tapi tetap tercatat (untuk `npm run uji:chat`) |

---

## Peran & hak akses

| Peran | Akses |
|---|---|
| `superadmin` | Semuanya, termasuk gaji, karyawan, pengguna, layanan/barang (tulis), log aktivitas, hapus pasien |
| `dokter` | Operasional klinik + rekam medis; lihat karyawan **tanpa data gaji** |
| `admin` | Operasional klinik (pasien, booking, tagihan, chat, referensi). **Tanpa** rekam medis; detail pasien disaring tanpa diagnosa |
| `paramedis_groomer` | Hanya profil sendiri, slip gaji sendiri, ringkasan & statistik (tanpa data keuangan) |

Akun dibaca ulang dari database di **setiap request**, jadi perubahan peran, penonaktifan, atau ganti kata sandi langsung berlaku tanpa menunggu token habis.

---

## Konvensi singkat

- Semua respons error berbentuk `{ "error": { "kode", "pesan", "detail" } }`
- Validasi gagal → HTTP **422** dengan `detail.fields: [{ field, pesan }]`
- Daftar berpaginasi → `{ data, halaman, per_halaman, total }`
- Tanggal `YYYY-MM-DD`, jam `HH:MM`, zona waktu **Asia/Jakarta (WIB)**
- Uang: **bilangan bulat rupiah**
- Setiap aksi tulis oleh staf yang berhasil dicatat otomatis ke log aktivitas

Detail lengkap di [docs/API.md](./docs/API.md).

---

## Catatan keamanan

- Jangan commit `.env` (sudah ada di `.gitignore`).
- Isi `TRUST_PROXY` bila di belakang proxy/tunnel.
- Matikan `EVOLUTION_WEBHOOK_IZINKAN_QUERY` setelah header `x-webhook-rahasia` diatur di Evolution.
- Set `CORS_ORIGIN` ke domain FE yang sebenarnya di produksi.
- Gunakan `JWT_RAHASIA` dan `SERVICE_KEY` yang acak dan berbeda satu sama lain.

## Shutdown

Server menangani `SIGTERM`/`SIGINT`: menyelesaikan request yang berjalan, menutup pool database, lalu keluar (paksa setelah 10 detik).
