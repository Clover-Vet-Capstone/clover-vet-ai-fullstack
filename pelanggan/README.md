# Clover Vet - Frontend

Frontend website Clover Vet Pamulang.

## Tech Stack
- React + Vite
- React Router (navigasi antar halaman)
- CSS (variabel warna & font di `src/styles/variables.css`)

## Cara Menjalankan
1. Install dependency
   ```bash
   npm install
   ```
2. Salin file environment, lalu isi nilainya
   ```bash
   cp .env.example .env
   ```
   Isi `VITE_WA_NUMBER` dengan nomor WhatsApp klinik, format `62xxx` (tanpa `+` dan tanpa `0` di depan).
   File `.env` jangan di-commit.
3. Jalankan
   ```bash
   npm run dev
   ```
4. Buka http://localhost:5173

## Halaman
- **Beranda** - `/` - `src/pages/Beranda.jsx`
- **Layanan** - `/layanan` - `src/pages/Layanan.jsx`
- **Fasilitas** - `/fasilitas` - `src/pages/Fasilitas.jsx`
- **Dokter & Ulasan** - `/dokter` - `src/pages/Dokter.jsx`

## Komponen
- **Navbar & Footer** (muncul di semua halaman) - `src/components/Navbar.jsx`, `Footer.jsx`
- **Hero section** (Beranda) - `src/components/beranda/Hero.jsx`
- **Section Beranda** (layanan, fasilitas, ulasan) - `src/components/beranda/`
- **Slider** - `src/hooks/useSlider.js`, `src/utils/slider.js`, `src/components/SliderDots.jsx`
- **Tombol janji temu / chatbot** - link ke WhatsApp bot, diatur di `src/constants/kontak.js` (`WA_LINK`)

## Design Token 
**Font**
- Judul: Lora Bold (700)
- Paragraf: Inter Regular (400), tombol: Inter Semi Bold (600)

**Ukuran Teks**
- Judul hero 36px, judul section 30px, logo 24px, paragraf 16px, tombol 15px

**Warna**
- Primary (judul, logo): `#385C49`
- Tombol: `#426F57`, teks tombol: `#E4E4E4`

