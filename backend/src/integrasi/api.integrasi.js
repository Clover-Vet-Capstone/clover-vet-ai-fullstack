// Tes integrasi: membuat database kosong dari schema.sql, lalu memanggil API sungguhan.
// Menangkap masalah yang tidak kelihatan di tes unit, misalnya kode memakai tabel atau
// kolom yang belum ada di schema.sql.
//
// Jalankan:  npm run tes:integrasi
// Syarat: PostgreSQL menyala, .env terisi, dan user database boleh membuat database (CREATEDB).
// Database sementara dibuat otomatis dan dihapus lagi di akhir; database aslimu tidak disentuh.
import 'dotenv/config';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const namaDb = `clover_vet_tes_${Date.now()}`;
const konfigDb = {
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD,
};
const KUNCI_LAYANAN = 'kunci-layanan-tes-integrasi';

let admin; let db; let server; let pool; let basis;
let tokenSuper = ''; let tokenAdmin = '';

async function api(metode, jalur, { body, token, header } = {}) {
  const res = await fetch(`${basis}${jalur}`, {
    method: metode,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...header,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const teks = await res.text();
  return { status: res.status, data: teks ? JSON.parse(teks) : null };
}
const dengan = (token) => ({ token });

before(async () => {
  admin = new pg.Client({ ...konfigDb, database: 'postgres' });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${namaDb}`);

  db = new pg.Client({ ...konfigDb, database: namaDb });
  await db.connect();
  // Persis seperti orang yang menyiapkan database baru dari schema.sql
  await db.query(fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));

  const hash = await bcrypt.hash('sandi-tes-123', 4);
  await db.query(
    `INSERT INTO pengguna (nama_pengguna, kata_sandi_hash, peran) VALUES ('super', $1, 'superadmin'), ('admin', $1, 'admin')`,
    [hash],
  );

  // pool.js membaca env saat diimpor, jadi arahkan ke database sementara SEBELUM mengimpor app
  process.env.DB_NAME = namaDb;
  process.env.JWT_RAHASIA = 'rahasia-tes-integrasi-yang-cukup-panjang';
  process.env.SERVICE_KEY = KUNCI_LAYANAN;
  ({ pool } = await import('../db/pool.js'));
  const { default: app } = await import('../app.js');
  await new Promise((selesai) => { server = app.listen(0, selesai); });
  basis = `http://localhost:${server.address().port}`;

  tokenSuper = (await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'super', kata_sandi: 'sandi-tes-123' } })).data.token;
  tokenAdmin = (await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'admin', kata_sandi: 'sandi-tes-123' } })).data.token;
});

after(async () => {
  await new Promise((selesai) => { if (server) server.close(selesai); else selesai(); });
  if (pool) await pool.end();
  if (db) await db.end();
  if (admin) {
    await admin.query(`DROP DATABASE IF EXISTS ${namaDb} WITH (FORCE)`);
    await admin.end();
  }
});

test('health dan login', async () => {
  assert.equal((await api('GET', '/health')).data.database, 'terhubung');
  const salah = await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'super', kata_sandi: 'salahsalah' } });
  assert.equal(salah.status, 401);
  assert.ok(tokenSuper && tokenAdmin);
});

test('semua endpoint daftar menjawab tanpa error server (database kosong)', async () => {
  const daftar = [
    '/api/booking', '/api/pasien', '/api/rekam-medis', '/api/tagihan', '/api/chat',
    '/api/layanan', '/api/dokter', '/api/barang', '/api/karyawan', '/api/referensi',
    '/api/ringkasan', '/api/statistik/booking',
  ];
  for (const jalur of daftar) {
    const hasil = await api('GET', jalur, dengan(tokenAdmin));
    assert.equal(hasil.status, 200, `${jalur} menjawab ${hasil.status}: ${JSON.stringify(hasil.data)}`);
  }
  for (const jalur of ['/api/gaji?bulan=2026-11', '/api/lembur?bulan=2026-11', '/api/rating-gmaps?bulan=2026-11']) {
    const hasil = await api('GET', jalur, dengan(tokenSuper));
    assert.equal(hasil.status, 200, `${jalur} menjawab ${hasil.status}: ${JSON.stringify(hasil.data)}`);
  }
});

