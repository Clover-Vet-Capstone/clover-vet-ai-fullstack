import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validasiQueryDaftarTagihan, validasiBuatTagihan, validasiUbahStatusTagihan,
  validasiQueryBarang, validasiQueryKaryawan,
} from './inputTagihan.js';

const itemLayanan = { tipe: 'layanan', layanan_id: 1 };
const itemObat = { tipe: 'obat', barang_id: 2, jumlah: 2 };

test('daftar tagihan: tanpa parameter memakai nilai bawaan dan semua status', () => {
  const hasil = validasiQueryDaftarTagihan({});
  assert.equal(hasil.ok, true);
  assert.equal(hasil.data.halaman, 1);
  assert.equal(hasil.data.per_halaman, 20);
  assert.equal(hasil.data.status_tagihan, undefined);
});

test('daftar tagihan: status salah dan per_halaman terlalu besar ditolak', () => {
  const hasil = validasiQueryDaftarTagihan({ status_tagihan: 'lunas', per_halaman: '500' });
  assert.equal(hasil.ok, false);
  assert.deepEqual(hasil.galat.map((g) => g.field).sort(), ['per_halaman', 'status_tagihan']);
});

test('buat tagihan: lewat hewan_id, jumlah bawaan 1', () => {
  const hasil = validasiBuatTagihan({ hewan_id: 5, dokter_id: 1, items: [itemLayanan, itemObat] });
  assert.equal(hasil.ok, true);
  assert.equal(hasil.data.items[0].jumlah, 1);
  assert.equal(hasil.data.items[1].jumlah, 2);
});

test('buat tagihan: lewat booking_id, huruf kecil dinormalkan', () => {
  const hasil = validasiBuatTagihan({ booking_id: 'cvb-0007', items: [itemLayanan] });
  assert.equal(hasil.ok, true);
  assert.equal(hasil.data.booking_id, 'CVB-0007');
});

test('buat tagihan: booking_id dan hewan_id sama-sama kosong atau sama-sama diisi ditolak', () => {
  assert.equal(validasiBuatTagihan({ items: [itemLayanan] }).ok, false);
  assert.equal(
    validasiBuatTagihan({ booking_id: 'CVB-0007', hewan_id: 5, items: [itemLayanan] }).ok,
    false,
  );
});

test('buat tagihan: item tanpa id yang sesuai tipenya ditolak', () => {
  const hasil = validasiBuatTagihan({
    hewan_id: 5,
    items: [{ tipe: 'layanan' }, { tipe: 'obat', layanan_id: 1 }],
  });
  assert.equal(hasil.ok, false);
  const fields = hasil.galat.map((g) => g.field);
  assert.ok(fields.includes('items.0.layanan_id'));
  assert.ok(fields.includes('items.1.barang_id'));
});

test('buat tagihan: items kosong, jumlah 0, dan tipe salah ditolak', () => {
  assert.equal(validasiBuatTagihan({ hewan_id: 5, items: [] }).ok, false);
  assert.equal(validasiBuatTagihan({ hewan_id: 5, items: [{ ...itemLayanan, jumlah: 0 }] }).ok, false);
  assert.equal(validasiBuatTagihan({ hewan_id: 5, items: [{ tipe: 'mainan', barang_id: 1 }] }).ok, false);
});

test('buat tagihan: item makanan diterima lewat barang_id', () => {
  const hasil = validasiBuatTagihan({ hewan_id: 5, items: [{ tipe: 'makanan', barang_id: 1 }] });
  assert.equal(hasil.ok, true);
});

test('dropdown barang: filter jenis makanan diterima', () => {
  assert.equal(validasiQueryBarang({ jenis: 'makanan' }).ok, true);
});

test('buat tagihan: body bukan objek ditolak tanpa error', () => {
  assert.equal(validasiBuatTagihan(null).ok, false);
  assert.equal(validasiBuatTagihan('teks').ok, false);
});

test('ubah status tagihan: hanya dua status yang dikenal', () => {
  assert.equal(validasiUbahStatusTagihan({ status_tagihan: 'sudah_dibayar' }).ok, true);
  assert.equal(validasiUbahStatusTagihan({ status_tagihan: 'lunas' }).ok, false);
  assert.equal(validasiUbahStatusTagihan({}).ok, false);
});

test('dropdown barang dan karyawan: aktif menjadi boolean, filter salah ditolak', () => {
  assert.equal(validasiQueryBarang({ aktif: 'true', jenis: 'obat' }).data.aktif, true);
  assert.equal(validasiQueryBarang({}).data.aktif, undefined);
  assert.equal(validasiQueryBarang({ jenis: 'mainan' }).ok, false);
  assert.equal(validasiQueryKaryawan({ jabatan: 'groomer', aktif: 'false' }).data.aktif, false);
  assert.equal(validasiQueryKaryawan({ jabatan: 'satpam' }).ok, false);
});