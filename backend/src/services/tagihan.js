import { pool } from '../db/pool.js';
import { galat } from '../utils/galat.js';
import { normalisasiNoHp } from '../utils/normalisasi.js';
import { cekDokter } from './booking.js';
import { escapeLike } from './bookingAdmin.js';

const SUMBER = `
  FROM tagihan t
  JOIN pemilik p ON p.id = t.pemilik_id
  JOIN hewan h   ON h.id = t.hewan_id
  LEFT JOIN dokter d ON d.id = t.dokter_id`;

// ::text dan ::float8 supaya tanggal kembali sebagai teks dan rupiah sebagai angka
// (kolom BIGINT dari pg kembali sebagai teks kalau tidak diubah)
const KOLOM_TAGIHAN = `
  t.no_tagihan, t.booking_id, t.total::float8 AS total, t.status_tagihan,
  t.tanggal_tagihan::text AS tanggal_tagihan,
  h.nama_hewan, p.nama_owner, p.no_hp, d.id AS dokter_id, d.nama AS dokter_nama`;

const keBentukTagihan = (r) => ({
  no_tagihan: r.no_tagihan,
  booking_id: r.booking_id,
  nama_hewan: r.nama_hewan,
  nama_owner: r.nama_owner,
  no_hp: r.no_hp,
  total: r.total,
  status_tagihan: r.status_tagihan,
  tanggal_tagihan: r.tanggal_tagihan,
  dokter: r.dokter_id ? { id: r.dokter_id, nama: r.dokter_nama } : null,
});

// Semua nilai lewat parameter ($1, $2, ...), bukan digabung ke SQL
function bangunFilter(f) {
  const kondisi = [];
  const nilai = [];
  const param = (v) => { nilai.push(v); return `$${nilai.length}`; };

  if (f.status_tagihan) kondisi.push(`t.status_tagihan = ${param(f.status_tagihan)}`);
  if (f.q) {
    const pola = param(`%${escapeLike(f.q)}%`);
    const atau = [
      `t.no_tagihan ILIKE ${pola}`,
      `h.nama_hewan ILIKE ${pola}`,
      `p.nama_owner ILIKE ${pola}`,
      `p.no_hp ILIKE ${pola}`,
    ];
    const noHp = normalisasiNoHp(f.q);
    if (noHp) atau.push(`p.no_hp = ${param(noHp)}`);
    kondisi.push(`(${atau.join(' OR ')})`);
  }
  return { where: kondisi.length > 0 ? `WHERE ${kondisi.join(' AND ')}` : '', nilai };
}

