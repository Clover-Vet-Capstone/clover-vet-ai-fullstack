import { pool } from '../db/pool.js';
import { aturanBooking } from '../config/aturan.js';
import { galat } from '../utils/galat.js';
import { cekJadwal } from './ketersediaan.js';

// ::text dipakai supaya tanggal dan jam kembali sebagai teks (bukan objek Date JavaScript)
async function cariBerdasarkanKunci(db, kunci) {
  const { rows } = await db.query(
    `SELECT b.booking_id, b.status_booking,
            b.tanggal_kedatangan::text AS tanggal,
            left(b.jam_kedatangan::text, 5) AS jam,
            p.no_hp, p.nama_owner, h.nama_hewan, l.kode AS keperluan
       FROM booking b
       JOIN pemilik p ON p.id = b.pemilik_id
       JOIN hewan h   ON h.id = b.hewan_id
       JOIN layanan l ON l.id = b.layanan_id
      WHERE b.idempotency_key = $1`,
    [kunci],
  );
  return rows[0] ?? null;
}

// "Isi sama" = pemilik, hewan, layanan, tanggal, dan jam sama
function isiSama(ada, data) {
  return ada.no_hp === data.no_hp
    && ada.nama_owner === data.nama_owner
    && ada.nama_hewan === data.nama_hewan
    && ada.keperluan === data.keperluan
    && ada.tanggal === data.tanggal_kedatangan
    && ada.jam === data.jam_kedatangan;
}

const hasil = (baris, dibuatBaru) => ({
  dibuatBaru,
  booking_id: baris.booking_id,
  status_booking: baris.status_booking,
});

// data = keluaran validasiBookingChatbot (nama field DS + idempotency_key + saluran)
export async function buatBooking(data, sekarang = new Date()) {
  // 1. Kunci idempotency sudah pernah dipakai?
  const lama = await cariBerdasarkanKunci(pool, data.idempotency_key);
  if (lama) {
    if (isiSama(lama, data)) return hasil(lama, false); // kirim ulang: kembalikan yang lama
    throw galat.kunciIdempotensiBentrok();
  }

  // 2. Layanan harus ada dan aktif
  const { rows: daftarLayanan } = await pool.query(
    'SELECT id, jalur, aktif FROM layanan WHERE kode = $1',
    [data.keperluan],
  );
  if (daftarLayanan.length === 0 || !daftarLayanan[0].aktif) {
    throw galat.dataTidakValid([{ field: 'keperluan', pesan: 'Layanan tidak dikenal atau tidak aktif' }]);
  }
  const layanan = daftarLayanan[0];

  // 3. Jadwal: jam operasional, kelipatan slot, minimal 2 jam, maksimal 14 hari
  const masalah = cekJadwal({
    tanggal: data.tanggal_kedatangan, jam: data.jam_kedatangan, sekarang,
  });
  if (masalah.length > 0) throw galat.dataTidakValid(masalah);

  // 4. Simpan dalam satu transaksi
  const klien = await pool.connect();
  try {
    await klien.query('BEGIN');

    // Kunci per slot: dua request untuk slot yang sama diproses bergantian, bukan bersamaan
    if (layanan.jalur) {
      await klien.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `slot:${data.tanggal_kedatangan}:${layanan.jalur}:${data.jam_kedatangan}`,
      ]);
    }

    // Pemilik: cari, atau buat kalau belum ada
    const { rows: [pemilik] } = await klien.query(
      `INSERT INTO pemilik (nama_owner, no_hp, alamat) VALUES ($1, $2, $3)
       ON CONFLICT (no_hp, nama_owner)
       DO UPDATE SET alamat = COALESCE(EXCLUDED.alamat, pemilik.alamat)
       RETURNING id`,
      [data.nama_owner, data.no_hp, data.alamat],
    );

    // Hewan: cari, atau buat kalau belum ada
    const { rows: [hewan] } = await klien.query(
      `INSERT INTO hewan (pemilik_id, nama_hewan, jenis_hewan, ras_hewan, jenis_kelamin, warna_bulu)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (pemilik_id, nama_hewan)
       DO UPDATE SET
         ras_hewan     = COALESCE(EXCLUDED.ras_hewan, hewan.ras_hewan),
         jenis_kelamin = COALESCE(EXCLUDED.jenis_kelamin, hewan.jenis_kelamin),
         warna_bulu    = COALESCE(EXCLUDED.warna_bulu, hewan.warna_bulu)
       RETURNING id, jenis_hewan`,
      [pemilik.id, data.nama_hewan, data.jenis_hewan, data.ras_hewan, data.jenis_kelamin, data.warna_bulu],
    );
    if (hewan.jenis_hewan !== data.jenis_hewan) {
      throw galat.dataTidakValid([{
        field: 'jenis_hewan',
        pesan: 'Hewan dengan nama ini sudah terdaftar dengan jenis yang berbeda',
      }]);
    }

    // Hewan yang sama sudah punya booking aktif di jam itu?
    const { rows: kembar } = await klien.query(
      `SELECT 1 FROM booking
        WHERE hewan_id = $1 AND tanggal_kedatangan = $2 AND jam_kedatangan = $3
          AND status_booking <> 'dibatalkan'`,
      [hewan.id, data.tanggal_kedatangan, data.jam_kedatangan],
    );
    if (kembar.length > 0) throw galat.duplikatBooking();

    // Kapasitas slot (per jalur). Layanan tanpa jalur tidak dicek.
    if (layanan.jalur) {
      const { rows: [hitung] } = await klien.query(
        `SELECT COUNT(*)::int AS jumlah
           FROM booking b JOIN layanan l ON l.id = b.layanan_id
          WHERE b.tanggal_kedatangan = $1 AND b.jam_kedatangan = $2
            AND b.status_booking <> 'dibatalkan' AND l.jalur = $3`,
        [data.tanggal_kedatangan, data.jam_kedatangan, layanan.jalur],
      );
      if (hitung.jumlah >= aturanBooking.kapasitasPerSlot) throw galat.slotPenuh();
    }

    const { rows: [booking] } = await klien.query(
      `INSERT INTO booking
         (idempotency_key, pemilik_id, hewan_id, layanan_id, tanggal_kedatangan,
          jam_kedatangan, umur, umur_bulan, notes, status_booking, saluran)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'menunggu', $10)
       RETURNING booking_id, status_booking`,
      [data.idempotency_key, pemilik.id, hewan.id, layanan.id, data.tanggal_kedatangan,
        data.jam_kedatangan, data.umur, data.umur_bulan, data.notes, data.saluran],
    );

    await klien.query('COMMIT');
    return hasil(booking, true);
  } catch (err) {
    await klien.query('ROLLBACK').catch(() => {});

    // Dua request dengan kunci yang sama masuk bersamaan: yang kalah mengembalikan yang menang
    if (err.code === '23505' && err.constraint === 'booking_idempotency_key_key') {
      const serupa = await cariBerdasarkanKunci(pool, data.idempotency_key);
      if (serupa) {
        if (isiSama(serupa, data)) return hasil(serupa, false);
        throw galat.kunciIdempotensiBentrok();
      }
    }
    if (err.code === '23505' && err.constraint === 'uq_booking_hewan_waktu') {
      throw galat.duplikatBooking();
    }
    throw err;
  } finally {
    klien.release();
  }
}