test('hak akses: data gaji dan karyawan hanya superadmin', async () => {
  for (const [metode, jalur] of [['GET', '/api/gaji?bulan=2026-11'], ['POST', '/api/lembur'], ['PUT', '/api/rating-gmaps'], ['POST', '/api/karyawan']]) {
    assert.equal((await api(metode, jalur, dengan(tokenAdmin))).status, 403, `${metode} ${jalur}`);
  }
  assert.equal((await api('GET', '/api/pasien')).status, 401);
});

test('alur gaji: karyawan, lembur, rating, tagihan dibayar, laporan dan detail', async () => {
  const dokter = (await api('GET', '/api/dokter', dengan(tokenAdmin))).data.data[0];
  const layananPeriksa = (await api('GET', '/api/layanan', dengan(tokenAdmin))).data.data.find((l) => l.kode === 'pemeriksaan_pengobatan');
  assert.ok(dokter && layananPeriksa, 'seed dokter dan layanan ada');
  const cukur = (await api('GET', '/api/layanan', dengan(tokenAdmin))).data.data.find((l) => l.kode === 'cukur');
  assert.ok(cukur, 'layanan cukur ada (dipakai skema gaji)');

  await db.query(`UPDATE layanan SET harga = 150000 WHERE kode = 'pemeriksaan_pengobatan'`);
  const kar = await api('POST', '/api/karyawan', { ...dengan(tokenSuper), body: { nama: 'Dokter Tes', jabatan: 'dokter', dokter_id: dokter.id, gaji_pokok: 5000000 } });
  assert.equal(kar.status, 201);
  const front = await api('POST', '/api/karyawan', { ...dengan(tokenSuper), body: { nama: 'Front Tes', jabatan: 'frontliner', gaji_pokok: 3000000 } });
  assert.equal(front.status, 201);

  const lembur = await api('POST', '/api/lembur', { ...dengan(tokenSuper), body: { karyawan_id: front.data.id, tanggal: '2026-11-05', jam: 4.5 } });
  assert.equal(lembur.status, 201);
  assert.equal((await api('POST', '/api/lembur', { ...dengan(tokenSuper), body: { karyawan_id: front.data.id, tanggal: '2026-11-05', jam: 2 } })).status, 200);
  assert.equal((await api('PUT', '/api/rating-gmaps', { ...dengan(tokenSuper), body: { karyawan_id: front.data.id, bulan: '2026-11', jumlah: 6 } })).status, 200);

  const pasien = await api('POST', '/api/pasien', { ...dengan(tokenAdmin), body: { nama_owner: 'Budi Santoso', no_hp: '081234567890', nama_hewan: 'Mochi', jenis_hewan: 'Kucing' } });
  assert.equal(pasien.status, 201);
  const tagihan = await api('POST', '/api/tagihan', {
    ...dengan(tokenAdmin),
    body: { hewan_id: pasien.data.id, dokter_id: dokter.id, items: [{ tipe: 'layanan', layanan_id: layananPeriksa.id, karyawan_id: kar.data.id }] },
  });
  assert.equal(tagihan.status, 201, JSON.stringify(tagihan.data));
  assert.equal((await api('PATCH', `/api/tagihan/${tagihan.data.no_tagihan}/status`, { ...dengan(tokenAdmin), body: { status_tagihan: 'sudah_dibayar' } })).status, 200);

  // Laporan dihitung untuk bulan berjalan menurut jam pembayaran, jadi pakai bulan ini
  const bulanIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date()).slice(0, 7);
  const laporan = await api('GET', `/api/gaji?bulan=${bulanIni}`, dengan(tokenSuper));
  assert.equal(laporan.status, 200);
  const baris = laporan.data.data.find((k) => k.karyawan_id === kar.data.id);
  assert.equal(baris.total_kasus, 1);
  assert.equal(baris.total_omzet, 150000);
  assert.equal(baris.total, baris.gaji_pokok + baris.komisi_bonus);

  const detail = await api('GET', `/api/gaji/${kar.data.id}?bulan=${bulanIni}`, dengan(tokenSuper));
  assert.equal(detail.status, 200);
  assert.equal(detail.data.kasus.length, 1);
  assert.equal(detail.data.kasus[0].no_tagihan, tagihan.data.no_tagihan);
  assert.equal(typeof detail.data.lembur, 'number'); // nominal rupiah tidak tertimpa daftar lembur
  assert.ok(Array.isArray(detail.data.daftar_lembur));

  assert.equal((await api('DELETE', `/api/lembur/${lembur.data.id}`, dengan(tokenSuper))).status, 204);
});

