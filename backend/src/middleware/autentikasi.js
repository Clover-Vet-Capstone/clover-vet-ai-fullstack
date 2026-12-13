import jwt from 'jsonwebtoken';
import { galat, GalatAplikasi } from '../utils/galat.js';
import { pool } from '../db/pool.js';

async function akunAktif(id) {
  const { rows } = await pool.query('SELECT 1 FROM pengguna WHERE id = $1 AND aktif', [id]);
  return rows.length > 0;
}

export const buatVerifikasiToken = (cekAktif) => async (req, res, next) => {
  const rahasia = process.env.JWT_RAHASIA;
  if (!rahasia) {
    return next(new GalatAplikasi(500, 'KESALAHAN_SERVER', 'JWT_RAHASIA belum dikonfigurasi di server'));
  }
  const [skema, token] = (req.get('Authorization') || '').split(' ');
  if (skema !== 'Bearer' || !token) return next(galat.tokenTidakValid());
  try {
    const isi = jwt.verify(token, rahasia, { algorithms: ['HS256'] });
    req.pengguna = {
      id: isi.sub,
      nama_pengguna: isi.nama_pengguna,
      peran: isi.peran,
      karyawan_id: isi.karyawan_id ?? null,
    };
  } catch {
    return next(galat.tokenTidakValid());
  }
  try {
    if (!(await cekAktif(req.pengguna.id))) return next(galat.tokenTidakValid());
  } catch (err) {
    return next(err);
  }
  return next();
};

export const verifikasiToken = buatVerifikasiToken(akunAktif);

// Contoh pemakaian: wajibPeran('superadmin') hanya meloloskan superadmin
export const wajibPeran = (...peranDiizinkan) => (req, res, next) =>
  (peranDiizinkan.includes(req.pengguna?.peran) ? next() : next(galat.aksesDitolak()));

// Paket akses siap pakai (token valid + peran yang diizinkan)
// Operasional klinik: pasien, booking, tagihan, chat, layanan
export const aksesOperasional = [verifikasiToken, wajibPeran('superadmin', 'dokter', 'admin')];
// Klinis: rekam medis
export const aksesKlinis = [verifikasiToken, wajibPeran('superadmin', 'dokter')];