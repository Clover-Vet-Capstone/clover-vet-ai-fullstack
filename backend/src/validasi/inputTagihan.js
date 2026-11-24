import { z } from 'zod';
export const STATUS_TAGIHAN = ['menunggu_pembayaran', 'deposit', 'sudah_dibayar'];
export const TIPE_ITEM = ['layanan', 'obat', 'alat', 'makanan'];
export const JENIS_BARANG = ['obat', 'alat', 'makanan'];
export const JABATAN_KARYAWAN = ['dokter', 'paramedis', 'groomer', 'frontliner', 'paramedis_groomer', 'finance_marketing', 'lainnya'];

// Parameter yang dikirim kosong ("") dianggap tidak dikirim
const opsionalQuery = (skema) =>
  z.preprocess((v) => (v === '' ? undefined : v), skema.optional());

const salahSatu = (daftar) =>
  z.string().refine((v) => daftar.includes(v), `Harus salah satu dari: ${daftar.join(', ')}`);

const idPositif = z.number().int('Harus bilangan bulat').positive('Harus lebih dari 0');

function daftarGalat(error, pesanTipe) {
  return error.issues.map((i) => ({
    field: i.path.join('.') || 'body',
    pesan: i.code === 'invalid_type' ? pesanTipe : i.message,
  }));
}

function jalankan(skema, data, pesanTipe, ubah = (d) => d) {
  const hasil = skema.safeParse(data && typeof data === 'object' ? data : {});
  return hasil.success
    ? { ok: true, data: ubah(hasil.data) }
    : { ok: false, galat: daftarGalat(hasil.error, pesanTipe) };
}

// ---------- Daftar tagihan (query) ----------
const BATAS_PER_HALAMAN = 100;

const skemaQueryDaftar = z.object({
  status_tagihan: opsionalQuery(salahSatu(STATUS_TAGIHAN)),
  q: opsionalQuery(z.string().trim().max(100, 'Maksimal 100 karakter')),
  halaman: opsionalQuery(z.coerce.number().int('Harus bilangan bulat').min(1, 'Minimal 1')),
  per_halaman: opsionalQuery(
    z.coerce.number().int('Harus bilangan bulat').min(1, 'Minimal 1')
      .max(BATAS_PER_HALAMAN, `Maksimal ${BATAS_PER_HALAMAN}`),
  ),
});

// status_tagihan tidak dikirim = semua status
export function validasiQueryDaftarTagihan(query) {
  return jalankan(skemaQueryDaftar, query, 'Format salah', (d) => ({
    ...d,
    halaman: d.halaman ?? 1,
    per_halaman: d.per_halaman ?? 20,
  }));
}

// ---------- Membuat tagihan ----------
const skemaItem = z
  .object({
    tipe: salahSatu(TIPE_ITEM),
    layanan_id: idPositif.nullish(),
    barang_id: idPositif.nullish(),
    karyawan_id: idPositif.nullish(), // pelaksana, untuk komisi di laporan gaji
    jumlah: z.number().int('Harus bilangan bulat').min(1, 'Minimal 1').max(999, 'Maksimal 999').default(1),
    diskon: z.number().int('Harus bilangan bulat').min(0, 'Tidak boleh negatif').default(0),
  })
  .superRefine((i, ctx) => {
    if (i.tipe === 'layanan') {
      if (i.layanan_id == null) {
        ctx.addIssue({ code: 'custom', path: ['layanan_id'], message: 'Wajib diisi untuk tipe layanan' });
      }
      if (i.barang_id != null) {
        ctx.addIssue({ code: 'custom', path: ['barang_id'], message: 'Tidak boleh diisi untuk tipe layanan' });
      }
    } else {
      if (i.barang_id == null) {
        ctx.addIssue({ code: 'custom', path: ['barang_id'], message: 'Wajib diisi untuk tipe obat atau alat' });
      }
      if (i.layanan_id != null) {
        ctx.addIssue({ code: 'custom', path: ['layanan_id'], message: 'Tidak boleh diisi untuk tipe obat atau alat' });
      }
    }
  });

// Pasien ditentukan lewat booking_id ATAU hewan_id (pemilik diambil dari data hewan)
const skemaBuatTagihan = z
  .object({
    booking_id: z.string().trim().toUpperCase()
      .regex(/^CVB-[0-9]{4,}$/, 'Format booking_id tidak valid').nullish(),
    hewan_id: idPositif.nullish(),
    dokter_id: idPositif.nullish(), // kosong + ada booking = ikut dokter di booking
    items: z.array(skemaItem).min(1, 'Minimal 1 item').max(50, 'Maksimal 50 item'),
  })
  .superRefine((d, ctx) => {
    if ((d.booking_id == null) === (d.hewan_id == null)) {
      ctx.addIssue({ code: 'custom', path: ['booking_id'], message: 'Isi salah satu: booking_id atau hewan_id' });
    }
  });

export function validasiBuatTagihan(body) {
  return jalankan(skemaBuatTagihan, body, 'Wajib diisi atau tipe data salah');
}

// ---------- Ubah status ----------
const skemaUbahStatus = z.object({ status_tagihan: salahSatu(STATUS_TAGIHAN) });

export function validasiUbahStatusTagihan(body) {
  return jalankan(skemaUbahStatus, body, 'Wajib diisi atau tipe data salah');
}

// ---------- Dropdown barang dan karyawan (query) ----------
const aktifQuery = opsionalQuery(salahSatu(['true', 'false']));
const keBoolean = (aktif) => (aktif === undefined ? undefined : aktif === 'true');

const skemaQueryBarang = z.object({ aktif: aktifQuery, jenis: opsionalQuery(salahSatu(JENIS_BARANG)) });
const skemaQueryKaryawan = z.object({ aktif: aktifQuery, jabatan: opsionalQuery(salahSatu(JABATAN_KARYAWAN)) });

export function validasiQueryBarang(query) {
  return jalankan(skemaQueryBarang, query, 'Format salah', (d) => ({ ...d, aktif: keBoolean(d.aktif) }));
}

export function validasiQueryKaryawan(query) {
  return jalankan(skemaQueryKaryawan, query, 'Format salah', (d) => ({ ...d, aktif: keBoolean(d.aktif) }));
}


// ---------- Catat pembayaran (deposit atau pelunasan) ----------
const skemaPembayaran = z.object({
  jumlah: z.number().int('Harus bilangan bulat').positive('Harus lebih dari 0')
    .max(1_000_000_000_000, 'Terlalu besar'),
  metode: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(30, 'Maksimal 30 karakter').nullish(),
  ),
});

export function validasiCatatPembayaran(body) {
  return jalankan(skemaPembayaran, body, 'Wajib diisi atau tipe data salah', (d) => ({
    jumlah: d.jumlah,
    metode: d.metode ?? null,
  }));
}

// ---------- Atur diskon per item ----------
const skemaUbahDiskon = z.object({
  items: z.array(z.object({
    item_id: idPositif,
    diskon: z.number().int('Harus bilangan bulat').min(0, 'Tidak boleh negatif'),
  })).min(1, 'Minimal 1 item').max(50, 'Maksimal 50 item'),
});

export function validasiUbahDiskon(body) {
  return jalankan(skemaUbahDiskon, body, 'Wajib diisi atau tipe data salah');
}
