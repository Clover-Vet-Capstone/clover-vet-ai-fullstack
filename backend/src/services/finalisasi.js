import { pool } from '../db/pool.js';
import { galat } from '../utils/galat.js';
import { rentangBulan } from '../utils/bulan.js';
import { hitungGajiBulanan } from './gaji.js';

function ambilRentang(bulan) {
  const rentang = rentangBulan(bulan);
  if (!rentang) {
    throw galat.dataTidakValid([{ field: 'bulan', pesan: 'Format bulan harus YYYY-MM' }]);
  }
  return rentang;
}

// Mengembalikan data finalisasi satu bulan, atau null kalau belum difinalisasi
export async function ambilFinalisasi(bulan) {
  const { awal } = ambilRentang(bulan);
  const { rows } = await pool.query(
    `SELECT f.difinalkan_pada, f.pendapatan::float8 AS pendapatan, f.data,
            p.nama_pengguna AS difinalkan_oleh
       FROM finalisasi_gaji f
       LEFT JOIN pengguna p ON p.id = f.difinalkan_oleh
      WHERE f.periode = $1`,
    [awal],
  );
  return rows[0] ?? null;
}

// Hanya superadmin. Menyimpan gaji semua karyawan dan total pendapatan bulan itu sebagai snapshot.
export async function finalisasiGaji(bulan, penggunaId) {
  const { awal, akhir } = ambilRentang(bulan);
  if (await ambilFinalisasi(bulan)) {
    throw galat.duplikatData(`Bulan ${bulan} sudah difinalisasi`);
  }

  const gaji = await hitungGajiBulanan(bulan);
  const { rows: [uang] } = await pool.query(
    `SELECT COALESCE(SUM(total), 0)::float8 AS total FROM tagihan
      WHERE status_tagihan = 'sudah_dibayar'
        AND dibayar_pada >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
        AND dibayar_pada <  ($2::date::timestamp AT TIME ZONE 'Asia/Jakarta')`,
    [awal, akhir],
  );

  const { rowCount } = await pool.query(
    `INSERT INTO finalisasi_gaji (periode, difinalkan_oleh, pendapatan, data)
     VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (periode) DO NOTHING`,
    [awal, penggunaId, uang.total, JSON.stringify(gaji)],
  );
  if (rowCount === 0) throw galat.duplikatData(`Bulan ${bulan} sudah difinalisasi`);

  return statusFinalisasi(bulan);
}

export async function statusFinalisasi(bulan) {
  const f = await ambilFinalisasi(bulan);
  return {
    bulan,
    final: Boolean(f),
    difinalkan_pada: f?.difinalkan_pada ?? null,
    difinalkan_oleh: f?.difinalkan_oleh ?? null,
    pendapatan: f?.pendapatan ?? null,
  };
}

// Slip milik karyawan yang sedang login. Kalau bulan sudah final, dibaca dari snapshot.
export async function slipSaya(karyawanId, bulan) {
  if (!karyawanId) {
    throw galat.tidakDitemukan('Akun ini belum dikaitkan dengan data karyawan');
  }
  const final = await ambilFinalisasi(bulan);
  const daftar = final ? final.data : await hitungGajiBulanan(bulan);
  const slip = daftar.find((k) => k.karyawan_id === karyawanId);
  if (!slip) throw galat.tidakDitemukan('Slip gaji tidak ditemukan untuk bulan ini');
  return {
    bulan,
    final: Boolean(final),
    difinalkan_pada: final?.difinalkan_pada ?? null,
    ...slip,
  };
}