import { z } from 'zod';
import { daftarNilai, rasPerJenis } from '../config/aturan.js';
import {
  normalisasiNoHp, normalisasiUmur, umurWajar, cocokkanKategori,
} from '../utils/normalisasi.js';

// Teks kosong ("" atau spasi saja) dianggap tidak diisi (null)
const kosongJadiNull = (nilai) =>
  typeof nilai === 'string' && nilai.trim() === '' ? null : nilai;
const opsional = (skema) => z.preprocess(kosongJadiNull, skema.nullish());

const teksWajib = (maks) =>
  z.string().trim().min(1, 'Wajib diisi').max(maks, `Maksimal ${maks} karakter`);
const teksOpsional = (maks) =>
  opsional(z.string().trim().max(maks, `Maksimal ${maks} karakter`));

export function tanggalAda(teks) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) return false;
  const [t, b, h] = teks.split('-').map(Number);
  const d = new Date(Date.UTC(t, b - 1, h));
  return d.getUTCFullYear() === t && d.getUTCMonth() === b - 1 && d.getUTCDate() === h;
}

// Skema utama (nama field mengikuti dokumen DS)
export const skemaFieldBooking = z
  .object({
    nama_owner: teksWajib(100).regex(/^[\p{L}][\p{L}\s.'’-]*$/u, 'Hanya boleh huruf, spasi, titik, apostrof, dan tanda hubung'),    
    no_hp: z.string().refine((v) => normalisasiNoHp(v) !== null, 'Nomor HP tidak valid'),
    alamat: teksOpsional(300),
    nama_hewan: teksWajib(50),
    jenis_hewan: z.string().refine(
      (v) => cocokkanKategori(v, daftarNilai.jenisHewan) !== null,
      `Harus salah satu dari: ${daftarNilai.jenisHewan.join(', ')}`,
    ),
    ras_hewan: teksOpsional(50),
    jenis_kelamin: opsional(
      z.string().refine(
        (v) => cocokkanKategori(v, daftarNilai.jenisKelamin) !== null,
        'Harus Jantan atau Betina',
      ),
    ),
    warna_bulu: teksOpsional(50),
    umur: opsional(
      z.string().refine(
        (v) => normalisasiUmur(v) !== null,
        'Format umur salah. Contoh: 8 bulan atau 2 tahun',
      ),
    ),
    keperluan: z.string().trim().toLowerCase().regex(/^[a-z_]+$/, 'Kode layanan tidak valid'),
    tanggal_kedatangan: z.string().refine(tanggalAda, 'Tanggal tidak valid (format YYYY-MM-DD)'),
    jam_kedatangan: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Jam tidak valid (format HH:MM)'),
    notes: teksOpsional(200),
  });

  // Aturan yang melibatkan lebih dari satu field
export function aturanAntarField(data, ctx) {
    const jenis = cocokkanKategori(data.jenis_hewan, daftarNilai.jenisHewan);
    if (!jenis) return; // sudah dilaporkan oleh aturan field di atas

    if (data.ras_hewan && jenis !== 'Lainnya'
        && !cocokkanKategori(data.ras_hewan, rasPerJenis[jenis])) {
      ctx.addIssue({ code: 'custom', path: ['ras_hewan'], message: `Ras tidak sesuai dengan jenis ${jenis}` });
    }
    if (data.keperluan === 'sterilisasi' && !['Kucing', 'Anjing'].includes(jenis)) {
      ctx.addIssue({ code: 'custom', path: ['keperluan'], message: 'Sterilisasi hanya untuk Kucing atau Anjing' });
    }
    const umur = data.umur ? normalisasiUmur(data.umur) : null;
    if (umur && !umurWajar(jenis, umur.umurBulan)) {
      ctx.addIssue({ code: 'custom', path: ['umur'], message: `Umur tidak wajar untuk ${jenis}` });
    }
  }

  // Keluaran: data baku siap disimpan
export const skemaBooking = skemaFieldBooking
  .superRefine(aturanAntarField)
  .transform((d) => {
    const jenis = cocokkanKategori(d.jenis_hewan, daftarNilai.jenisHewan);
    const umur = d.umur ? normalisasiUmur(d.umur) : null;
    return {
      nama_owner: d.nama_owner,
      no_hp: normalisasiNoHp(d.no_hp),
      alamat: d.alamat ?? null,
      nama_hewan: d.nama_hewan,
      jenis_hewan: jenis,
      ras_hewan: d.ras_hewan
        ? (jenis === 'Lainnya' ? d.ras_hewan : cocokkanKategori(d.ras_hewan, rasPerJenis[jenis]))
        : null,
      jenis_kelamin: d.jenis_kelamin
        ? cocokkanKategori(d.jenis_kelamin, daftarNilai.jenisKelamin)
        : null,
      warna_bulu: d.warna_bulu ?? null,
      umur: umur ? umur.umur : null,
      umur_bulan: umur ? umur.umurBulan : null,
      keperluan: d.keperluan,
      tanggal_kedatangan: d.tanggal_kedatangan,
      jam_kedatangan: d.jam_kedatangan,
      notes: d.notes ?? null,
    };
  });

// ---------- Adaptor untuk chatbot (nama field AE) ----------
const petaChatbot = {
  owner_name: 'nama_owner', owner_phone: 'no_hp', owner_address: 'alamat',
  pet_name: 'nama_hewan', pet_species: 'jenis_hewan', pet_breed: 'ras_hewan',
  pet_gender: 'jenis_kelamin', pet_color: 'warna_bulu', pet_age: 'umur',
  service: 'keperluan', date: 'tanggal_kedatangan', time: 'jam_kedatangan', notes: 'notes',
};
export const petaBalik = Object.fromEntries(Object.entries(petaChatbot).map(([a, b]) => [b, a]));
export const saluranChatbot = { whatsapp: 'chatbot_whatsapp', web: 'chatbot_web' };

const skemaPembungkusChatbot = z.object({
  idempotency_key: z.string().trim().min(1, 'Wajib diisi').max(64, 'Maksimal 64 karakter'),
  channel: z.string().refine((v) => v in saluranChatbot, 'Harus whatsapp atau web'),
});

function formatGalat(isu, peta = {}) {
  const jalur = isu.path.join('.');
  const pesan = isu.code === 'invalid_type' ? 'Wajib diisi atau tipe data salah' : isu.message;
  return { field: peta[jalur] ?? jalur, pesan };
}

// Mengembalikan { ok: true, data } atau { ok: false, galat: [{ field, pesan }] }
export function validasiBookingChatbot(body) {
  const sumber = body && typeof body === 'object' ? body : {};
  const galat = [];

  const pembungkus = skemaPembungkusChatbot.safeParse(sumber);
  if (!pembungkus.success) galat.push(...pembungkus.error.issues.map((i) => formatGalat(i)));

  const dataDS = {};
  for (const [namaApi, namaDS] of Object.entries(petaChatbot)) dataDS[namaDS] = sumber[namaApi];
  const hasil = skemaBooking.safeParse(dataDS);
  if (!hasil.success) galat.push(...hasil.error.issues.map((i) => formatGalat(i, petaBalik)));

  if (galat.length > 0) return { ok: false, galat };
  return {
    ok: true,
    data: {
      ...hasil.data,
      idempotency_key: pembungkus.data.idempotency_key,
      saluran: saluranChatbot[pembungkus.data.channel],
    },
  };
}