// Mengirim pesan WhatsApp lewat Evolution API (v2).
// Kalau gagal, melempar GalatAplikasi supaya dashboard tahu pesannya tidak sampai.
import { GalatAplikasi } from '../utils/galat.js';

export function evolutionDikonfigurasi() {
  return Boolean(
    process.env.EVOLUTION_API_URL
    && process.env.EVOLUTION_API_KEY
    && process.env.EVOLUTION_INSTANCE,
  );
}

// room_id WhatsApp: '6281...@s.whatsapp.net' atau '...@lid' dipakai apa adanya
// (akhiran perangkat ':12' dibuang); nomor polos dibersihkan jadi digit saja.
function tujuan(roomId) {
  const [depan, domain] = String(roomId).split('@');
  if (domain !== undefined) return `${depan.split(':')[0]}@${domain}`;
  return depan.replace(/\D/g, '');
}

const galatKirim = () => new GalatAplikasi(502, 'GAGAL_KIRIM_WHATSAPP', 'Pesan gagal dikirim ke WhatsApp');

export async function kirimTeksWhatsApp(roomId, teks) {
  if (!evolutionDikonfigurasi()) {
    throw new GalatAplikasi(503, 'EVOLUTION_BELUM_DIKONFIGURASI', 'Pengiriman WhatsApp belum dikonfigurasi di server');
  }

  const pangkal = process.env.EVOLUTION_API_URL.replace(/\/+$/, '');
  const instance = encodeURIComponent(process.env.EVOLUTION_INSTANCE);
  const batasWaktu = Number(process.env.EVOLUTION_TIMEOUT_MS) || 10000;

  try {
    const res = await fetch(`${pangkal}/message/sendText/${instance}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: process.env.EVOLUTION_API_KEY },
      body: JSON.stringify({ number: tujuan(roomId), text: teks }),
      signal: AbortSignal.timeout(batasWaktu),
    });
    if (!res.ok) {
      // Catat status saja, jangan isi pesan pelanggan
      console.error(`Evolution API menolak pengiriman: HTTP ${res.status}`);
      throw galatKirim();
    }
  } catch (err) {
    if (err instanceof GalatAplikasi) throw err;
    const alasan = err.name === 'TimeoutError' ? 'timeout' : 'tidak_terhubung';
    console.error(`Evolution API tidak bisa dihubungi: ${alasan}`);
    throw galatKirim();
  }
}