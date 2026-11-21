import { skemaGaji } from '../config/skemaGaji.js';

function hitungLembur(aturan, gajiPokok, jam) {
  if (!aturan) return 0;
  if (aturan.jenis === 'proporsional') {
    return Math.round((gajiPokok * jam) / skemaGaji.pembagiJamLembur);
  }
  if (aturan.jenis === 'tetap') {
    return Math.round(aturan.perJam * jam);
  }
  return 0;
}

export function hitungGaji(karyawan, data) {
  const tarif = skemaGaji.jabatan[karyawan.jabatan] ?? {};
  const gajiPokok = karyawan.gaji_pokok;

  const feeReservasi = Math.round((tarif.feeReservasi ?? 0) * (data.jumlahReservasi ?? 0));
  const feeRatingGmaps = Math.round((tarif.feeRatingGmaps ?? 0) * (data.jumlahRatingGmaps ?? 0));
  const feeGrooming = Math.round((tarif.feeGrooming ?? 0) * (data.jumlahGrooming ?? 0));
  const feeCukur = Math.round((tarif.feeCukur ?? 0) * (data.jumlahCukur ?? 0));
  const feeRawatInap = Math.round(((tarif.persenRawatInap ?? 0) * (data.omzetRawatInap ?? 0)) / 100);
  const dasarTindakan = Math.max(0, (data.omzetDokter ?? 0) - (data.omzetDikurangi ?? 0));
  const feeTindakan = Math.round(((tarif.persenTindakan ?? 0) * dasarTindakan) / 100);
  const feeOperasi = Math.round(((tarif.persenOperasi ?? 0) * (data.omzetOperasi ?? 0)) / 100);
  const lembur = hitungLembur(tarif.lembur, gajiPokok, data.jamLembur ?? 0);

  return {
    gaji_pokok: gajiPokok,
    fee_reservasi: feeReservasi,
    fee_rating_gmaps: feeRatingGmaps,
    fee_grooming: feeGrooming,
    fee_cukur: feeCukur,
    fee_rawat_inap: feeRawatInap,
    fee_tindakan: feeTindakan,
    fee_operasi: feeOperasi,
    lembur,
    total:
      gajiPokok + feeReservasi + feeRatingGmaps + feeGrooming + feeCukur
      + feeRawatInap + feeTindakan + feeOperasi + lembur,
  };
}