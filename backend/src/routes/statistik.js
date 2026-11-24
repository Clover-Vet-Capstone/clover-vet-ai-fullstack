import { Router } from 'express';
import { verifikasiToken } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { validasiQueryStatistik, validasiQueryStatistikPasien } from '../validasi/queryStatistik.js';
import { ringkasanDashboard, statistikBooking, statistikPasien } from '../services/statistik.js';

const router = Router();

// Kartu ringkasan halaman depan dashboard
router.get('/ringkasan', verifikasiToken, bungkusAsync(async (req, res) => {
  res.json(await ringkasanDashboard());
}));

// Tab Statistik Booking
router.get('/statistik/booking', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryStatistik(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await statistikBooking(validasi.data));
}));

// Grafik garis pasien baru per hari (periode tgl 26 bulan sebelumnya sampai tgl 25)
router.get('/statistik/pasien', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryStatistikPasien(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await statistikPasien(validasi.data));
}));

export default router;