test('alur pasien dan rekam medis', async () => {
  const p = await api('POST', '/api/pasien', { ...dengan(tokenAdmin), body: { nama_owner: 'Siti Aminah', no_hp: '+62 812-3456-7001', nama_hewan: 'Luna', jenis_hewan: 'kucing', ras_hewan: 'persia' } });
  assert.equal(p.status, 201);
  assert.equal(p.data.pemilik.no_hp, '081234567001');
  assert.equal((await api('POST', '/api/pasien', { ...dengan(tokenAdmin), body: { nama_owner: 'Siti Aminah', no_hp: '081234567001', nama_hewan: 'Luna', jenis_hewan: 'Kucing' } })).status, 409);

  const rm = await api('POST', '/api/rekam-medis', { ...dengan(tokenAdmin), body: { hewan_id: p.data.id, diagnosa: 'Flu kucing', perawatan: 'Vitamin' } });
  assert.equal(rm.status, 201);
  assert.match(rm.data.no_rm, /^RM-\d{4,}$/);
  assert.equal((await api('PATCH', `/api/rekam-medis/${rm.data.no_rm}`, { ...dengan(tokenAdmin), body: { diagnosa: 'Flu kucing ringan' } })).data.diagnosa, 'Flu kucing ringan');
  assert.equal((await api('PATCH', `/api/rekam-medis/${rm.data.no_rm}`, { ...dengan(tokenAdmin), body: { hewan_id: 1 } })).status, 422);

  // Pasien yang punya rekam medis tidak boleh dihapus; riwayat harus utuh
  assert.equal((await api('DELETE', `/api/pasien/${p.data.id}`, dengan(tokenSuper))).status, 409);
  assert.equal((await api('DELETE', `/api/pasien/${p.data.id}`, dengan(tokenAdmin))).status, 403);
});

test('alur booking dari chatbot, ringkasan, dan statistik', async () => {
  const { tanggalHariIni, tambahHari } = await import('../utils/waktu.js');
  const tanggal = tambahHari(tanggalHariIni(), 3);
  const kirim = (kunci) => api('POST', '/api/bookings', {
    header: { 'X-Service-Key': KUNCI_LAYANAN },
    body: { idempotency_key: kunci, channel: 'whatsapp', owner_name: 'Dewi Lestari', owner_phone: '081234567003', pet_name: 'Kiko', pet_species: 'Kelinci', service: 'vaksinasi', date: tanggal, time: '10:00' },
  });
  const booking = await kirim('wamid-1');
  assert.equal(booking.status, 201, JSON.stringify(booking.data));
  assert.equal((await kirim('wamid-1')).status, 200, 'kunci yang sama = hasil yang sama');

  const stat = await api('GET', `/api/statistik/booking?tanggal_dari=${tanggalHariIni()}&tanggal_sampai=${tanggal}`, dengan(tokenAdmin));
  assert.equal(stat.data.total, 1);
  assert.equal(stat.data.per_saluran.find((s) => s.saluran === 'chatbot_whatsapp').jumlah, 1);
  assert.equal(stat.data.per_hari.length, 4);

  const ringkasan = await api('GET', '/api/ringkasan', dengan(tokenAdmin));
  assert.equal(ringkasan.data.booking_menunggu_konfirmasi, 1);
});

