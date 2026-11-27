import { timingSafeEqual } from 'node:crypto';
import { GalatAplikasi } from '../utils/galat.js';

function samaPersis(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

// Melindungi webhook Evolution: hanya permintaan yang membawa rahasia yang benar yang diterima.
// Rahasia boleh dikirim lewat header "x-webhook-rahasia" atau query "?rahasia=" di alamat webhook.
export function kunciWebhook(req, res, next) {
  const rahasiaServer = process.env.EVOLUTION_WEBHOOK_RAHASIA;
  if (!rahasiaServer) {
    return next(new GalatAplikasi(500, 'KESALAHAN_SERVER', 'Rahasia webhook belum dikonfigurasi di server'));
  }
  const dikirim = req.get('x-webhook-rahasia') ?? req.query?.rahasia;
  if (typeof dikirim !== 'string' || !samaPersis(dikirim, rahasiaServer)) {
    return next(new GalatAplikasi(401, 'KUNCI_LAYANAN_SALAH', 'Rahasia webhook salah atau tidak ada'));
  }
  next();
}
