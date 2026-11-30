import { z } from 'zod';
import { tanggalAda } from './skemaBooking.js';
import { rentangBulan } from '../utils/bulan.js';

// Parameter yang dikirim kosong ("") dianggap tidak dikirim
const opsionalQuery = (skema) =>
  z.preprocess((v) => (v === '' ? undefined : v), skema.optional());

const idPositif = z.number().int('Harus bilangan bulat').positive('Harus lebih dari 0')
  .max(32767, 'Terlalu besar'); // kolom id karyawan bertipe SMALLINT
const bulanValid = z.string().refine((v) => rentangBulan(v) !== null, 'Format bulan harus YYYY-MM');

function jalankan(skema, data, pesanTipe, ubah = (d) => d) {
  const hasil = skema.safeParse(data && typeof data === 'object' ? data : {});
  return hasil.success
    ? { ok: true, data: ubah(hasil.data) }
    : {
      ok: false,
      galat: hasil.error.issues.map((i) => ({
        field: i.path.join('.') || 'body',
        pesan: i.code === 'invalid_type' ? pesanTipe : i.message,
      })),
    };
}

// ---------- Lembur ----------
// Jam boleh pecahan setengah (1.5), maksimal 24 jam per hari
const skemaLembur = z.object({
  karyawan_id: idPositif,
  tanggal: z.string().refine(tanggalAda, 'Tanggal tidak valid (format YYYY-MM-DD)'),
  jam: z.number()
    .positive('Harus lebih dari 0')
    .max(24, 'Maksimal 24 jam per hari')
    .refine((v) => Number.isInteger(v * 2), 'Kelipatan 0,5 jam'),
});

export const validasiLembur = (body) =>
  jalankan(skemaLembur, body, 'Wajib diisi atau tipe data salah');

const skemaQueryLembur = z.object({
  bulan: bulanValid,
  karyawan_id: opsionalQuery(z.coerce.number().int('Harus bilangan bulat').positive('Harus lebih dari 0').max(32767, 'Terlalu besar')),
});

export const validasiQueryLembur = (query) =>
  jalankan(skemaQueryLembur, query, 'Wajib diisi');

// ---------- Rating Google Maps ----------
const skemaRating = z.object({
  karyawan_id: idPositif,
  bulan: bulanValid,
  jumlah: z.number().int('Harus bilangan bulat').min(0, 'Tidak boleh negatif').max(9999, 'Maksimal 9999'),
});

export const validasiRating = (body) =>
  jalankan(skemaRating, body, 'Wajib diisi atau tipe data salah');

const skemaQueryBulan = z.object({ bulan: bulanValid });

export const validasiQueryBulan = (query) =>
  jalankan(skemaQueryBulan, query, 'Wajib diisi');