test('jalur booking website: publik tanpa login, batas per nomor HP, kirim ulang aman', async () => {
  const { tanggalHariIni, tambahHari } = await import('../utils/waktu.js');
  const tanggal = tambahHari(tanggalHariIni(), 4);

  const ref = await api('GET', '/api/publik/referensi');
  assert.equal(ref.status, 200);
  assert.ok(ref.data.layanan.some((l) => l.kode === 'vaksinasi'));
  assert.ok(!JSON.stringify(ref.data).includes('harga'), 'data internal tidak bocor ke publik');

  const ket = await api('GET', `/api/publik/ketersediaan?keperluan=vaksinasi&tanggal=${tanggal}`);
  assert.equal(ket.status, 200);
  assert.ok(ket.data.slot.some((s) => s.tersedia));

  const form = (key, hewan, jam) => ({
    idempotency_key: key, nama_owner: 'Rani Wijaya', no_hp: '081300000001', nama_hewan: hewan,
    jenis_hewan: 'Kucing', keperluan: 'vaksinasi', tanggal_kedatangan: tanggal, jam_kedatangan: jam,
  });
  const baru = await api('POST', '/api/publik/booking', { body: form('web-int-0001', 'Pico', '10:00') });
  assert.equal(baru.status, 201, JSON.stringify(baru.data));
  assert.equal(baru.data.status_booking, 'menunggu');
  assert.ok(!JSON.stringify(baru.data).includes('081300000001'), 'nomor HP tidak dikembalikan');

  const ulang = await api('POST', '/api/publik/booking', { body: form('web-int-0001', 'Pico', '10:00') });
  assert.equal(ulang.status, 200);
  assert.equal(ulang.data.booking_id, baru.data.booking_id);
  assert.equal((await api('POST', '/api/publik/booking', { body: form('web-int-0001', 'Beda', '10:00') })).status, 422);

  // Muncul di dashboard dengan saluran form_website, walau pengirim mencoba menyetel saluran lain
  const dibuat = await api('POST', '/api/publik/booking', { body: { ...form('web-int-0002', 'Pico2', '11:00'), saluran: 'admin_whatsapp', status_booking: 'dikonfirmasi' } });
  assert.equal(dibuat.data.status_booking, 'menunggu');
  const detail = await api('GET', `/api/booking/${dibuat.data.booking_id}`, dengan(tokenAdmin));
  assert.equal(detail.data.saluran, 'form_website');

  // Batas 3 booking menunggu per nomor HP
  assert.equal((await api('POST', '/api/publik/booking', { body: form('web-int-0003', 'Pico3', '12:00') })).status, 201);
  const keempat = await api('POST', '/api/publik/booking', { body: form('web-int-0004', 'Pico4', '13:00') });
  assert.equal(keempat.status, 429);
  assert.equal(keempat.data.error.kode, 'BATAS_BOOKING_MENUNGGU');
});

test('alur gambar chatbot: path dan analisis dicatat, dashboard menerima url_media', async () => {
  const header = { 'X-Service-Key': KUNCI_LAYANAN };
  const room = '6281300000001@s.whatsapp.net';
  const ok = await api('POST', '/api/chatbot/pesan', {
    header,
    body: { room_id: room, pengirim: 'pelanggan', jenis: 'gambar', path_media: 'media/9f3a1c7e.jpg', analisis_gambar: 'Kucing dengan luka kecil di kaki depan' },
  });
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
  const jahat = await api('POST', '/api/chatbot/pesan', {
    header, body: { room_id: room, pengirim: 'pelanggan', jenis: 'gambar', path_media: '../../etc/passwd' },
  });
  assert.equal(jahat.status, 422);

  const riwayat = await api('GET', `/api/chat/${encodeURIComponent(room)}/pesan`, dengan(tokenAdmin));
  assert.equal(riwayat.status, 200);
  const pesan = riwayat.data.pesan.find((p) => p.jenis === 'gambar');
  assert.equal(pesan.url_media, '/media/9f3a1c7e.jpg');
  assert.equal(pesan.analisis_gambar, 'Kucing dengan luka kecil di kaki depan');
});

