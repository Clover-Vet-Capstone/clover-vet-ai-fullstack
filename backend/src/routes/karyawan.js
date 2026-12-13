import { Router } from 'express';
import { verifikasiToken, wajibPeran } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { validasiBuatKaryawan, validasiUbahKaryawan } from '../validasi/inputKaryawan.js';
import { detailKaryawan, buatKaryawan, ubahKaryawan, ringkasanKaryawan, daftarKaryawanLengkap } from '../services/karyawan.js';

const router = Router();

// Memuat gaji pokok, jadi hanya superadmin. Dipasang per route (bukan router.use)
// supaya route lain di /api tidak ikut terkunci. Daftar karyawan untuk dropdown
// (GET /api/karyawan, tanpa gaji) ada di routes/tagihan.js dan terbuka untuk admin.
const hanyaSuperadmin = [verifikasiToken, wajibPeran('superadmin')];

function ambilId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 32767) throw galat.tidakDitemukan('Karyawan tidak ditemukan');
  return id;
}

router.post('/karyawan', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const validasi = validasiBuatKaryawan(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.status(201).json(await buatKaryawan(validasi.data));
}));

// Ringkasan karyawan (tanpa gaji): hanya superadmin
router.get('/karyawan/ringkasan', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  res.json(await ringkasanKaryawan(req.query.bulan || undefined));
}));

router.get('/karyawan/lengkap', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  res.json(await daftarKaryawanLengkap());
}));

router.get('/karyawan/:id', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  res.json(await detailKaryawan(ambilId(req)));
}));

router.patch('/karyawan/:id', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const id = ambilId(req);
  const validasi = validasiUbahKaryawan(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await ubahKaryawan(id, validasi.data));
}));

export default router;
