import { Router } from 'express';
import { bacaMedia } from '../services/media.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';

const router = Router();

// GET /media/:nama
// Foto dari pelanggan untuk dashboard (dipakai langsung di <img src>, jadi tanpa token).
// Aman karena nama file acak 32 karakter dan hanya gambar yang pernah disimpan sistem.
router.get('/media/:nama', bungkusAsync(async (req, res) => {
  const media = await bacaMedia(req.params.nama);
  if (!media) throw galat.tidakDitemukan('Media tidak ditemukan');

  // Tanpa ini, helmet membuat browser menolak gambar yang dimuat dari alamat frontend yang berbeda
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.set('Cache-Control', 'private, max-age=86400, immutable');
  res.type(media.mime).send(media.buf);
}));

export default router;
