import { Router } from 'express';
import { verifikasiToken, wajibPeran } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { hitungGajiBulanan, detailGaji } from '../services/gaji.js';
import { slipSaya, finalisasiGaji, statusFinalisasi } from '../services/finalisasi.js';
import {
  daftarLembur, catatLembur, hapusLembur, daftarRating, simpanRating,
} from '../services/inputGaji.js';
import {
  validasiLembur, validasiQueryLembur, validasiRating, validasiQueryBulan,
} from '../validasi/inputGaji.js';

const router = Router();

// Data gaji sensitif: hanya superadmin.
// Dipasang per route (bukan router.use) supaya route lain di /api tidak ikut terkunci.
const hanyaSuperadmin = [verifikasiToken, wajibPeran('superadmin')];

function ambilId(req, nama) {
  const id = Number(req.params[nama]);
  if (!Number.isInteger(id) || id < 1) throw galat.tidakDitemukan('Data tidak ditemukan');
  return id;
}

// ---------- Laporan gaji ----------
// Slip gaji milik sendiri: semua peran yang punya akun karyawan
router.get('/gaji/saya', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryBulan(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await slipSaya(req.pengguna.karyawan_id, validasi.data.bulan));
}));

// Finalisasi gaji dan keuangan bulanan: hanya superadmin
router.get('/gaji/finalisasi', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryBulan(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await statusFinalisasi(validasi.data.bulan));
}));

router.post('/gaji/finalisasi', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryBulan(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.status(201).json(await finalisasiGaji(validasi.data.bulan, req.pengguna.id));
}));

router.get('/gaji', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const bulan = req.query.bulan;
  const data = await hitungGajiBulanan(bulan);
  res.json({ bulan, data });
}));

router.get('/gaji/:karyawan_id', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  res.json(await detailGaji(ambilId(req, 'karyawan_id'), req.query.bulan));
}));

// ---------- Input lembur ----------
router.get('/lembur', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryLembur(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await daftarLembur(validasi.data));
}));

// 201 kalau baris baru, 200 kalau mengubah jam di tanggal yang sudah ada
router.post('/lembur', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const validasi = validasiLembur(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  const hasil = await catatLembur(validasi.data, req.pengguna.id);
  res.status(hasil.dibuatBaru ? 201 : 200).json(hasil.lembur);
}));

router.delete('/lembur/:id', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  await hapusLembur(ambilId(req, 'id'));
  res.status(204).end();
}));

// ---------- Input rating Google Maps ----------
router.get('/rating-gmaps', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryBulan(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await daftarRating(validasi.data));
}));

router.put('/rating-gmaps', hanyaSuperadmin, bungkusAsync(async (req, res) => {
  const validasi = validasiRating(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await simpanRating(validasi.data));
}));

export default router;
