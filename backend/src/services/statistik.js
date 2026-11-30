import { pool } from '../db/pool.js';
import { daftarNilai } from '../config/aturan.js';
import { tanggalHariIni } from '../utils/waktu.js';
import { rentangBulan } from '../utils/bulan.js';

// Mengisi nol untuk nilai yang tidak muncul di hasil query, dengan urutan tetap dari daftar
function isiNol(daftar, baris, kunci) {
  const peta = new Map(baris.map((b) => [b[kunci], b.jumlah]));
  return daftar.map((nilai) => ({ [kunci]: nilai, jumlah: peta.get(nilai) ?? 0 }));
}

// Kartu ringkasan di halaman depan dashboard
export async function ringkasanDashboard(sekarang = new Date()) {
  const hariIni = tanggalHariIni(sekarang);
  const { awal, akhir } = rentangBulan(hariIni.slice(0, 7));

  const [booking, menunggu, tagihan, pendapatan, pasien, belumSteril] = await Promise.all([
    pool.query(
      `SELECT status_booking AS status, COUNT(*)::int AS jumlah
         FROM booking WHERE tanggal_kedatangan = $1 GROUP BY status_booking`,
      [hariIni],
    ),
    // Booking yang belum dikonfirmasi dan jadwalnya hari ini atau nanti
    pool.query(
      `SELECT COUNT(*)::int AS jumlah FROM booking
        WHERE status_booking = 'menunggu' AND tanggal_kedatangan >= $1`,
      [hariIni],
    ),
    // Sama dengan dashboard FE: tagihan bulan ini (menurut tanggal tagihan) yang masih berstatus
    // 'menunggu_pembayaran'. Belum ada pembayaran masuk, jadi total = sisa yang belum dibayar.
    pool.query(
      `SELECT COUNT(*)::int AS jumlah, COALESCE(SUM(total), 0)::float8 AS total
         FROM tagihan
        WHERE status_tagihan = 'menunggu_pembayaran'
          AND tanggal_tagihan >= $1::date AND tanggal_tagihan < $2::date`,
      [awal, akhir],
    ),
    // Sama dengan dashboard FE: jumlah total tagihan LUNAS yang tanggal tagihannya di bulan ini
    pool.query(
      `SELECT COALESCE(SUM(total), 0)::float8 AS total FROM tagihan
        WHERE status_tagihan = 'dibayar'
          AND tanggal_tagihan >= $1::date AND tanggal_tagihan < $2::date`,
      [awal, akhir],
    ),
    pool.query(
      `SELECT COUNT(*)::int AS jumlah FROM hewan`
    ),
    pool.query(
      `SELECT COUNT(*)::int AS jumlah FROM hewan WHERE NOT steril`
    )
  ]);

  const perStatus = isiNol(daftarNilai.statusBooking, booking.rows, 'status');
  return {
    tanggal: hariIni,
    booking_hari_ini: {
      total: perStatus.reduce((j, s) => j + s.jumlah, 0),
      ...Object.fromEntries(perStatus.map((s) => [s.status, s.jumlah])),
    },
    booking_menunggu_konfirmasi: menunggu.rows[0].jumlah,
    tagihan_menunggu_pembayaran: tagihan.rows[0],
    pendapatan_bulan_ini: pendapatan.rows[0].total,
    total_pasien: pasien.rows[0].jumlah,
    pasien_belum_steril: belumSteril.rows[0].jumlah,
  };
}

// Statistik booking menurut tanggal kedatangan. f = keluaran validasiQueryStatistik.
export async function statistikBooking({ tanggal_dari: dari, tanggal_sampai: sampai }) {
  const nilai = [dari, sampai];
  const dalamRentang = 'b.tanggal_kedatangan BETWEEN $1 AND $2';

  const [status, layanan, saluran, dokter, hari] = await Promise.all([
    pool.query(
      `SELECT b.status_booking AS status, COUNT(*)::int AS jumlah
         FROM booking b WHERE ${dalamRentang} GROUP BY b.status_booking`,
      nilai,
    ),
    pool.query(
      `SELECT l.kode, l.nama, COUNT(b.booking_id)::int AS jumlah
         FROM layanan l
         LEFT JOIN booking b ON b.layanan_id = l.id AND ${dalamRentang}
        WHERE l.aktif OR b.booking_id IS NOT NULL
        GROUP BY l.id ORDER BY jumlah DESC, l.id`,
      nilai,
    ),
    pool.query(
      `SELECT b.saluran, COUNT(*)::int AS jumlah
         FROM booking b WHERE ${dalamRentang} GROUP BY b.saluran`,
      nilai,
    ),
    pool.query(
      `SELECT d.id, COALESCE(d.nama, 'Belum ditentukan') AS nama, COUNT(*)::int AS jumlah
         FROM booking b LEFT JOIN dokter d ON d.id = b.dokter_id
        WHERE ${dalamRentang} GROUP BY d.id, d.nama ORDER BY jumlah DESC, d.id`,
      nilai,
    ),
    // generate_series memastikan hari tanpa booking tetap muncul dengan nilai 0
    pool.query(
      `SELECT g.tanggal::date::text AS tanggal, COUNT(b.booking_id)::int AS jumlah
         FROM generate_series($1::date, $2::date, interval '1 day') AS g(tanggal)
         LEFT JOIN booking b ON b.tanggal_kedatangan = g.tanggal::date
        GROUP BY g.tanggal ORDER BY g.tanggal`,
      nilai,
    ),
  ]);

  const perStatus = isiNol(daftarNilai.statusBooking, status.rows, 'status');
  return {
    tanggal_dari: dari,
    tanggal_sampai: sampai,
    total: perStatus.reduce((j, s) => j + s.jumlah, 0),
    per_status: perStatus,
    per_layanan: layanan.rows,
    per_saluran: isiNol(daftarNilai.saluran, saluran.rows, 'saluran'),
    per_dokter: dokter.rows,
    per_hari: hari.rows,
  };
}


// Pasien baru (hewan terdaftar) per hari dalam satu periode. f = keluaran validasiQueryStatistikPasien.
// Hari tanpa pendaftaran tetap muncul dengan nilai 0; tanggal dihitung menurut WIB.
export async function statistikPasien({ bulan, tanggal_dari: dari, tanggal_sampai: sampai }) {
  const { rows } = await pool.query(
    `SELECT g.tanggal::date::text AS tanggal, COUNT(h.id)::int AS jumlah
       FROM generate_series($1::date, $2::date, interval '1 day') AS g(tanggal)
       LEFT JOIN hewan h
              ON (h.dibuat_pada AT TIME ZONE 'Asia/Jakarta')::date = g.tanggal::date
      GROUP BY g.tanggal
      ORDER BY g.tanggal`,
    [dari, sampai],
  );
  return {
    bulan,
    tanggal_dari: dari,
    tanggal_sampai: sampai,
    total: rows.reduce((j, r) => j + r.jumlah, 0),
    per_hari: rows,
  };
}
