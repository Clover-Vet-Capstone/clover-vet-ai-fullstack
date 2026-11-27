// Tarif gaji per jabatan. Gaji pokok (gapok) ada di tabel karyawan.
// Komponen yang tidak ada di objek sebuah jabatan berarti tidak berlaku untuk jabatan itu.
export const kategoriGaji = {
  grooming: 'grooming',
  cukur: 'cukur',
  rawatInap: 'rawat_inap',
  operasi: 'operasi',
};

export const skemaGaji = {
  // Uang lembur proporsional per jam = gapok / (30 hari x 12 jam)
  // question ? tidak ditemukan
  pembagiJamLembur: 30 * 12,

  jabatan: {
    frontliner: {
      feeReservasi: 5000, // per booking
      feeRatingGmaps: 5000, // per rating
      lembur: { jenis: 'proporsional' },
    },
    groomer: {
      feeGrooming: 5000, // per grooming
      feeCukur: 7500, // per cukur
      lembur: { jenis: 'proporsional' },
    },
    paramedis: {
      persenRawatInap: 5, // % dari omzet rawat inap bulan itu
      lembur: { jenis: 'tetap', perJam: 13000 },
    },
    paramedis_groomer: {
      feeGrooming: 5000,
      feeCukur: 7500,
      persenRawatInap: 5,
      lembur: { jenis: 'tetap', perJam: 13000 }, // beda data 
    },
    dokter: {
      // beda data 
      persenTindakan: 5, // % dari omzet dokter, dikurangi makanan, operasi, alat, grooming, cukur
      persenOperasi: 10, // % dari omzet operasi dokter
      lembur: { jenis: 'proporsional' },
    },
    finance_marketing: {}, // hanya gapok
  },
};