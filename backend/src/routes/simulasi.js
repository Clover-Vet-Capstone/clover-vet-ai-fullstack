// Simulasi pelanggan WhatsApp dari dashboard, tanpa Evolution dan tanpa HP.
// Hanya hidup kalau WEBHOOK_SIMULASI=1 di .env. JANGAN diaktifkan di produksi.
import { Router } from 'express';
import { z } from 'zod';
import { aksesOperasional } from '../middleware/autentikasi.js';
import { bungkusAsync } from '../utils/bungkusAsync.js';
import { galat } from '../utils/galat.js';
import { terimaPesan } from '../services/webhookEvolution.js';

const router = Router();

const simulasiAktif = () => process.env.WEBHOOK_SIMULASI === '1';

// Dicek setelah login, jadi orang yang belum login tidak bisa menebak apakah simulasi menyala
function wajibSimulasi(req, res, next) {
  if (!simulasiAktif()) throw galat.tidakDitemukan('Simulasi WhatsApp tidak aktif');
  next();
}

router.get('/simulasi/whatsapp', aksesOperasional, (req, res) => {
  res.json({ aktif: simulasiAktif() });
});

const skemaPesan = z.object({
  isi: z.string().trim().min(1, 'Wajib diisi').max(1000, 'Maksimal 1000 karakter'),
  nomor: z.string().regex(/^62\d{8,13}$/, 'Nomor harus diawali 62, lalu 8 sampai 13 digit').optional(),
  nama: z.string().trim().min(1, 'Wajib diisi').max(100, 'Maksimal 100 karakter').optional(),
});

// Berpura-pura jadi pelanggan: jalurnya sama persis dengan webhook Evolution (terimaPesan),
// jadi pesan tercatat, digabung (debounce), dibalas chatbot, dan booking dibuat seperti biasa.
router.post('/simulasi/whatsapp/pesan', aksesOperasional, wajibSimulasi, bungkusAsync(async (req, res) => {
  const hasil = skemaPesan.safeParse(req.body && typeof req.body === 'object' ? req.body : {});
  if (!hasil.success) {
    throw galat.dataTidakValid(
      hasil.error.issues.map((i) => ({
        field: i.path.join('.') || 'body',
        pesan: i.code === 'invalid_type' ? 'Wajib diisi' : i.message,
      })),
    );
  }

  const { isi, nama } = hasil.data;
  const nomor = hasil.data.nomor ?? `62899${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;
  const roomId = `${nomor}@s.whatsapp.net`;

  await terimaPesan({
    roomId,
    nama: nama ?? 'Simulasi',
    nomorPengirim: nomor,
    idPesan: `SIM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    teks: isi,
  });

  // 202: pesan sudah tercatat; balasan chatbot menyusul setelah jeda penggabungan pesan
  res.status(202).json({ room_id: roomId, nomor });
}));

export default router;