test('kelola akun pengguna: buat, ubah, reset kata sandi, ganti sendiri, pengaman', async () => {
  // Hanya superadmin
  assert.equal((await api('GET', '/api/pengguna', dengan(tokenAdmin))).status, 403);
  assert.equal((await api('POST', '/api/pengguna', dengan(tokenAdmin))).status, 403);
  assert.equal((await api('GET', '/api/pengguna')).status, 401);

  // Validasi
  const salah = await api('POST', '/api/pengguna', {
    ...dengan(tokenSuper),
    body: { nama_pengguna: 'rina.tes', kata_sandi: 'pendek', peran: 'admin' },
  });
  assert.equal(salah.status, 422);

  // Karyawan dulu, lalu akun yang terhubung ke karyawan itu
  const karyawan = (await api('POST', '/api/karyawan', {
    ...dengan(tokenSuper), body: { nama: 'Rina Tes', jabatan: 'frontliner' },
  })).data;
  assert.ok(karyawan.id);

  const buat = await api('POST', '/api/pengguna', {
    ...dengan(tokenSuper),
    body: { nama_pengguna: 'rina.tes', kata_sandi: 'sandi-rina-123', peran: 'admin', karyawan_id: karyawan.id },
  });
  assert.equal(buat.status, 201);
  assert.equal(buat.data.karyawan.nama, 'Rina Tes');
  assert.equal(buat.data.aktif, true);
  assert.ok(!JSON.stringify(buat.data).includes('hash'), 'hash kata sandi tidak boleh bocor');
  const idRina = buat.data.id;

  // Duplikat nama dan satu karyawan satu akun
  assert.equal((await api('POST', '/api/pengguna', {
    ...dengan(tokenSuper), body: { nama_pengguna: 'rina.tes', kata_sandi: 'sandi-lain-123', peran: 'admin' },
  })).status, 409);
  assert.equal((await api('POST', '/api/pengguna', {
    ...dengan(tokenSuper),
    body: { nama_pengguna: 'rina.dua', kata_sandi: 'sandi-lain-123', peran: 'admin', karyawan_id: karyawan.id },
  })).status, 409);
  assert.equal((await api('POST', '/api/pengguna', {
    ...dengan(tokenSuper),
    body: { nama_pengguna: 'tanpa.karyawan', kata_sandi: 'sandi-lain-123', peran: 'admin', karyawan_id: 30000 },
  })).status, 422);

  // Akun baru bisa login, tapi tidak boleh membuka kelola akun
  const login = await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'rina.tes', kata_sandi: 'sandi-rina-123' } });
  assert.equal(login.status, 200);
  const tokenRina = login.data.token;
  assert.equal((await api('GET', '/api/pengguna', dengan(tokenRina))).status, 403);

  // Daftar, filter, detail
  const daftar = await api('GET', '/api/pengguna?peran=admin', dengan(tokenSuper));
  assert.equal(daftar.status, 200);
  assert.ok(daftar.data.data.some((p) => p.nama_pengguna === 'rina.tes'));
  assert.equal((await api('GET', '/api/pengguna?aktif=mungkin', dengan(tokenSuper))).status, 422);
  assert.equal((await api('GET', `/api/pengguna/${idRina}`, dengan(tokenSuper))).data.nama_pengguna, 'rina.tes');
  assert.equal((await api('GET', '/api/pengguna/999999', dengan(tokenSuper))).status, 404);

  // Ubah peran
  const ubah = await api('PATCH', `/api/pengguna/${idRina}`, { ...dengan(tokenSuper), body: { peran: 'paramedis' } });
  assert.equal(ubah.status, 200);
  assert.equal(ubah.data.peran, 'paramedis');
  assert.equal((await api('PATCH', `/api/pengguna/${idRina}`, { ...dengan(tokenSuper), body: {} })).status, 422);

  // Pengaman: tidak boleh menonaktifkan atau menurunkan akun sendiri
  const idSuper = Number((await api('GET', '/api/auth/saya', dengan(tokenSuper))).data.id);
  assert.equal((await api('PATCH', `/api/pengguna/${idSuper}`, { ...dengan(tokenSuper), body: { aktif: false } })).status, 422);
  assert.equal((await api('PATCH', `/api/pengguna/${idSuper}`, { ...dengan(tokenSuper), body: { peran: 'admin' } })).status, 422);

  // Pengaman: harus selalu ada minimal satu superadmin aktif
  const super2 = await api('POST', '/api/pengguna', {
    ...dengan(tokenSuper), body: { nama_pengguna: 'super.dua', kata_sandi: 'sandi-super-123', peran: 'superadmin' },
  });
  assert.equal(super2.status, 201);
  await db.query("UPDATE pengguna SET aktif = FALSE WHERE nama_pengguna = 'super'");
  const terakhir = await api('PATCH', `/api/pengguna/${super2.data.id}`, { ...dengan(tokenSuper), body: { aktif: false } });
  assert.equal(terakhir.status, 422);
  await db.query("UPDATE pengguna SET aktif = TRUE WHERE nama_pengguna = 'super'");
  assert.equal((await api('PATCH', `/api/pengguna/${super2.data.id}`, { ...dengan(tokenSuper), body: { aktif: false } })).status, 200);

  // Superadmin mengatur ulang kata sandi orang lain
  assert.equal((await api('PUT', `/api/pengguna/${idRina}/kata-sandi`, { ...dengan(tokenSuper), body: { kata_sandi: 'pendek' } })).status, 422);
  assert.equal((await api('PUT', `/api/pengguna/${idRina}/kata-sandi`, { ...dengan(tokenSuper), body: { kata_sandi: 'sandi-baru-456' } })).status, 200);
  assert.equal((await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'rina.tes', kata_sandi: 'sandi-rina-123' } })).status, 401);
  assert.equal((await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'rina.tes', kata_sandi: 'sandi-baru-456' } })).status, 200);

  // Pengguna mengganti kata sandinya sendiri
  const ganti = (lama, baru) => api('POST', '/api/auth/ganti-kata-sandi', {
    ...dengan(tokenRina), body: { kata_sandi_lama: lama, kata_sandi_baru: baru },
  });
  assert.equal((await ganti('salah-sekali', 'sandi-final-789')).status, 422);
  assert.equal((await ganti('sandi-baru-456', 'sandi-baru-456')).status, 422);
  assert.equal((await ganti('sandi-baru-456', 'sandi-final-789')).status, 200);
  assert.equal((await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'rina.tes', kata_sandi: 'sandi-final-789' } })).status, 200);
  assert.equal((await api('POST', '/api/auth/ganti-kata-sandi', { body: {} })).status, 401);

  // Karyawan keluar: akun ikut nonaktif dan tidak bisa diaktifkan lagi selama karyawannya nonaktif
  assert.equal((await api('PATCH', `/api/karyawan/${karyawan.id}`, { ...dengan(tokenSuper), body: { aktif: false } })).status, 200);
  assert.equal((await api('GET', `/api/pengguna/${idRina}`, dengan(tokenSuper))).data.aktif, false);
  assert.equal((await api('PATCH', `/api/pengguna/${idRina}`, { ...dengan(tokenSuper), body: { aktif: true } })).status, 422);
  assert.equal((await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'rina.tes', kata_sandi: 'sandi-final-789' } })).status, 401);
});

