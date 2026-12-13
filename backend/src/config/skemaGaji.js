// Aturan gaji mengikuti FE: fee disimpan per orang (karyawan.fee), ini nilai bawaannya.
export const kategoriGaji = {
  grooming: 'grooming',
  cukur: 'cukur',
  rawatInap: 'rawat_inap',
  operasi: 'operasi',
};

// Urutan uang masuk saat pasien bayar: barang/jasa tanpa fee dulu, baru yang ada fee
export const KATEGORI_TANPA_FEE = ['Antar Jemput', 'Pakan', 'Alat Hewan', 'Obat', 'Lainnya'];
export const KATEGORI_FEE = ['Rawat Inap', 'Operasi', 'Tindakan', 'Grooming', 'Cukur'];

export const FEE_BAWAAN = {
  tindakan_persen: 0, operasi_persen: 0, ranap_persen: 5, grooming: 5000, cukur: 7500,
  reservasi: 5000, rating: 5000, khusus_nominal: 0, manajemen_persen: 5, investasi_persen: 0,
};

export const PERAN = ['dokter', 'paramedis', 'groomer', 'admin', 'khusus', 'manajemen', 'investor'];

// Peran utama ditentukan jabatan
export const PERAN_JABATAN = {
  dokter: ['dokter'],
  paramedis: ['paramedis'],
  groomer: ['groomer'],
  paramedis_groomer: ['paramedis', 'groomer'],
  frontliner: ['admin'],
  finance_marketing: ['khusus'],
  lainnya: [],
};
