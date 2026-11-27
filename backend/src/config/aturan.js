export const aturanBooking = {
  zonaWaktu: 'Asia/Jakarta',
  jamBuka: '09:00',
  slotTerakhir: '20:00',
  durasiSlotMenit: 30,
  kapasitasPerSlot: 1, // per jalur (medis dan grooming terpisah)
  batasMinimalJam: 2,
  batasMaksimalHari: 14,
};

export const daftarNilai = {
  jenisHewan: ['Kucing', 'Anjing', 'Kelinci', 'Hamster', 'Lainnya'], // beda data
  jenisKelamin: ['Jantan', 'Betina'],
  // hasil diskusi : sesuaiin fe
  statusBooking: ['menunggu', 'dikonfirmasi', 'selesai', 'dibatalkan'], // beda data
  // need discuss booking online user flow integration
  saluran: [
    'chatbot_whatsapp',
    'chatbot_web',
    'admin_whatsapp',
    'datang_langsung',
    'form_website',
  ],
};

// di fe, ini berupa input (crosscheck fe: 27/11/2026)
// Daftar ras dari dokumen DS
// perlu validasi dari ds
export const rasPerJenis = {
  Kucing: [
    'Domestic Shorthair', 'Kampung', 'Persia', 'Anggora', 'British Shorthair',
    'Maine Coon', 'Bengal', 'Ragdoll', 'Scottish Fold',
  ],
  Anjing: [
    'Golden Retriever', 'Poodle', 'Shih Tzu', 'Pomeranian', 'Siberian Husky',
    'Labrador Retriever', 'Pug', 'Chihuahua', 'Beagle', 'Lokal', 'Corgi',
  ],
  Kelinci: ['Holland Lop', 'Rex', 'Anggora', 'Lokal'],
  Hamster: ['Syrian', 'Campbell', 'Winter White', 'Roborovski'],
};

// Batas umur wajar (tahun) per jenis, dari dokumen DS
// validasi untuk apaaa
export const batasUmurTahun = { Kucing: 25, Anjing: 20, Kelinci: 12, Hamster: 4 };

// Perpindahan status yang diizinkan
// beda data
// hasil diskusi: sesuaiin fe
export const perpindahanStatus = {
  menunggu: ['dikonfirmasi', 'dibatalkan'],
  dikonfirmasi: ['selesai', 'dibatalkan'],
  selesai: [],
  dibatalkan: [],
};