import { hitungGaji } from './hitungGaji.js';
import {
  ambilJamLembur,
  ambilJumlahGroomingCukur,
  ambilOmzetRawatInap,
  ambilJumlahReservasi,
  ambilJumlahRatingGmaps,
  ambilOmzetDokter,
} from './dataGaji.js';

// Mengubah daftar baris menjadi peta id -> baris, supaya gampang dicari per karyawan
const petaById = (baris) => new Map(baris.map((b) => [b.id, b]));

// Gaji semua karyawan aktif untuk satu bulan ('YYYY-MM')
export async function hitungGajiBulanan(bulan) {
  const [lembur, groomingCukur, rawatInap, reservasi, rating, dokter] = await Promise.all([
    ambilJamLembur(bulan),
    ambilJumlahGroomingCukur(bulan),
    ambilOmzetRawatInap(bulan),
    ambilJumlahReservasi(bulan),
    ambilJumlahRatingGmaps(bulan),
    ambilOmzetDokter(bulan),
  ]);

  const mGroomingCukur = petaById(groomingCukur);
  const mRawatInap = petaById(rawatInap);
  const mReservasi = petaById(reservasi);
  const mRating = petaById(rating);
  const mDokter = petaById(dokter);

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
    return { karyawan_id: k.id, nama: k.nama, jabatan: k.jabatan, ...rincian };
  });
}