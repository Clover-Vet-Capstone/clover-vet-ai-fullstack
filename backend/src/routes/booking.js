import { Router } from 'express';
import { verifikasiToken } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { validasiQueryDaftarBooking } from '../validasi/queryBooking.js';
import { daftarBooking, detailBooking } from '../services/bookingAdmin.js';

const router = Router();

router.get('/booking', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryDaftarBooking(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await daftarBooking(validasi.data));
}));

router.get('/booking/:booking_id', verifikasiToken, bungkusAsync(async (req, res) => {
  const id = req.params.booking_id.toUpperCase();
  // Format yang tidak mungkin ada langsung dijawab 404, tanpa menyentuh database
  if (!/^CVB-[0-9]{4,}$/.test(id)) throw galat.tidakDitemukan('Booking tidak ditemukan');
  res.json(await detailBooking(id));
}));

export default router;