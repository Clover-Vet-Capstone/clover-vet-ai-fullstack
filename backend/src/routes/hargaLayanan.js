// GET /api/chatbot/layanan
// Daftar harga layanan untuk chatbot (AE). Dilindungi X-Service-Key.
// Query opsional: ?kategori=grooming &spesies=kucing &q=vaksin

import { Router } from 'express';
import { pool } from '../db/pool.js';
import { kunciLayanan } from '../middleware/kunciLayanan.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';

const router = Router();

router.get('/chatbot/layanan', kunciLayanan, bungkusAsync(async (req, res) => {
  const { kategori, spesies, q } = req.query;
  const kondisi = ['aktif = TRUE'];
  const nilai = [];

  if (kategori) {
    nilai.push(String(kategori).toLowerCase());
    kondisi.push(`kategori = $${nilai.length}`);
  }

  if (spesies) {
    // selain kucing/anjing dianggap "lainnya" (hamster, kelinci, dst.)
    const s = String(spesies).toLowerCase();
    nilai.push(['kucing', 'anjing'].includes(s) ? s : 'lainnya');
    kondisi.push(`$${nilai.length}::text = ANY(spesies)`);
  }

  if (q) {
    nilai.push(`%${String(q)}%`);
    kondisi.push(`(nama ILIKE $${nilai.length} OR catatan ILIKE $${nilai.length})`);
  }

  const hasil = await pool.query(
    `SELECT id, kategori, nama, spesies, harga, harga_normal, satuan,
            keterangan_promo, catatan, status
       FROM harga_layanan
      WHERE ${kondisi.join(' AND ')}
      ORDER BY kategori, nama`,
    nilai,
  );

  res.json({ total: hasil.rowCount, data: hasil.rows });
}));

export default router;