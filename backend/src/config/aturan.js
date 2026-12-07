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
  jenisHewan: ['Kucing', 'Anjing', 'Kelinci', 'Hamster', 'Lainnya'],
  jenisKelamin: ['Jantan', 'Betina'],
  statusBooking: ['menunggu', 'dikonfirmasi', 'selesai', 'dibatalkan'],
  saluran: [
    'chatbot_whatsapp',
    'chatbot_web',
    'admin_whatsapp',
    'datang_langsung',
    'form_website',
  ],
};

// Daftar ras dari dokumen DS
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

// Perpindahan status yang diizinkan
export const perpindahanStatus = {
  menunggu: ['dikonfirmasi', 'dibatalkan'],
  dikonfirmasi: ['selesai', 'dibatalkan'],
  selesai: [],
  dibatalkan: [],
};