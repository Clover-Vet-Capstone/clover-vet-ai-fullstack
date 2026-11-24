import { pool } from '../db/pool.js';
import { galat } from '../utils/galat.js';
import { cekDokter } from './booking.js';
import { cekJabatanDokter } from '../validasi/inputKaryawan.js';

// Memuat gaji pokok, jadi hanya dipakai route superadmin
const KOLOM = `id::int AS id, nama, jabatan, dokter_id, gaji_pokok::float8 AS gaji_pokok, aktif`;

export async function detailKaryawan(id) {
  const { rows } = await pool.query(`SELECT ${KOLOM} FROM karyawan WHERE id = $1`, [id]);
  if (rows.length === 0) throw galat.tidakDitemukan('Karyawan tidak ditemukan');
  return rows[0];
}

const ubahGalatDuplikat = (err) =>
  (err.code === '23505'
    ? galat.duplikatData('Dokter ini sudah terhubung ke karyawan lain')
    : err);

export async function buatKaryawan(d) {
  await cekDokter(d.dokter_id);
  try {
    const { rows } = await pool.query(
      `INSERT INTO karyawan (nama, jabatan, dokter_id, gaji_pokok) VALUES ($1, $2, $3, $4) RETURNING ${KOLOM}`,
      [d.nama, d.jabatan, d.dokter_id, d.gaji_pokok],
    );
    return rows[0];
  } catch (err) {
    throw ubahGalatDuplikat(err);
  }
}

const KOLOM_UBAH = ['nama', 'jabatan', 'dokter_id', 'gaji_pokok', 'aktif'];

// d = keluaran validasiUbahKaryawan. Karyawan tidak dihapus, cukup dinonaktifkan (aktif: false),
// supaya riwayat tagihan dan gaji tetap utuh.
export async function ubahKaryawan(id, d) {
  const lama = await detailKaryawan(id);

  const jabatanAkhir = d.jabatan ?? lama.jabatan;
  let dokterAkhir = Object.hasOwn(d, 'dokter_id') ? d.dokter_id : lama.dokter_id;
  // Pindah dari dokter ke jabatan lain tanpa mengirim dokter_id: tautan dokter dilepas otomatis
  if (jabatanAkhir !== 'dokter' && !Object.hasOwn(d, 'dokter_id')) dokterAkhir = null;

  const masalah = cekJabatanDokter(jabatanAkhir, dokterAkhir);
  if (masalah) throw galat.dataTidakValid([masalah]);
  if (dokterAkhir !== lama.dokter_id) await cekDokter(dokterAkhir);

  const data = { ...d, dokter_id: dokterAkhir };
  const kolom = KOLOM_UBAH.filter((k) => Object.hasOwn(data, k));
  const set = kolom.map((k, i) => `${k} = $${i + 2}`).join(', ');
  try {
    await pool.query(`UPDATE karyawan SET ${set} WHERE id = $1`, [id, ...kolom.map((k) => data[k])]);
  } catch (err) {
    throw ubahGalatDuplikat(err);
  }
  return detailKaryawan(id);
}