// f = keluaran validasiQueryDaftarTagihan
export async function daftarTagihan(f) {
  const { where, nilai } = bangunFilter(f);
  const offset = (f.halaman - 1) * f.per_halaman;

  const [hitung, daftar] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total ${SUMBER} ${where}`, nilai),
    pool.query(
      `SELECT ${KOLOM_TAGIHAN} ${SUMBER} ${where}
        ORDER BY t.dibuat_pada DESC, t.no_tagihan DESC
        LIMIT $${nilai.length + 1} OFFSET $${nilai.length + 2}`,
      [...nilai, f.per_halaman, offset],
    ),
  ]);

  return {
    data: daftar.rows.map(keBentukTagihan),
    halaman: f.halaman,
    per_halaman: f.per_halaman,
    total: hitung.rows[0].total,
  };
}

export async function detailTagihan(noTagihan) {
  const { rows } = await pool.query(
    `SELECT ${KOLOM_TAGIHAN}, t.dibayar_pada, t.dibuat_pada, t.diperbarui_pada,
            u.nama_pengguna AS dibuat_oleh_nama
       ${SUMBER}
       LEFT JOIN pengguna u ON u.id = t.dibuat_oleh
      WHERE t.no_tagihan = $1`,
    [noTagihan],
  );
  if (rows.length === 0) throw galat.tidakDitemukan('Tagihan tidak ditemukan');

  const item = await pool.query(
    `SELECT ti.id::int AS id, ti.tipe, ti.nama_item, ti.jumlah,
            ti.harga_satuan::float8 AS harga_satuan, ti.subtotal::float8 AS subtotal,
            k.id AS karyawan_id, k.nama AS karyawan_nama
       FROM tagihan_item ti
       LEFT JOIN karyawan k ON k.id = ti.karyawan_id
      WHERE ti.no_tagihan = $1
      ORDER BY ti.id`,
    [noTagihan],
  );

  return {
    ...keBentukTagihan(rows[0]),
    dibayar_pada: rows[0].dibayar_pada,
    dibuat_oleh: rows[0].dibuat_oleh_nama,
    dibuat_pada: rows[0].dibuat_pada,
    diperbarui_pada: rows[0].diperbarui_pada,
    items: item.rows.map((i) => ({
      id: i.id,
      tipe: i.tipe,
      nama_item: i.nama_item,
      jumlah: i.jumlah,
      harga_satuan: i.harga_satuan,
      subtotal: i.subtotal,
      pelaksana: i.karyawan_id ? { id: i.karyawan_id, nama: i.karyawan_nama } : null,
    })),
  };
}

// Pasien dari booking_id (sekaligus ikut dokter booking), atau dari hewan_id
async function cariPasien(klien, data) {
  if (data.booking_id) {
    const { rows } = await klien.query(
      'SELECT pemilik_id, hewan_id, dokter_id FROM booking WHERE booking_id = $1',
      [data.booking_id],
    );
    if (rows.length === 0) {
      throw galat.dataTidakValid([{ field: 'booking_id', pesan: 'Booking tidak ditemukan' }]);
    }
    return { ...rows[0], booking_id: data.booking_id };
  }
  const { rows } = await klien.query('SELECT pemilik_id FROM hewan WHERE id = $1', [data.hewan_id]);
  if (rows.length === 0) {
    throw galat.dataTidakValid([{ field: 'hewan_id', pesan: 'Hewan tidak ditemukan' }]);
  }
  return { pemilik_id: rows[0].pemilik_id, hewan_id: data.hewan_id, dokter_id: null, booking_id: null };
}

// Nama dan harga SELALU diambil dari database, bukan dari kiriman FE
async function lengkapiItem(klien, item, indeks) {
  const kolomId = item.tipe === 'layanan' ? 'layanan_id' : 'barang_id';
  const { rows } = item.tipe === 'layanan'
    ? await klien.query('SELECT nama, harga FROM layanan WHERE id = $1 AND aktif', [item.layanan_id])
    : await klien.query(
      'SELECT nama, harga FROM barang WHERE id = $1 AND jenis = $2 AND aktif',
      [item.barang_id, item.tipe],
    );
  if (rows.length === 0) {
    throw galat.dataTidakValid([{ field: `items.${indeks}.${kolomId}`, pesan: 'Item tidak ditemukan atau tidak aktif' }]);
  }
  if (rows[0].harga === null) {
    throw galat.dataTidakValid([{ field: `items.${indeks}.${kolomId}`, pesan: `Harga "${rows[0].nama}" belum diisi` }]);
  }
  if (item.karyawan_id != null) {
    const pelaksana = await klien.query('SELECT 1 FROM karyawan WHERE id = $1 AND aktif', [item.karyawan_id]);
    if (pelaksana.rows.length === 0) {
      throw galat.dataTidakValid([{ field: `items.${indeks}.karyawan_id`, pesan: 'Karyawan tidak ditemukan atau tidak aktif' }]);
    }
  }
  return { ...item, nama_item: rows[0].nama, harga_satuan: Number(rows[0].harga) };
}

// data = keluaran validasiBuatTagihan; penggunaId = req.pengguna.id
export async function buatTagihan(data, penggunaId) {
  await cekDokter(data.dokter_id);

  const klien = await pool.connect();
  let noTagihan;
  try {
    await klien.query('BEGIN');
    const pasien = await cariPasien(klien, data);

    const baris = [];
    for (const [indeks, item] of data.items.entries()) {
      baris.push(await lengkapiItem(klien, item, indeks));
    }
    const total = baris.reduce((jumlah, b) => jumlah + b.harga_satuan * b.jumlah, 0);

    const dibuat = await klien.query(
      `INSERT INTO tagihan (booking_id, pemilik_id, hewan_id, dokter_id, total, dibuat_oleh)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING no_tagihan`,
      [pasien.booking_id, pasien.pemilik_id, pasien.hewan_id,
        data.dokter_id ?? pasien.dokter_id, total, penggunaId ?? null],
    );
    noTagihan = dibuat.rows[0].no_tagihan;

    for (const b of baris) {
      await klien.query(
        `INSERT INTO tagihan_item
           (no_tagihan, tipe, layanan_id, barang_id, karyawan_id, nama_item, jumlah, harga_satuan)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [noTagihan, b.tipe, b.layanan_id ?? null, b.barang_id ?? null, b.karyawan_id ?? null,
          b.nama_item, b.jumlah, b.harga_satuan],
      );
    }
    await klien.query('COMMIT');
  } catch (err) {
    await klien.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    klien.release();
  }
  return detailTagihan(noTagihan);
}

// Boleh dua arah (koreksi salah klik). Waktu bayar dicatat saat pertama kali dibayar.
export async function ubahStatusTagihan(noTagihan, statusBaru) {
  const { rowCount } = await pool.query(
    `UPDATE tagihan
        SET status_tagihan = $2,
            dibayar_pada = CASE WHEN $3::boolean THEN COALESCE(dibayar_pada, now()) ELSE NULL END,
            diperbarui_pada = now()
      WHERE no_tagihan = $1`,
    [noTagihan, statusBaru, statusBaru === 'sudah_dibayar'],
  );
  if (rowCount === 0) throw galat.tidakDitemukan('Tagihan tidak ditemukan');
  return detailTagihan(noTagihan);
}

// ---------- Dropdown form tagihan ----------
export async function daftarBarang({ aktif, jenis } = {}) {
  const kondisi = [];
  const nilai = [];
  if (aktif !== undefined) { nilai.push(aktif); kondisi.push(`aktif = $${nilai.length}`); }
  if (jenis !== undefined) { nilai.push(jenis); kondisi.push(`jenis = $${nilai.length}`); }
  const where = kondisi.length > 0 ? `WHERE ${kondisi.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT id, nama, jenis, harga::float8 AS harga, aktif FROM barang ${where} ORDER BY nama`,
    nilai,
  );
  return { data: rows };
}

// Sengaja tanpa gaji_pokok dan komisi: itu data laporan gaji, bukan dropdown
export async function daftarKaryawan({ aktif, jabatan } = {}) {
  const kondisi = [];
  const nilai = [];
  if (aktif !== undefined) { nilai.push(aktif); kondisi.push(`aktif = $${nilai.length}`); }
  if (jabatan !== undefined) { nilai.push(jabatan); kondisi.push(`jabatan = $${nilai.length}`); }
  const where = kondisi.length > 0 ? `WHERE ${kondisi.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT id, nama, jabatan, dokter_id, aktif FROM karyawan ${where} ORDER BY nama`,
    nilai,
  );
  return { data: rows };
}