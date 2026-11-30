import { pool } from '../db/pool.js';
import { perpindahanStatus } from '../config/aturan.js';
import { galat } from '../utils/galat.js';
import { tanggalHariIni } from '../utils/waktu.js';
import { cekDokter } from './booking.js';
import { detailBooking } from './bookingAdmin.js';

// Mengembalikan error kalau perpindahan tidak boleh, atau null kalau boleh
export function periksaPerpindahan(dari, ke, tanggalKedatangan, sekarang = new Date()) {
  if (!perpindahanStatus[dari]?.includes(ke)) {
    return galat.perpindahanStatusTidakValid(dari, ke);
  }
  if (ke === 'selesai' && tanggalKedatangan > tanggalHariIni(sekarang)) {
    return galat.dataTidakValid([{
      field: 'status_booking',
      pesan: 'Status selesai tidak boleh untuk tanggal yang belum tiba',
    }]);
  }
  return null;
}

export async function ubahStatusBooking(bookingId, statusBaru, sekarang = new Date()) {
  const klien = await pool.connect();
  try {
    await klien.query('BEGIN');
    // FOR UPDATE: baris dikunci supaya dua admin tidak mengubah status yang sama bersamaan
    const { rows } = await klien.query(
      `SELECT status_booking, tanggal_kedatangan::text AS tanggal
         FROM booking WHERE booking_id = $1 FOR UPDATE`,
      [bookingId],
    );
    if (rows.length === 0) throw galat.tidakDitemukan('Booking tidak ditemukan');

    const masalah = periksaPerpindahan(rows[0].status_booking, statusBaru, rows[0].tanggal, sekarang);
    if (masalah) throw masalah;

    await klien.query(
      'UPDATE booking SET status_booking = $2, diperbarui_pada = now() WHERE booking_id = $1',
      [bookingId, statusBaru],
    );
    await klien.query('COMMIT');
  } catch (err) {
    await klien.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    klien.release();
  }
  return detailBooking(bookingId);
}

// perubahan: { dokter_id?, notes? }. Field yang tidak dikirim tidak diubah.
export async function ubahBooking(bookingId, perubahan) {
  await cekDokter(perubahan.dokter_id);

  const nilai = [bookingId];
  const set = [];
  if (perubahan.dokter_id !== undefined) {
    nilai.push(perubahan.dokter_id);
    set.push(`dokter_id = $${nilai.length}`);
  }
  if (perubahan.notes !== undefined) {
    nilai.push(perubahan.notes);
    set.push(`notes = $${nilai.length}`);
  }

  const { rowCount } = await pool.query(
    `UPDATE booking SET ${set.join(', ')}, diperbarui_pada = now() WHERE booking_id = $1`,
    nilai,
  );
  if (rowCount === 0) throw galat.tidakDitemukan('Booking tidak ditemukan');
  return detailBooking(bookingId);
}