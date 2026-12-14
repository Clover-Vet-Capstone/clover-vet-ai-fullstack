# Clover Vet — AI-Fullstack Developer

Repository ini digunakan untuk mengumpulkan hasil pengembangan aplikasi web dan integrasi sistem pada proyek capstone Clover Vet.

## Scope of Work

- Perancangan UI/UX dan prototipe Figma.
- Pengembangan frontend yang responsif.
- Implementasi backend dan API.
- Perancangan database menggunakan Firebase Firestore.
- Implementasi autentikasi dan keamanan akses admin.
- Integrasi chatbot dengan backend dan dashboard booking.
- Testing, error handling, dan dokumentasi aplikasi.

## Expected Deliverables

- Source code frontend dan backend.
- Dokumentasi struktur proyek dan cara menjalankan aplikasi.
- Dokumentasi API dan integrasi sistem.
- Dokumentasi database serta aturan keamanan.
- Hasil pengujian dan bukti implementasi fitur.

## Contribution Guide

Bagian panduan ini bersifat sementara. Hapus panduan ini dan ganti dengan dokumentasi sesuai kebutuhan learning path, termasuk struktur kode, implementasi fitur, petunjuk instalasi, dan hasil pengujian.

Jangan mengunggah API key, password, token, atau konfigurasi rahasia ke repository.

## Login Staf (Mock)

Login sementara tersedia di aplikasi pelanggan pada `/login`. Jalankan kedua aplikasi di terminal terpisah:

```powershell
cd pelanggan
npm run dev
```

```powershell
cd admin
npm run dev
```

Aplikasi pelanggan menggunakan `http://localhost:5173` dan admin menggunakan `http://localhost:5174`. Salin `.env.example` menjadi `.env` jika URL aplikasi berbeda, lalu sesuaikan `VITE_ADMIN_URL` di `pelanggan` dan `VITE_CUSTOMER_URL` di `admin`.

Akun demo (password semua akun: `Clover123!`):

| Email | Role |
| --- | --- |
| `superadmin@clovervet.id` | `super_admin` |
| `dokter@clovervet.id` | `dokter` |
| `admin@clovervet.id` | `admin` |

Mock ini menyimpan sesi di `localStorage` dan meneruskan ID akun demo ke aplikasi admin saat redirect lintas-origin. Ini hanya untuk pengembangan: seluruh pemeriksaan terjadi di browser dan tidak aman untuk data/lingkungan produksi. Ganti implementasi `handleLogin` dengan API backend dan validasi otorisasi server sebelum rilis.

