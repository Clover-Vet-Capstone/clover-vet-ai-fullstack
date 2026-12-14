import { pool } from '../db/pool.js';

// Katalog layanan DS untuk form tagihan (dropdown). Sumbernya tabel harga_layanan, yang sama dengan
// yang dibaca chatbot lewat GET /api/chatbot/layanan, jadi harga di tagihan dan chatbot selalu sinkron.
// bisa_ditagih = false untuk layanan yang harganya belum dikonfirmasi DS (admin harus isi harga manual).
export async function daftarKatalogLayanan({ kategori, spesies, q, aktif = true }) {
  const kondisi = ['hl.aktif = $1'];
  const nilai = [aktif];
  const param = (v) => { nilai.push(v); return `$${nilai.length}`; };

  if (kategori) kondisi.push(`hl.kategori = ${param(kategori)}`);
  if (spesies) {
    // selain kucing/anjing dianggap "lainnya" (sama seperti endpoint chatbot)
    const s = ['kucing', 'anjing'].includes(spesies) ? spesies : 'lainnya';
    kondisi.push(`${param(s)}::text = ANY(hl.spesies)`);
  }
  if (q) kondisi.push(`hl.nama ILIKE ${param(`%${q.replace(/[\\%_]/g, '\\$&')}%`)}`);

  const { rows } = await pool.query(
    `SELECT hl.id::int AS id, hl.service_id, hl.kategori, hl.nama, hl.spesies,
            hl.harga::float8 AS harga, hl.satuan, hl.status, hl.aktif,
            (hl.status = 'aktif' AND hl.harga IS NOT NULL) AS bisa_ditagih,
            kl.kode AS kategori_gaji
       FROM harga_layanan hl
       LEFT JOIN kategori_layanan kl ON kl.id = hl.kategori_id
      WHERE ${kondisi.join(' AND ')}
      ORDER BY hl.kategori, hl.nama`,
    nilai,
  );
  return { total: rows.length, data: rows };
}
