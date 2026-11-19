// Data masih dummy
// Nama field ngikut modul AI clovervet_ai
// Endpoint juga masih konfirmasi ke AE & BE

import { resolvePath } from "react-router-dom"

export const PENGIRIM = {
    pelanggan: 'Pelanggan',
    ai: 'AI',
    admin: 'Admin',
    sistem: 'Sistem',
}

export const ALASAN_HANDOVER = {
    darurat: 'Darurat',
    minta_admin: 'Minta bicara dengan admin',
    tidak_dipahami: 'AI tidak memahami pesan',
    ubah_booking_lama: 'Ingin ubah booking lama',
    duplikat_booking: 'Booking ganda',
    data_ditolak_backend: 'Data booking ditolak sistem',
    backend_tidak_tersedia: 'Sistem booking tidak tersedia',
    layanan_ditolak_backend: 'Layanan tidak bisa dibooking',
    diambil_admin: 'Diambil alih admin',
}

export function labelAlasan(reason) {
    if (!reason) return '-'
    if (ALASAN_HANDOVER[reason]) return ALASAN_HANDOVER[reason]
    if (reason.starstWith('keperluan_')) return 'Keperluan perlu dibantu admin'
    return reason
}

export const SAMARKAN_NO_HP = false

export function tampilNoHp(noHP) {
    if (!SAMARKAN_NO_HP || !noHP) return noHP
    return noHP.slice(0, 4) + '****' + noHP.slice(-3)
}

function menitLalu(menit) {
    return new Date(Date.now() - menit * 60 * 1000).toISOString()
}

let urutanPesan = 1000
function idPesan() {
    urutanPesan += 1
    return 'M' + urutanPesan
}

// DUMMY
let percakapanList = [
    {
        id: 'S1',
        channel: 'whatsapp',
        nama: 'Rina',
        no_hp: '08123456789',
        handover: true,
        reason: 'darurat',
        belum_dibaca: 2,
        pesan: [
            { id: 'M1', pengirim: 'pelanggan', teks: 'Kak tolong kucing saya muntah muntah dari pagi', waktu: menitLalu(6) },
            { id: 'M2', pengirim: 'ai', teks: 'Kondisi ini perlu penanganan segera, Kak. Silakan langsung datang ke klinik atau hubungi admin. Pesan Kakak sudah kami tandai darurat untuk admin.', waktu: menitLalu(6) },
        ],
    },
    {
        id: 'S2',
        channel: 'whatsapp',
        nama: 'Luna',
        no_hp: '08987654321',
        handover: true,
        reason: 'minta_admin',
        belum_dibaca: 1,
        pesan: [
            { id: 'M3', pengirim: 'pelanggan', teks: 'Mau ngobrol sama admin', waktu: menitLalu(40) },
            { id: 'M4', pengirim: 'ai', teks: 'Baik kak. Percakapan sudah kami teruskan ke admin', waktu: menitLalu(40) },
        ],
    },
    {
        id: 'S3',
        channel: 'whatsapp',
        nama: 'Udin',
        no_hp: '0822446688',
        handover: false,
        reason: null,
        belum_dibaca: 2,
        pesan: [
            { id: 'M18', pengirim: 'pelanggan', teks: 'grooming kucing berapa kak?', waktu: menitLalu(200) },
            { id: 'M19', pengirim: 'ai', teks: 'Grooming kucing sehat mulai Rp 55.000, Kak. Mau sekalian dibuatkan jadwal?', waktu: menitLalu(200) },
        ],
    },
]

function respon(data) {
    return new Promise((resolve) => {
        setTimeout(() => resolve(structuredClone(data)), 200)
    })
}

function ringkas(p) {
    const terakhir = [...p.pesan].reverse().find((m) => m.pengirim !== 'sistem') || p.pesan[p.pesan.length - 1]
    return {
        id: p.id,
        channel: p.channel,
        nama: p.nama,
        no_hp: p.no_hp,
        handover: p.handover,
        reason: p.reason,
        belum_dibaca: p. belum_dibaca,
        pesan_terakhir: terakhir,
    }
}

function urutkan(list) {
    const skor = (p) => (p.reason === 'darurat' && p.handover ? 2 : p.handover ? 1 : 0)
    return [...list].sort((a, b) =>
        skor(b) - skor(a) || b.pesan_terakhir.waktu.localeCompare(a.pesan_terakhir.waktu)
    )
}

function ubah(id, fn) {
    percakapanList = percakapanList.map((p) => (p.id === id ? fn(p) : p))
    return percakapanList.find((p) => p.id === id)
}

export function getPercakapanList() {
    return respon(urutkan(percakapanList.map(ringkas)))
}

export function getPercakapan(id) {
    return respon(ubah(id, (p) => ({ ...p, belum_dibaca: 0 })))
}

export function kirimBalasanAdmin(id, teks) {
    const pesanBaru = { id: idPesan(), pengirim: 'admin', teks, waktu: new Date().toISOString() }
    return respon(ubah(id, (p) => ({ ...p, pesan: [...p.pesan, pesanBaru] })))
}

export function ubahPenanganan(id, handover) {
    const info = {
        id: idPesan(),
        pengirim: 'sistem',
        teks: handover ? 'AI dimatikan, admin mengambil alih percakapan' : 'AI dinyalakan kembali oleh admin',
        waktu: new Date().toISOString(),
    }
    return respon(ubah(id, (p) => ({
        ...p,
        handover,
        reason:handover ? (p.reason || 'diambil_admin') : null,
        pesan: [...p.pesan, info],
    })))
}