test('login dibatasi setelah terlalu banyak percobaan salah', async () => {
  let terakhir = 0;
  for (let i = 0; i < 12; i += 1) {
    terakhir = (await api('POST', '/api/auth/masuk', { body: { nama_pengguna: 'admin', kata_sandi: 'salah-terus' } })).status;
  }
  assert.equal(terakhir, 429);
});

test('intent AE-1: tersimpan, minta_admin mematikan chatbot sekali, AE-1 mati tidak menggagalkan pesan', async () => {
  const { createServer } = await import('node:http');
  const palsu = createServer((req, res) => {
    let isi = '';
    req.on('data', (b) => { isi += b; });
    req.on('end', () => {
      const { text } = JSON.parse(isi);
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        intent: text.includes('admin') ? 'minta_admin' : 'sapaan',
        top_score: 1, score_margin: 1, accepted: true,
      }));
    });
  });
  await new Promise((selesai) => { palsu.listen(0, '127.0.0.1', selesai); });

  const urlAsli = process.env.INTENT_API_URL;
  const kirim = (room, isi) => api('POST', '/api/chatbot/pesan', {
    header: { 'X-Service-Key': KUNCI_LAYANAN },
    body: { room_id: room, pengirim: 'pelanggan', jenis: 'teks', isi },
  });

  try {
    process.env.INTENT_API_URL = `http://127.0.0.1:${palsu.address().port}`;
    const room = 'tes-intent@s.whatsapp.net';

    const sapaan = await kirim(room, 'halo kak');
    assert.equal(sapaan.status, 201);
    assert.equal(sapaan.data.intent.nama, 'sapaan');
    assert.equal(sapaan.data.chatbot_aktif, true);
    assert.equal(sapaan.data.alihkan_ke_admin, false);

    const minta = await kirim(room, 'mau bicara sama admin');
    assert.equal(minta.data.chatbot_aktif, false);
    assert.equal(minta.data.alihkan_ke_admin, true);

    const ulang = await kirim(room, 'mau bicara sama admin');
    assert.equal(ulang.data.chatbot_aktif, false);
    assert.equal(ulang.data.alihkan_ke_admin, false, 'penyerahan hanya sekali');

    const { rows } = await db.query('SELECT intent FROM pesan WHERE room_id = $1 ORDER BY id', [room]);
    assert.deepEqual(rows.map((r) => r.intent), ['sapaan', 'minta_admin', 'minta_admin']);

    process.env.INTENT_API_URL = 'http://127.0.0.1:1';
    const mati = await kirim('tes-intent-mati@s.whatsapp.net', 'halo kak');
    assert.equal(mati.status, 201);
    assert.equal(mati.data.intent, null);
    assert.equal(mati.data.chatbot_aktif, true);
  } finally {
    if (urlAsli === undefined) delete process.env.INTENT_API_URL;
    else process.env.INTENT_API_URL = urlAsli;
    palsu.closeAllConnections();
    await new Promise((selesai) => { palsu.close(selesai); });
  }
});

