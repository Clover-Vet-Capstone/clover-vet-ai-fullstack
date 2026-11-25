import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { galat, GalatAplikasi } from '../utils/galat.js';

// Dipakai kalau nama pengguna tidak ada, supaya waktu respons tidak membocorkan
// nama pengguna mana yang terdaftar
const hashPalsu = bcrypt.hashSync('kata-sandi-palsu', 10);

export function buatToken(pengguna) {
  if (!process.env.JWT_RAHASIA) {
    throw new GalatAplikasi(500, 'KESALAHAN_SERVER', 'JWT_RAHASIA belum dikonfigurasi di server');
  }
  return jwt.sign(
    {
      sub: String(pengguna.id),
      nama_pengguna: pengguna.nama_pengguna,
      peran: pengguna.peran,
      karyawan_id: pengguna.karyawan_id ?? null,
    },
    process.env.JWT_RAHASIA,
    { expiresIn: process.env.JWT_BERLAKU || '8h' },
  );
}

export async function masuk(namaPengguna, kataSandi) {
  const { rows } = await pool.query(
    `SELECT id, nama_pengguna, kata_sandi_hash, peran, aktif, karyawan_id
       FROM pengguna WHERE nama_pengguna = $1`,
    [namaPengguna],
  );
  const pengguna = rows[0];
  const cocok = await bcrypt.compare(kataSandi, pengguna ? pengguna.kata_sandi_hash : hashPalsu);
  // Pesan sama untuk "nama tidak ada", "kata sandi salah", dan "akun nonaktif"
  if (!pengguna || !pengguna.aktif || !cocok) throw galat.kredensialSalah();

  const token = buatToken(pengguna);
  const { exp } = jwt.decode(token);
  return { token, peran: pengguna.peran, kedaluwarsa_pada: new Date(exp * 1000).toISOString() };
}