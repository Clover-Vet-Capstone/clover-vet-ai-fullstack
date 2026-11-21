import { Router } from 'express';
import { verifikasiToken } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import {
  validasiQueryDaftarTagihan, validasiBuatTagihan, validasiUbahStatusTagihan,
  validasiQueryBarang, validasiQueryKaryawan,
} from '../validasi/inputTagihan.js';
import {
  daftarTagihan, detailTagihan, buatTagihan, ubahStatusTagihan, daftarBarang, daftarKaryawan,
} from '../services/tagihan.js';

const router = Router();

// Format nomor yang tidak mungkin ada langsung dijawab 404, tanpa menyentuh database
function ambilNoTagihan(req) {
  const no = req.params.no_tagihan.toUpperCase();
  if (!/^TGH-[0-9]{4,}$/.test(no)) throw galat.tidakDitemukan('Tagihan tidak ditemukan');
  return no;
}

router.get('/tagihan', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryDaftarTagihan(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await daftarTagihan(validasi.data));
}));

router.post('/tagihan', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiBuatTagihan(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.status(201).json(await buatTagihan(validasi.data, req.pengguna.id));
}));

router.get('/tagihan/:no_tagihan', verifikasiToken, bungkusAsync(async (req, res) => {
  res.json(await detailTagihan(ambilNoTagihan(req)));
}));

router.patch('/tagihan/:no_tagihan/status', verifikasiToken, bungkusAsync(async (req, res) => {
  const no = ambilNoTagihan(req);
  const validasi = validasiUbahStatusTagihan(req.body);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await ubahStatusTagihan(no, validasi.data.status_tagihan));
}));

// Dropdown untuk form tagihan
router.get('/barang', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryBarang(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await daftarBarang(validasi.data));
}));

router.get('/karyawan', verifikasiToken, bungkusAsync(async (req, res) => {
  const validasi = validasiQueryKaryawan(req.query);
  if (!validasi.ok) throw galat.dataTidakValid(validasi.galat);
  res.json(await daftarKaryawan(validasi.data));
}));

export default router;