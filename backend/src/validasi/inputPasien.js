import { z } from 'zod';
import { daftarNilai, rasPerJenis } from '../config/aturan.js';
import { normalisasiNoHp, cocokkanKategori } from '../utils/normalisasi.js';

// Teks kosong ("" atau spasi saja) dianggap tidak diisi (null)
const kosongJadiNull = (v) => (typeof v === 'string' && v.trim() === '' ? null : v);
const opsional = (skema) => z.preprocess(kosongJadiNull, skema.nullish());
const opsionalQuery = (skema) =>
  z.preprocess((v) => (v === '' ? undefined : v), skema.optional());

const teksWajib = (maks) =>
  z.string().trim().min(1, 'Wajib diisi').max(maks, `Maksimal ${maks} karakter`);
const teksOpsional = (maks) =>
  opsional(z.string().trim().max(maks, `Maksimal ${maks} karakter`));

const namaOwner = teksWajib(100).regex(/^[\p{L}][\p{L}\s.'’-]*$/u, 'Hanya boleh huruf, spasi, titik, apostrof, dan tanda hubung');
const noHp = z.string().refine((v) => normalisasiNoHp(v) !== null, 'Nomor HP tidak valid');
const jenisHewan = z.string().refine(
  (v) => cocokkanKategori(v, daftarNilai.jenisHewan) !== null,
  `Harus salah satu dari: ${daftarNilai.jenisHewan.join(', ')}`,
);
const jenisKelamin = opsional(
  z.string().refine((v) => cocokkanKategori(v, daftarNilai.jenisKelamin) !== null, 'Harus Jantan atau Betina'),
);

function daftarGalat(error) {
  return error.issues.map((i) => ({
    field: i.path.join('.') || 'body',
    pesan: i.code === 'invalid_type' ? 'Wajib diisi atau tipe data salah' : i.message,
  }));
}

// Ras harus sesuai jenis (kecuali "Lainnya" yang bebas). Mengembalikan ras baku, atau
// { galat } kalau tidak cocok. Dipakai saat membuat (di sini) dan saat mengubah (di service),
// karena saat mengubah jenis atau ras bisa dikirim sendiri-sendiri.
export function bakukanRas(jenis, ras) {
  if (!ras) return { ras: null };
  if (jenis === 'Lainnya') return { ras };
  const cocok = cocokkanKategori(ras, rasPerJenis[jenis]);
  return cocok ? { ras: cocok } : { galat: `Ras tidak sesuai dengan jenis ${jenis}` };
}

// ---------- Tambah pasien ----------
const skemaBuat = z.object({
  nama_owner: namaOwner,
  no_hp: noHp,
  alamat: teksOpsional(300),
  nama_hewan: teksWajib(50),
  jenis_hewan: jenisHewan,
  ras_hewan: teksOpsional(50),
  jenis_kelamin: jenisKelamin,
  warna_bulu: teksOpsional(50),
  email: opsional(z.email().max(100, 'Maksimal 100 karakter')),
  steril: z.boolean().default(false),
});

// Mengembalikan { ok: true, data } (nilai sudah baku) atau { ok: false, galat }
export function validasiBuatPasien(body) {
  const hasil = skemaBuat.safeParse(body && typeof body === 'object' ? body : {});
  if (!hasil.success) return { ok: false, galat: daftarGalat(hasil.error) };

  const d = hasil.data;
  const jenis = cocokkanKategori(d.jenis_hewan, daftarNilai.jenisHewan);
  const ras = bakukanRas(jenis, d.ras_hewan);
  if (ras.galat) return { ok: false, galat: [{ field: 'ras_hewan', pesan: ras.galat }] };

  return {
    ok: true,
    data: {
      nama_owner: d.nama_owner,
      no_hp: normalisasiNoHp(d.no_hp),
      alamat: d.alamat ?? null,
      nama_hewan: d.nama_hewan,
      jenis_hewan: jenis,
      ras_hewan: ras.ras,
      jenis_kelamin: d.jenis_kelamin ? cocokkanKategori(d.jenis_kelamin, daftarNilai.jenisKelamin) : null,
      warna_bulu: d.warna_bulu ?? null,
      email: d.email ? d.email.toLowerCase() : null,
      steril: d.steril,
    },
  };
}

// ---------- Ubah pasien ----------
// Hanya field yang dikirim yang diubah. null (atau teks kosong) mengosongkan field yang
// boleh kosong; field wajib tidak boleh dikosongkan.
const skemaUbah = z.object({
  nama_owner: namaOwner.optional(),
  no_hp: noHp.optional(),
  alamat: teksOpsional(300),
  nama_hewan: teksWajib(50).optional(),
  jenis_hewan: jenisHewan.optional(),
  ras_hewan: teksOpsional(50),
  jenis_kelamin: jenisKelamin,
  warna_bulu: teksOpsional(50),
  email: opsional(z.email().max(100, 'Maksimal 100 karakter')),
  steril: z.boolean().optional(),
});

export const FIELD_PASIEN = [
  'nama_owner', 'no_hp', 'alamat', 'nama_hewan', 'jenis_hewan', 'ras_hewan', 'jenis_kelamin', 'warna_bulu', "email", 'steril',
];

export function validasiUbahPasien(body) {
  const sumber = body && typeof body === 'object' ? body : {};
  const hasil = skemaUbah.safeParse(sumber);
  if (!hasil.success) return { ok: false, galat: daftarGalat(hasil.error) };

  const dikirim = FIELD_PASIEN.filter((f) => Object.hasOwn(sumber, f));
  if (dikirim.length === 0) {
    return { ok: false, galat: [{ field: 'body', pesan: 'Kirim minimal satu field yang diubah' }] };
  }
  // Field wajib tidak boleh null
  const wajib = ['nama_owner', 'no_hp', 'nama_hewan', 'jenis_hewan'];
  const kosong = wajib.filter((f) => dikirim.includes(f) && hasil.data[f] == null);
  if (kosong.length > 0) {
    return { ok: false, galat: kosong.map((f) => ({ field: f, pesan: 'Wajib diisi' })) };
  }

  const d = hasil.data;
  const data = {};
  for (const f of dikirim) {
    if (f === 'no_hp') data.no_hp = normalisasiNoHp(d.no_hp);
    else if (f === 'email') data.email = d.email?.toLowerCase() ?? null;
    else if (f === 'jenis_hewan') data.jenis_hewan = cocokkanKategori(d.jenis_hewan, daftarNilai.jenisHewan);
    else if (f === 'jenis_kelamin') {
      data.jenis_kelamin = d.jenis_kelamin ? cocokkanKategori(d.jenis_kelamin, daftarNilai.jenisKelamin) : null;
    } else data[f] = d[f] ?? null;
  }
  return { ok: true, data };
}

// ---------- Daftar pasien (query) ----------
const BATAS_PER_HALAMAN = 100;
const skemaQuery = z.object({
  q: opsionalQuery(z.string().trim().max(100, 'Maksimal 100 karakter')),
  jenis_hewan: opsionalQuery(jenisHewan),
  steril: opsionalQuery(
    z.string().refine(
      (v) => v === 'true' || v === 'false',
      'Harus true atau false',
    ),
  ),
  halaman: opsionalQuery(z.coerce.number().int('Harus bilangan bulat').min(1, 'Minimal 1')),
  per_halaman: opsionalQuery(
    z.coerce.number().int('Harus bilangan bulat').min(1, 'Minimal 1')
      .max(BATAS_PER_HALAMAN, `Maksimal ${BATAS_PER_HALAMAN}`),
  ),
});

export function validasiQueryPasien(query) {
  const hasil = skemaQuery.safeParse(query ?? {});
  if (!hasil.success) {
    return {
      ok: false,
      galat: hasil.error.issues.map((i) => ({
        field: i.path.join('.'),
        pesan: i.code === 'invalid_type' ? 'Format salah' : i.message,
      })),
    };
  }
  const d = hasil.data;
  return {
    ok: true,
    data: {
      q: d.q,
      jenis_hewan: d.jenis_hewan ? cocokkanKategori(d.jenis_hewan, daftarNilai.jenisHewan) : undefined,
      steril: d.steril === undefined ? undefined : d.steril === 'true',
      halaman: d.halaman ?? 1,
      per_halaman: d.per_halaman ?? 20,
    },
  };
}
