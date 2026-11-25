import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validasiBuatPasien, validasiUbahPasien, validasiQueryPasien, bakukanRas,
} from './inputPasien.js';

const dasar = { nama_owner: 'Siti Aminah', no_hp: '+62 812-3456-7001', nama_hewan: 'Luna', jenis_hewan: 'kucing' };

test('buat pasien: data dibakukan (no HP, huruf besar kecil, ras)', () => {
  const hasil = validasiBuatPasien({ ...dasar, ras_hewan: 'persia', jenis_kelamin: 'betina' });
  assert.equal(hasil.ok, true);
  assert.equal(hasil.data.no_hp, '081234567001');
  assert.equal(hasil.data.jenis_hewan, 'Kucing');
  assert.equal(hasil.data.ras_hewan, 'Persia');
  assert.equal(hasil.data.jenis_kelamin, 'Betina');
  assert.equal(hasil.data.alamat, null);
});

test('buat pasien: ras tidak sesuai jenis ditolak, jenis Lainnya bebas', () => {
  const salah = validasiBuatPasien({ ...dasar, ras_hewan: 'Poodle' });
  assert.equal(salah.ok, false);
  assert.equal(salah.galat[0].field, 'ras_hewan');
  const bebas = validasiBuatPasien({ ...dasar, jenis_hewan: 'Lainnya', ras_hewan: 'Musang' });
  assert.equal(bebas.ok, true);
});

test('buat pasien: field wajib hilang dan HP salah dilaporkan semua', () => {
  const hasil = validasiBuatPasien({ nama_owner: 'Andi', no_hp: '123' });
  assert.equal(hasil.ok, false);
  assert.deepEqual(hasil.galat.map((g) => g.field).sort(), ['jenis_hewan', 'nama_hewan', 'no_hp']);
});

test('ubah pasien: hanya field yang dikirim ikut, teks kosong jadi null', () => {
  const hasil = validasiUbahPasien({ warna_bulu: 'Putih', alamat: '  ' });
  assert.equal(hasil.ok, true);
  assert.deepEqual(hasil.data, { warna_bulu: 'Putih', alamat: null });
});

test('ubah pasien: body kosong ditolak, field wajib tidak boleh dikosongkan', () => {
  assert.equal(validasiUbahPasien({}).ok, false);
  assert.equal(validasiUbahPasien({ nama_hewan: null }).ok, false);
  assert.equal(validasiUbahPasien({ nama_hewan: '   ' }).ok, false);
});

test('ubah pasien: no HP dinormalkan', () => {
  assert.equal(validasiUbahPasien({ no_hp: '6281234567001' }).data.no_hp, '081234567001');
});

test('bakukanRas: cocok, tidak cocok, kosong', () => {
  assert.deepEqual(bakukanRas('Kucing', 'persia'), { ras: 'Persia' });
  assert.ok(bakukanRas('Kucing', 'Poodle').galat);
  assert.deepEqual(bakukanRas('Kucing', null), { ras: null });
});

test('query pasien: bawaan dan batas per_halaman', () => {
  const hasil = validasiQueryPasien({});
  assert.equal(hasil.data.halaman, 1);
  assert.equal(hasil.data.per_halaman, 20);
  assert.equal(validasiQueryPasien({ per_halaman: '500' }).ok, false);
  assert.equal(validasiQueryPasien({ jenis_hewan: 'anjing' }).data.jenis_hewan, 'Anjing');
});
