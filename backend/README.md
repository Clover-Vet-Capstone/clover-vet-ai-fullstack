# Backend Sistem Booking Clover Vet

Backend untuk sistem booking klinik hewan: menyimpan, memvalidasi, dan mengelola data booking. Dipakai oleh chatbot (AE), website, dan dashboard admin (FS).

**Teknologi:** Node.js 22, Express, PostgreSQL 16, `pg`, `zod`, `bcryptjs`, `jsonwebtoken`.

## Prasyarat
- Node.js 22 atau lebih baru (cek: `node -v`)
- PostgreSQL 16 yang sedang berjalan, beserta pgAdmin
- Git

## Cara memasang
```bash
git clone <url-repositori>
cd <nama-repositori>/backend
npm install
```

## Menyiapkan database
1. Buat database kosong bernama `clover_vet` (di pgAdmin: klik kanan **Databases**, **Create**, **Database**; atau jalankan `CREATE DATABASE clover_vet;`).
2. Buat tabel: buka **Query Tool** pada database `clover_vet`, tempel seluruh isi `src/db/schema.sql`, lalu jalankan (F5). Hasilnya 6 tabel: `pemilik`, `hewan`, `layanan`, `dokter`, `pengguna`, `booking`, beserta data awal layanan dan dokter contoh.
   Peringatan: `schema.sql` hanya untuk database kosong. Menjalankannya ulang di database yang sudah berisi akan gagal, dan menghapus tabel berarti menghapus datanya.

## Mengisi file `.env`
Salin contohnya, lalu isi nilainya:
```bash
cp .env.example .env
```
| Variabel | Isi |
|---|---|
| `PORT` | Port server (bawaan `3000`) |
| `DB_HOST`, `DB_PORT` | Alamat PostgreSQL (bawaan `localhost` dan `5432`) |
| `DB_USER`, `DB_PASSWORD` | Pengguna dan kata sandi PostgreSQL |
| `DB_NAME` | Nama database (`clover_vet`) |
| `SERVICE_KEY` | Kunci rahasia untuk chatbot (header `X-Service-Key`) |
| `JWT_RAHASIA` | Rahasia penanda tangan token login admin |
| `JWT_BERLAKU` | Masa berlaku token (bawaan `8h`) |

Membuat nilai acak untuk `SERVICE_KEY` dan `JWT_RAHASIA` (jalankan dua kali, satu nilai untuk tiap variabel):
```bash
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```
**File `.env` berisi rahasia dan tidak boleh masuk Git atau dibagikan.** Server harus dimatikan dan dijalankan ulang setiap kali `.env` diubah.

## Membuat akun admin
```bash
npm run buat-pengguna -- <nama_pengguna> <admin|superadmin>
```
Kata sandi (minimal 8 karakter) diketik saat diminta. Menjalankannya lagi dengan nama yang sama berarti mengganti kata sandi.

## Menjalankan
```bash
npm run dev     # pengembangan: server restart otomatis saat file berubah
npm start       # menjalankan biasa
```
Cek server dan database: buka `GET http://localhost:3000/health`. Hasil yang benar: `{"status":"ok","database":"terhubung",...}`.

## Menjalankan tes
```bash
npm test
```
Tes otomatis mencakup validasi, normalisasi, aturan jadwal, autentikasi, dan penanganan error. Tes ini tidak butuh database. Untuk menguji endpoint secara manual, pakai koleksi Thunder Client (lihat `docs/`).

## Struktur proyek
```
src/
  config/aturan.js        aturan booking (jam, slot, kapasitas, batas) dan daftar nilai
  db/                     koneksi database, schema.sql, skrip buat-pengguna
  middleware/             kunci layanan, token login, penanganan error
  routes/                 alamat endpoint (chatbot, auth, booking, referensi)
  services/               logika bisnis dan query database
  utils/                  normalisasi, waktu, pembungkus async, daftar error
  validasi/               skema validasi (zod)
  app.js, server.js       aplikasi Express dan penyalaannya
docs/                     kamus data, panduan API, ERD
```

## Ringkasan endpoint
Rincian lengkap beserta contoh ada di `docs/API.md`.
| Untuk | Endpoint |
|---|---|
| Chatbot (`X-Service-Key`) | `GET /api/chatbot/ping`, `GET /api/availability`, `POST /api/bookings` |
| Admin (`Authorization: Bearer <token>`) | `POST /api/auth/masuk`, `GET /api/auth/saya`, `GET`/`POST /api/booking`, `GET`/`PATCH /api/booking/{id}`, `PATCH /api/booking/{id}/status` |
| Data pendukung (token admin) | `GET /api/layanan`, `GET /api/dokter`, `GET /api/referensi` |
| Umum | `GET /health` |

## Aturan bisnis yang dipakai (asumsi sementara)
- Jam operasional 09:00-21:00 (slot terakhir 20:00), slot 30 menit. Jam kedatangan boleh menit berapa pun sampai 20:29.
- Kapasitas 1 booking per slot per jalur (medis dan grooming terpisah). Aturan ini berasal dari asumsi tim chatbot dan **belum dikonfirmasi klinik**. Semua nilainya ada di `src/config/aturan.js`.
- Booking dari chatbot dan website minimal 2 jam dan maksimal 14 hari ke depan. Admin dikecualikan.
- Status: `menunggu`, `dikonfirmasi`, `selesai`, `dibatalkan`, dengan perpindahan yang diatur (lihat `docs/API.md`).

## Status pengembangan
| Fitur | Status |
|---|---|
| Ketersediaan slot, pembuatan booking, idempotency | Selesai |
| Login admin (dua peran), daftar, detail, buat, dan ubah booking | Selesai |
| Data pendukung untuk dropdown | Selesai |
| Form booking website (endpoint publik), konfirmasi WhatsApp | Menunggu keputusan tim |
| Riwayat chat dan status HANDOVER | Menunggu keputusan tim |
| Statistik, tab pasien, tagihan, rekam medis, gaji | Belum dikerjakan |
| Penerapan ke VPS (Docker) | Belum dikerjakan |

## Masalah yang sering muncul
| Gejala | Penyebab dan solusi |
|---|---|
| `/health` menjawab `database: tidak terhubung` | Cek `DB_*` di `.env` (kata sandi, nama database, port) dan pastikan PostgreSQL berjalan. Restart server setelah mengubah `.env` |
| `EPROTO ... WRONG_VERSION_NUMBER` di Thunder Client | Alamat memakai `https://`. Pakai `http://` untuk server lokal |
| 401 `KUNCI_LAYANAN_SALAH` | Header `X-Service-Key` harus sama persis dengan `SERVICE_KEY` di `.env`. Salin, jangan diketik |
| 401 `TOKEN_TIDAK_VALID` | Pakai token dari hasil login (bukan `JWT_RAHASIA`) dengan format `Bearer <token>`. Token berlaku 8 jam |
| `Missing script: ...` | Periksa bagian `scripts` di `package.json` |
| Port sudah dipakai | Ubah `PORT` di `.env` |
| 422 pada `jam_kedatangan` | Jam harus antara 09:00 dan 20:29 |

## Aturan kerja
- Jangan pernah memasukkan `.env`, kunci, token, atau kata sandi ke Git, dokumen, atau screenshot.