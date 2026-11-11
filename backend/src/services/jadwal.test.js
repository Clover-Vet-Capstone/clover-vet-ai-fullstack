import test from 'node:test';
import assert from 'node:assert/strict';
import { cekJadwal } from './ketersediaan.js';

const sekarang = new Date('2026-12-10T03:00:00Z'); // 10 Des 2026, 10:00 WIB
const bidang = (masalah) => masalah.map((m) => m.field);

test('jadwal valid: tidak ada masalah', () => {
  assert.deepEqual(cekJadwal({ tanggal: '2026-12-12', jam: '14:00', sekarang }), []);
});

test('jam bukan kelipatan 30 menit atau di luar jam operasional', () => {
  for (const jam of ['14:15', '21:00', '08:30']) {
    assert.deepEqual(bidang(cekJadwal({ tanggal: '2026-12-12', jam, sekarang })), ['jam_kedatangan']);
  }
});

test('tanggal sudah lewat atau lebih dari 14 hari', () => {
  assert.deepEqual(bidang(cekJadwal({ tanggal: '2026-12-09', jam: '14:00', sekarang })), ['tanggal_kedatangan']);
  assert.deepEqual(bidang(cekJadwal({ tanggal: '2026-12-25', jam: '14:00', sekarang })), ['tanggal_kedatangan']);
});

test('hari ini: kurang dari 2 jam lagi ditolak, tepat 2 jam boleh', () => {
  assert.deepEqual(bidang(cekJadwal({ tanggal: '2026-12-10', jam: '11:30', sekarang })), ['jam_kedatangan']);
  assert.deepEqual(cekJadwal({ tanggal: '2026-12-10', jam: '12:00', sekarang }), []);
});

test('admin boleh melewati batas waktu', () => {
  const opsi = { sekarang, lewatiBatasWaktu: true };
  assert.deepEqual(cekJadwal({ tanggal: '2026-12-10', jam: '10:30', ...opsi }), []);
  assert.deepEqual(cekJadwal({ tanggal: '2027-02-01', jam: '10:30', ...opsi }), []);
});