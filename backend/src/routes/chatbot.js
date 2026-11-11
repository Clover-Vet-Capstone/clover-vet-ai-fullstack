import { Router } from 'express';
import { z } from 'zod';
import { kunciLayanan } from '../middleware/kunciLayanan.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import {
  tanggalAda, validasiBookingChatbot, petaBalik,
} from '../validasi/skemaBooking.js';
import { ambilKetersediaan } from '../services/ketersediaan.js';
import { buatBooking } from '../services/booking.js';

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

// Error dari logika booking memakai nama field DS; chatbot memakai nama AE
function keNamaChatbot(err) {
  if (err?.kode === 'DATA_TIDAK_VALID' && Array.isArray(err.detail?.fields)) {
    err.detail.fields = err.detail.fields.map((f) => ({ ...f, field: petaBalik[f.field] ?? f.field }));
  }
  return err;
}

router.post('/bookings', kunciLayanan, bungkusAsync(async (req, res) => {
  const validasi = validasiBookingChatbot(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);

  try {
    const booking = await buatBooking(validasi.data);
    res.status(booking.dibuatBaru ? 201 : 200).json({
      booking_id: booking.booking_id,
      booking_code: booking.booking_id,
      status: booking.status_booking,
    });
  } catch (err) {
    throw keNamaChatbot(err);
  }
}));

export default router;