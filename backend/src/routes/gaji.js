import { Router } from 'express';
import { verifikasiToken, wajibPeran } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { hitungGajiBulanan } from '../services/gaji.js';

const router = Router();

// Data gaji sensitif: hanya superadmin
router.get('/gaji', verifikasiToken, wajibPeran('superadmin'), bungkusAsync(async (req, res) => {
  const bulan = req.query.bulan;
  const data = await hitungGajiBulanan(bulan);
  res.json({ bulan, data });
}));

export default router;