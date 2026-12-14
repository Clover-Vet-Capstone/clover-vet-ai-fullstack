import { Router } from 'express';
import { z } from 'zod';
import { aksesOperasional } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { daftarKatalogLayanan } from '../services/katalogLayanan.js';

const router = Router();

// Parameter yang dikirim kosong ("") dianggap tidak dikirim
const opsional = (skema) => z.preprocess((v) => (v === '' ? undefined : v), skema.optional());

const skemaQuery = z.object({
  kategori: opsional(z.string().trim().toLowerCase().regex(/^[a-z0-9_]+$/, 'Hanya huruf kecil, angka, dan _').max(50)),
  spesies: opsional(z.string().trim().toLowerCase().max(30)),
  q: opsional(z.string().trim().max(100, 'Maksimal 100 karakter')),
  aktif: opsional(z.enum(['true', 'false'], 'Harus true atau false')),
});

// Dropdown layanan untuk form tagihan: pakai id hasilnya sebagai harga_layanan_id di item tagihan.
// Query opsional: ?kategori=grooming &spesies=kucing &q=vaksin &aktif=true
router.get('/katalog-layanan', aksesOperasional, bungkusAsync(async (req, res) => {
  const hasil = skemaQuery.safeParse(req.query ?? {});
  if (!hasil.success) {
    throw galat.dataTidakValid(hasil.error.issues.map((i) => ({
      field: i.path.join('.') || 'query',
      pesan: i.code === 'invalid_type' ? 'Format salah' : i.message,
    })));
  }
  const d = hasil.data;
  res.json(await daftarKatalogLayanan({
    kategori: d.kategori, spesies: d.spesies, q: d.q, aktif: d.aktif === undefined ? true : d.aktif === 'true',
  }));
}));

export default router;
