import { pool } from '../db/pool.js';
import { aturanBooking } from '../config/aturan.js';
import { galat } from '../utils/galat.js';
import {
  jamKeMenit, menitKeJam, tanggalHariIni, tambahHari, waktuSlot,
} from '../utils/waktu.js';

// ["09:00", "09:30", ..., "20:00"]
export function buatDaftarSlot() {
  const daftar = [];
  const akhir = jamKeMenit(aturanBooking.slotTerakhir);
  for (let m = jamKeMenit(aturanBooking.jamBuka); m <= akhir; m += aturanBooking.durasiSlotMenit) {
    daftar.push(menitKeJam(m));
  }
  return daftar;
}

// Mengembalikan teks alasan kalau tanggal di luar rentang, atau null kalau boleh
export function cekRentangTanggal(tanggal, sekarang = new Date()) {
  const hariIni = tanggalHariIni(sekarang);
  if (tanggal < hariIni) return 'Tanggal sudah lewat';
  if (tanggal > tambahHari(hariIni, aturanBooking.batasMaksimalHari)) {
    return `Maksimal ${aturanBooking.batasMaksimalHari} hari ke depan`;
  }
  return null;
}

// terisi: { "10:30": 1 } = jumlah booking aktif per jam pada jalur layanan itu
// tanpaKapasitas: true untuk layanan berjalur kosong (kapasitas tidak dicek)
export function hitungSlot({ tanggal, terisi = {}, tanpaKapasitas = false, sekarang = new Date() }) {
  const batasPalingAwal = sekarang.getTime() + aturanBooking.batasMinimalJam * 3600 * 1000;
  return buatDaftarSlot().map((jam) => {
    const cukupWaktu = waktuSlot(tanggal, jam).getTime() >= batasPalingAwal;
    const adaKapasitas = tanpaKapasitas || (terisi[jam] ?? 0) < aturanBooking.kapasitasPerSlot;
    return { time: jam, available: cukupWaktu && adaKapasitas };
  });
}

export async function ambilKetersediaan(kodeLayanan, tanggal, sekarang = new Date()) {
  const { rows: layanan } = await pool.query(
    'SELECT id, kode, jalur, aktif FROM layanan WHERE kode = $1',
    [kodeLayanan],
  );
  if (layanan.length === 0 || !layanan[0].aktif) {
    throw galat.dataTidakValid([{ field: 'service', pesan: 'Layanan tidak dikenal atau tidak aktif' }]);
  }

  const alasan = cekRentangTanggal(tanggal, sekarang);
  if (alasan) throw galat.dataTidakValid([{ field: 'date', pesan: alasan }]);

  const jalur = layanan[0].jalur;
  let terisi = {};
  if (jalur) {
    const { rows } = await pool.query(
      `SELECT left(b.jam_kedatangan::text, 5) AS jam, COUNT(*)::int AS jumlah
         FROM booking b
         JOIN layanan l ON l.id = b.layanan_id
        WHERE b.tanggal_kedatangan = $1
          AND b.status_booking <> 'dibatalkan'
          AND l.jalur = $2
        GROUP BY 1`,
      [tanggal, jalur],
    );
    terisi = Object.fromEntries(rows.map((r) => [r.jam, r.jumlah]));
  }

  return {
    date: tanggal,
    service: kodeLayanan,
    slots: hitungSlot({ tanggal, terisi, tanpaKapasitas: !jalur, sekarang }),
  };
}

// Pemeriksaan jadwal untuk membuat booking. Mengembalikan daftar masalah ([] kalau aman).
// lewatiBatasWaktu: true untuk admin (batas minimal 2 jam dan maksimal 14 hari tidak berlaku)
export function cekJadwal({ tanggal, jam, sekarang = new Date(), lewatiBatasWaktu = false }) {
  const masalah = [];
  const jamValid = buatDaftarSlot().includes(jam);
  if (!jamValid) {
    masalah.push({
      field: 'jam_kedatangan',
      pesan: 'Jam di luar jam operasional atau bukan kelipatan 30 menit',
    });
  }
  if (!lewatiBatasWaktu) {
    const alasan = cekRentangTanggal(tanggal, sekarang);
    if (alasan) {
      masalah.push({ field: 'tanggal_kedatangan', pesan: alasan });
    } else if (
      jamValid
      && waktuSlot(tanggal, jam).getTime()
        < sekarang.getTime() + aturanBooking.batasMinimalJam * 3600 * 1000
    ) {
      masalah.push({
        field: 'jam_kedatangan',
        pesan: `Minimal ${aturanBooking.batasMinimalJam} jam sebelum kedatangan`,
      });
    }
  }
  return masalah;
}