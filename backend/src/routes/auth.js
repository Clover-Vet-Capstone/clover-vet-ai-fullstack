import { Router } from 'express';
import { z } from 'zod';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { masuk, ambilProfil } from '../services/auth.js';
import { verifikasiToken } from '../middleware/autentikasi.js';
import { batasLogin } from '../middleware/batasLogin.js';

const router = Router();

const skemaMasuk = z.object({
  nama_pengguna: z.string().trim().min(1, 'Wajib diisi').max(50, 'Maksimal 50 karakter'),
  kata_sandi: z.string().min(1, 'Wajib diisi').max(200, 'Maksimal 200 karakter'),
});

router.post('/auth/masuk', batasLogin, bungkusAsync(async (req, res) => {
  const hasil = skemaMasuk.safeParse(req.body ?? {});
  if (!hasil.success) {
    throw galat.dataTidakValid(
      hasil.error.issues.map((i) => ({
        field: i.path.join('.'),
        pesan: i.code === 'invalid_type' ? 'Wajib diisi' : i.message,
      })),
    );
  }
  res.json(await masuk(hasil.data.nama_pengguna, hasil.data.kata_sandi));
}));

router.get('/auth/saya', verifikasiToken, bungkusAsync(async (req, res) => {
  res.json(await ambilProfil(req.pengguna.id));
}));

export default router;