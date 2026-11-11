import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { verifikasiToken, wajibPeran } from './autentikasi.js';

process.env.JWT_RAHASIA = 'rahasia-untuk-tes';

const buatToken = (opsi = {}, rahasia = process.env.JWT_RAHASIA) =>
  jwt.sign({ sub: '1', nama_pengguna: 'uji', peran: 'admin' }, rahasia, opsi);

function jalankan(header) {
  const req = { get: () => header };
  let hasil;
  verifikasiToken(req, {}, (err) => { hasil = err ?? 'lanjut'; });
  return { hasil, req };
}

test('token valid: diteruskan dan data pengguna terisi', () => {
  const { hasil, req } = jalankan(`Bearer ${buatToken()}`);
  assert.equal(hasil, 'lanjut');
  assert.equal(req.pengguna.peran, 'admin');
  assert.equal(req.pengguna.nama_pengguna, 'uji');
});

test('tanpa header: 401', () => {
  const { hasil } = jalankan(undefined);
  assert.equal(hasil.status, 401);
  assert.equal(hasil.kode, 'TOKEN_TIDAK_VALID');
});

test('bukan skema Bearer: 401', () => {
  assert.equal(jalankan(`Basic ${buatToken()}`).hasil.status, 401);
});

test('token dari rahasia lain: 401', () => {
  assert.equal(jalankan(`Bearer ${buatToken({}, 'rahasia-lain')}`).hasil.status, 401);
});

test('token kedaluwarsa: 401', () => {
  assert.equal(jalankan(`Bearer ${buatToken({ expiresIn: -10 })}`).hasil.status, 401);
});

test('peran tidak berhak: 403', () => {
  let hasil;
  wajibPeran('superadmin')({ pengguna: { peran: 'admin' } }, {}, (err) => { hasil = err ?? 'lanjut'; });
  assert.equal(hasil.status, 403);
  assert.equal(hasil.kode, 'AKSES_DITOLAK');
});

test('peran berhak: diteruskan', () => {
  let hasil;
  wajibPeran('superadmin', 'admin')({ pengguna: { peran: 'superadmin' } }, {}, (err) => { hasil = err ?? 'lanjut'; });
  assert.equal(hasil, 'lanjut');
});