import { pool } from '../db/pool.js';
import { galat } from '../utils/galat.js';
import { hitungGaji } from './hitungGaji.js';
import {
  ambilJamLembur,
  ambilJumlahGroomingCukur,
  ambilOmzetRawatInap,
  ambilJumlahReservasi,
  ambilJumlahRatingGmaps,
  ambilOmzetDokter,
  ambilRingkasanKasus,
  ambilDetailKasus,
} from './dataGaji.js';
import { daftarLembur } from './inputGaji.js';

// Mengubah daftar baris menjadi peta id -> baris, supaya gampang dicari per karyawan
const petaById = (baris) => new Map(baris.map((b) => [b.id, b]));

// Gaji semua karyawan aktif untuk satu bulan ('YYYY-MM').
// komisi_bonus = semua yang di atas gaji pokok (fee + lembur), jadi
// gaji_pokok + komisi_bonus = total.
export async function hitungGajiBulanan(bulan) {
  const [lembur, groomingCukur, rawatInap, reservasi, rating, dokter, kasus] = await Promise.all([
    ambilJamLembur(bulan),
    ambilJumlahGroomingCukur(bulan),
    ambilOmzetRawatInap(bulan),
    ambilJumlahReservasi(bulan),
    ambilJumlahRatingGmaps(bulan),
    ambilOmzetDokter(bulan),
    ambilRingkasanKasus(bulan),
  ]);

  const mGroomingCukur = petaById(groomingCukur);
  const mRawatInap = petaById(rawatInap);
  const mReservasi = petaById(reservasi);
  const mRating = petaById(rating);
  const mDokter = petaById(dokter);
  const mKasus = petaById(kasus);

  // `lembur` jadi dasar daftar karyawan: isinya id, nama, jabatan, gaji pokok, dan jam lembur
  return lembur.map((k) => {
    const rincian = hitungGaji(
      { jabatan: k.jabatan, gaji_pokok: k.gaji_pokok },
      {
        jamLembur: k.jam_lembur,
        jumlahGrooming: mGroomingCukur.get(k.id)?.jumlah_grooming,
        jumlahCukur: mGroomingCukur.get(k.id)?.jumlah_cukur,
        omzetRawatInap: mRawatInap.get(k.id)?.omzet_rawat_inap,
        jumlahReservasi: mReservasi.get(k.id)?.jumlah_reservasi,
        jumlahRatingGmaps: mRating.get(k.id)?.jumlah_rating_gmaps,
        omzetDokter: mDokter.get(k.id)?.omzet_dokter,
        omzetDikurangi: mDokter.get(k.id)?.omzet_dikurangi,
        omzetOperasi: mDokter.get(k.id)?.omzet_operasi,
      },
    );
    return {
      karyawan_id: k.id,
      nama: k.nama,
      jabatan: k.jabatan,
      jam_lembur: k.jam_lembur,
      total_kasus: mKasus.get(k.id)?.total_kasus ?? 0,
      total_omzet: mKasus.get(k.id)?.total_omzet ?? 0,
      ...rincian,
      komisi_bonus: rincian.total - rincian.gaji_pokok,
    };
  });
}

// Detail satu karyawan: rincian gaji, daftar lembur, dan daftar kasus (satu baris per tagihan)
export async function detailGaji(karyawanId, bulan) {
  const semua = await hitungGajiBulanan(bulan); // sekaligus memeriksa format bulan
  const ringkasan = semua.find((k) => k.karyawan_id === karyawanId);
  if (!ringkasan) throw galat.tidakDitemukan('Karyawan tidak ditemukan atau tidak aktif');

  const { rows } = await pool.query('SELECT dokter_id FROM karyawan WHERE id = $1', [karyawanId]);
  const [kasus, lembur] = await Promise.all([
    ambilDetailKasus(karyawanId, ringkasan.jabatan, rows[0].dokter_id, bulan),
    daftarLembur({ bulan, karyawan_id: karyawanId }),
  ]);

  return { bulan, ...ringkasan, daftar_lembur: lembur.data, kasus };
}
