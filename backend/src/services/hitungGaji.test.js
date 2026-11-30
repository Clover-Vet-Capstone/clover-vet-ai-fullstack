import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungGaji } from './hitungGaji.js';

test('finance_marketing: total sama dengan gaji pokok', () => {
  const hasil = hitungGaji({ jabatan: 'finance_marketing', gaji_pokok: 4000000 }, {});
  assert.equal(hasil.total, 4000000);
});

test('frontliner: gapok ditambah fee reservasi dan fee rating', () => {
  const hasil = hitungGaji(
    { jabatan: 'frontliner', gaji_pokok: 3000000 },
    { jumlahReservasi: 10, jumlahRatingGmaps: 4 },
  );
  assert.equal(hasil.fee_reservasi, 50000);   // 10 x 5.000
  assert.equal(hasil.fee_rating_gmaps, 20000); // 4 x 5.000
  assert.equal(hasil.total, 3070000);
});

test('groomer: tidak dapat fee reservasi walau datanya ada', () => {
  const hasil = hitungGaji(
    { jabatan: 'groomer', gaji_pokok: 3000000 },
    { jumlahReservasi: 10 },
  );
  assert.equal(hasil.fee_reservasi, 0);
  assert.equal(hasil.total, 3000000);
});

test('frontliner: lembur 6 jam = gapok / 360 x 6', () => {
  const hasil = hitungGaji(
    { jabatan: 'frontliner', gaji_pokok: 3000000 },
    { jamLembur: 6 },
  );
  assert.equal(hasil.lembur, 50000); // 3.000.000 / 360 = 8.333,33 per jam, x 6 jam
  assert.equal(hasil.total, 3050000);
});

test('finance_marketing: tidak dapat lembur walau ada jam lembur', () => {
  const hasil = hitungGaji(
    { jabatan: 'finance_marketing', gaji_pokok: 4000000 },
    { jamLembur: 5 },
  );
  assert.equal(hasil.lembur, 0);
  assert.equal(hasil.total, 4000000);
});

test('paramedis: lembur 2 jam = 2 x 13.000, tidak tergantung gapok', () => {
  const hasil = hitungGaji(
    { jabatan: 'paramedis', gaji_pokok: 3000000 },
    { jamLembur: 2 },
  );
  assert.equal(hasil.lembur, 26000);
  assert.equal(hasil.total, 3026000);
});

test('paramedis_groomer: lembur tetap yang sama dengan paramedis', () => {
  const hasil = hitungGaji(
    { jabatan: 'paramedis_groomer', gaji_pokok: 2000000 },
    { jamLembur: 3 },
  );
  assert.equal(hasil.lembur, 39000);
});

test('groomer: fee grooming dan cukur', () => {
  const hasil = hitungGaji(
    { jabatan: 'groomer', gaji_pokok: 2500000 },
    { jumlahGrooming: 20, jumlahCukur: 8 },
  );
  assert.equal(hasil.fee_grooming, 100000); // 20 x 5.000
  assert.equal(hasil.fee_cukur, 60000);     // 8 x 7.500
  assert.equal(hasil.total, 2660000);
});

test('frontliner: tidak dapat fee grooming walau datanya ada', () => {
  const hasil = hitungGaji(
    { jabatan: 'frontliner', gaji_pokok: 3000000 },
    { jumlahGrooming: 20, jumlahCukur: 8 },
  );
  assert.equal(hasil.fee_grooming, 0);
  assert.equal(hasil.fee_cukur, 0);
  assert.equal(hasil.total, 3000000);
});

test('paramedis: fee rawat inap 5% dari omzet, plus lembur', () => {
  const hasil = hitungGaji(
    { jabatan: 'paramedis', gaji_pokok: 3000000 },
    { omzetRawatInap: 10000000, jamLembur: 2 },
  );
  assert.equal(hasil.fee_rawat_inap, 500000); // 5% x 10.000.000
  assert.equal(hasil.lembur, 26000);
  assert.equal(hasil.total, 3526000);
});

test('paramedis_groomer: fee grooming, cukur, dan rawat inap', () => {
  const hasil = hitungGaji(
    { jabatan: 'paramedis_groomer', gaji_pokok: 2000000 },
    { jumlahGrooming: 10, jumlahCukur: 4, omzetRawatInap: 4000000 },
  );
  assert.equal(hasil.fee_grooming, 50000);
  assert.equal(hasil.fee_cukur, 30000);
  assert.equal(hasil.fee_rawat_inap, 200000);
  assert.equal(hasil.total, 2280000);
});

test('dokter: fee tindakan, fee operasi, dan lembur', () => {
  const hasil = hitungGaji(
    { jabatan: 'dokter', gaji_pokok: 6000000 },
    { omzetDokter: 20000000, omzetDikurangi: 5000000, omzetOperasi: 4000000, jamLembur: 6 },
  );
  assert.equal(hasil.fee_tindakan, 750000); // 5% x (20.000.000 - 5.000.000)
  assert.equal(hasil.fee_operasi, 400000);  // 10% x 4.000.000
  assert.equal(hasil.lembur, 100000);       // 6.000.000 / 360 x 6
  assert.equal(hasil.total, 7250000);
});

test('frontliner: tidak dapat fee dokter walau datanya ada', () => {
  const hasil = hitungGaji(
    { jabatan: 'frontliner', gaji_pokok: 3000000 },
    { omzetDokter: 20000000, omzetDikurangi: 5000000, omzetOperasi: 4000000 },
  );
  assert.equal(hasil.fee_tindakan, 0);
  assert.equal(hasil.fee_operasi, 0);
  assert.equal(hasil.total, 3000000);
});