test('sesi percakapan: progres tersimpan lintas pesan, divalidasi, jadi booking, dibatalkan, kedaluwarsa', async () => {
  const { tanggalHariIni, tambahHari } = await import('../utils/waktu.js');
  const tanggal = tambahHari(tanggalHariIni(), 5);
  const room = '6281299990002@s.whatsapp.net';
  const header = { 'X-Service-Key': KUNCI_LAYANAN };
  const alamat = `/api/chatbot/sesi/${room}`;
  const baca = () => api('GET', alamat, { header });
  const simpan = (body) => api('PATCH', alamat, { header, body });
  const selesai = () => api('POST', `${alamat}/selesai`, { header });
  const batal = () => api('POST', `${alamat}/batal`, { header });

  // Belum ada sesi: kondisi normal, bukan error
  const awal = await baca();
  assert.equal(awal.status, 200);
  assert.equal(awal.data.sesi, null);

  // Pelanggan memberi nama; no HP diambil dari nomor room
  const satu = await simpan({ data: { nama_owner: 'Andi' }, field_ditanya: 'nama_hewan' });
  assert.equal(satu.status, 200, JSON.stringify(satu.data));
  assert.equal(satu.data.sesi.data.nama_owner, 'Andi');
  assert.equal(satu.data.sesi.data.no_hp, '081299990002');
  assert.equal(satu.data.sesi.field_berikutnya, 'nama_hewan');

  // Pelanggan bertanya hal lain di tengah booking: progres tidak hilang
  const pesan = await api('POST', '/api/chatbot/pesan', {
    header, body: { room_id: room, pengirim: 'pelanggan', jenis: 'teks', isi: 'berapa harga vaksin' },
  });
  assert.equal(pesan.status, 201, JSON.stringify(pesan.data));
  assert.equal((await baca()).data.sesi.data.nama_owner, 'Andi');

  // Dilanjutkan: data lama tetap, data baru ditambah, pertanyaan yang sudah dijawab dikosongkan
  const dua = await simpan({ data: { nama_hewan: 'Milo' } });
  assert.equal(dua.data.sesi.data.nama_owner, 'Andi');
  assert.equal(dua.data.sesi.data.nama_hewan, 'Milo');
  assert.equal(dua.data.sesi.field_ditanya, null);
  assert.equal(dua.data.sesi.field_berikutnya, 'jenis_hewan');

  // Isi yang salah ditolak dan tidak mengubah sesi
  assert.equal((await simpan({ data: { jenis_hewan: 'ular' } })).status, 422);
  assert.equal((await simpan({ data: { foo: 1 } })).status, 422);
  assert.equal((await baca()).data.sesi.data.jenis_hewan, undefined);

  // Belum lengkap: tidak bisa diselesaikan, dan sesi tetap aktif
  assert.equal((await selesai()).status, 422);
  assert.notEqual((await baca()).data.sesi, null);

  // Dilengkapi lalu diselesaikan menjadi booking
  const lengkap = await simpan({
    data: { jenis_hewan: 'Kucing', keperluan: 'vaksinasi', tanggal_kedatangan: tanggal, jam_kedatangan: '14:00' },
  });
  assert.equal(lengkap.data.sesi.siap_diselesaikan, true);

  const jadi = await selesai();
  assert.equal(jadi.status, 201, JSON.stringify(jadi.data));
  assert.match(jadi.data.booking_id, /^CVB-/);
  assert.equal(jadi.data.status, 'menunggu');

  const tersimpan = await db.query(
    'SELECT status, booking_id FROM sesi_percakapan WHERE room_id = $1 ORDER BY id DESC LIMIT 1', [room],
  );
  assert.equal(tersimpan.rows[0].status, 'selesai');
  assert.equal(tersimpan.rows[0].booking_id, jadi.data.booking_id);
  const booking = await db.query('SELECT saluran FROM booking WHERE booking_id = $1', [jadi.data.booking_id]);
  assert.equal(booking.rows[0].saluran, 'chatbot_whatsapp');

  // Diulang setelah sukses (mis. AE-2 timeout lalu mencoba lagi): booking yang sama, bukan ganda
  const ulang = await selesai();
  assert.equal(ulang.status, 200);
  assert.equal(ulang.data.booking_id, jadi.data.booking_id);
  assert.equal(ulang.data.sudah_selesai, true);
  assert.equal((await baca()).data.sesi, null);

  // Sesi baru mulai dari kosong, lalu dibatalkan (aman diulang)
  const baru = await simpan({ data: { nama_owner: 'Budi' } });
  assert.equal(baru.data.sesi.data.nama_hewan, undefined, 'sesi lama tidak terbawa');
  assert.equal((await batal()).data.dibatalkan, true);
  assert.equal((await batal()).data.dibatalkan, false);
  assert.equal((await baca()).data.sesi, null);
  // Sesi terakhir sudah dibatalkan, jadi "selesai" tidak boleh mengembalikan booking lama
  assert.equal((await selesai()).status, 404);
  
  // Sesi yang lewat masa aktif ditutup sebagai kedaluwarsa saat dibaca
  await simpan({ data: { nama_owner: 'Citra' } });
  await db.query(
    `UPDATE sesi_percakapan SET kedaluwarsa_pada = now() - interval '1 minute' WHERE room_id = $1 AND status = 'aktif'`,
    [room],
  );
  assert.equal((await baca()).data.sesi, null);
  const lama = await db.query('SELECT status FROM sesi_percakapan WHERE room_id = $1 ORDER BY id DESC LIMIT 1', [room]);
  assert.equal(lama.rows[0].status, 'kedaluwarsa');

  // Chatbot diserahkan ke admin lalu dinyalakan lagi: booking setengah jadi dibatalkan
  const ubahBot = (aktif) => api('PATCH', `/api/chat/${room}/chatbot`, { token: tokenAdmin, body: { aktif } });
  await simpan({ data: { nama_owner: 'Dewi' } });
  assert.equal((await ubahBot(false)).status, 200);
  assert.notEqual((await baca()).data.sesi, null, 'dimatikan saja tidak menutup sesi');
  assert.equal((await ubahBot(true)).data.chatbot_aktif, true);
  assert.equal((await baca()).data.sesi, null);

  // Dinyalakan lagi saat sudah menyala: sesi tidak disentuh
  await simpan({ data: { nama_owner: 'Eka' } });
  assert.equal((await ubahBot(true)).status, 200);
  assert.notEqual((await baca()).data.sesi, null);

  // Pembersih berkala menutup sesi kedaluwarsa tanpa menunggu room-nya dibaca
  await db.query(
    `UPDATE sesi_percakapan SET kedaluwarsa_pada = now() - interval '1 minute' WHERE room_id = $1 AND status = 'aktif'`,
    [room],
  );
  const { tutupSemuaKedaluwarsa } = await import('../services/sesi.js');
  assert.ok((await tutupSemuaKedaluwarsa()) >= 1);
  const disapu = await db.query('SELECT status FROM sesi_percakapan WHERE room_id = $1 ORDER BY id DESC LIMIT 1', [room]);
  assert.equal(disapu.rows[0].status, 'kedaluwarsa');

  // Tanpa kunci layanan: ditolak
  assert.equal((await api('GET', alamat)).status, 401);
});