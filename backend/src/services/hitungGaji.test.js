import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungLaporan, infoPeriode } from './hitungGaji.js';

const orang = (id, jabatan, lain = {}) => ({
  id, nama: `K${id}`, jabatan, dokter_id: null, gaji_pokok: 1000000, uang_mesh: 0,
  lembur_per_jam: 20000, peran_tambahan: [], fee: {}, ...lain,
});
const hitung = (karyawan, { tagihan = [], isian = [], laba = 0, dana = 0 } = {}) => hitungLaporan({
  periode: infoPeriode('2026-11'),
  pengaturan: { laba_bersih: laba, dana_pengembangan: dana },
  karyawan, tagihan, penyesuaian: new Map(isian),
});

test('periode 26 sampai 25, dibayar tanggal 1 dan 15 bulan berikutnya', () => {
  const p = infoPeriode('2026-01');
  assert.deepEqual([p.awal, p.akhir, p.tanggal_bayar_1, p.tanggal_bayar_15],
    ['2025-12-26', '2026-01-25', '2026-02-01', '2026-02-15']);
});

test('admin: lembur, reservasi, rating, bonus, potongan', () => {
  const { karyawan: [k] } = hitung([orang(1, 'frontliner')], {
    isian: [[1, { jam_lembur: 2, jumlah_reservasi: 3, jumlah_rating: 1, bonus: 50000, potongan: 10000 }]],
  });
  assert.equal(k.total_tanggal_1, 1000000 + 40000 + 50000 - 10000);
  assert.equal(k.total_tanggal_15, 15000 + 5000);
  assert.equal(k.total, k.total_tanggal_1 + k.total_tanggal_15);
});

test('manajemen dan dividen investor', () => {
  const { karyawan: [k] } = hitung(
    [orang(1, 'dokter', { peran_tambahan: ['manajemen', 'investor'], fee: { investasi_persen: 60 } })],
    { laba: 10000000, dana: 500000 },
  );
  assert.equal(k.tanggal15.find((x) => x.label === 'Fee Manajemen').jumlah, 500000);
  assert.equal(k.tanggal1.find((x) => x.label === 'Dividen Investor').jumlah, 5400000);
});

test('DP masuk ke obat dulu, fee hanya dari uang di dalam periode', () => {
  const tagihan = [{
    no_tagihan: 'INV-1', dokter_id: 7, pasien: 'Mochi',
    items: [
      { nama: 'Periksa', kategori: 'Tindakan', qty: 1, gelombang: 1, subtotal: 100000 },
      { nama: 'Obat', kategori: 'Obat', qty: 1, gelombang: 1, subtotal: 50000 },
    ],
    riwayat_bayar: [{ jumlah: 80000, pajak: 0, tanggal: '2026-11-25' }, { jumlah: 70000, pajak: 0, tanggal: '2026-11-26' }],
  }];
  const hasil = hitung([orang(1, 'dokter', { dokter_id: 7, fee: { tindakan_persen: 10 } })], { tagihan });
  assert.equal(hasil.karyawan[0].total_tanggal_15, 3000);
  assert.equal(hasil.ringkasan.uang_masuk, 80000);
});
