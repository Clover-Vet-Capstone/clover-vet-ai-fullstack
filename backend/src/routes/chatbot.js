import { Router } from 'express';
import { z } from 'zod';
import { kunciLayanan } from '../middleware/kunciLayanan.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { tanggalAda } from '../validasi/skemaBooking.js';
import { ambilKetersediaan } from '../services/ketersediaan.js';

const router = Router();

// Untuk AE mengecek bahwa kunci layanan mereka benar
router.get('/chatbot/ping', kunciLayanan, (req, res) => {
  res.json({ status: 'ok', pesan: 'Kunci layanan benar' });
});

const skemaQueryKetersediaan = z.object({
  service: z.string().trim().toLowerCase().regex(/^[a-z_]+$/, 'Kode layanan tidak valid'),
  date: z.string().refine(tanggalAda, 'Tanggal tidak valid (format YYYY-MM-DD)'),
});

router.get('/availability', kunciLayanan, bungkusAsync(async (req, res) => {
  const hasil = skemaQueryKetersediaan.safeParse(req.query);
  if (!hasil.success) {
    throw galat.dataTidakValid(
      hasil.error.issues.map((i) => ({
        field: i.path.join('.'),
        pesan: i.code === 'invalid_type' ? 'Wajib diisi' : i.message,
      })),
    );
  }
  res.json(await ambilKetersediaan(hasil.data.service, hasil.data.date));
}));

export default router;