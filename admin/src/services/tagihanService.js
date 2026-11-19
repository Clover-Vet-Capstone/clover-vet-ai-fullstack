export const STATUS = {
    menunggu_pembayaran: 'Menunggu Pembayaran',
    dibayar: 'Sudah Dibayar',
}

export const JENIS_HEWAN = ['Kucing', 'Anjing', 'Kelinci', 'Hamster']

const layananList = [
    { id: 'L1', nama: 'Konsultasi Dokter Hewan', kategori: 'Layanan', harga: 70000 },
    { id: 'L2', nama: 'Vaksin Rabies', kategori: 'Layanan', harga: 120000 },
    { id: 'L3', nama: 'Vaksin F4 (Kucing)', kategori: 'Layanan', harga: 200000 },
    { id: 'L4', nama: 'Vaksin DHPPi (Anjing)', kategori: 'Layanan', harga: 220000 },
    { id: 'L5', nama: 'Grooming Basic', kategori: 'Layanan', harga: 80000 },
    { id: 'L6', nama: 'Sterilisasi Kucing Betina', kategori: 'Layanan', harga: 650000 },
    { id: 'L7', nama: 'Rawat Inap (per hari)', kategori: 'Layanan', harga: 150000 },
    { id: 'O1', nama: 'Obat Cacing', kategori: 'Obat/Alat', harga: 35000 },
    { id: 'O2', nama: 'Antibiotik (per strip)', kategori: 'Obat/Alat', harga: 45000 },
    { id: 'O3', nama: 'Vitamin Bulu', kategori: 'Obat/Alat', harga: 60000 },
    { id: 'O4', nama: 'Obat Kutu Tetes', kategori: 'Obat/Alat', harga: 75000 },
    { id: 'O5', nama: 'Elizabeth Collar', kategori: 'Obat/Alat', harga: 40000 },
]

// DUMMY HAPUS SEBELOM PUSH
const dokterList = [
    { id: 1, nama: 'DrH. Indra Permana', aktif: true },
    { id: 2, nama: 'DrH. Syaiful Islam Tzar M. Yahya', aktif: true },
]

let pasienList = []
let tagihanList = []

export function hitungSubtotal(item) {
    const kotor = Number(item.harga || 0) * Number(item.qty || 0)
    const potongan = item.diskonTipe === '%'
        ? kotor * Number(item.diskon || 0) / 100
        : Number(item.diskon || 0)
    return Math.max(0, Math.round(kotor - potongan))
}

export function hitungTotal(items) {
    return items.reduce((sum, item) => sum + hitungSubtotal(item), 0)
}

function respon(data) {
    return new Promise((resolve) => {
        setTimeout(() => resolve(structuredClone(data)), 200)
    })
}

function pad(n) {
    return String(n).padStart(2, '0')
}

function hariIni() {
    const d = new Date()
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function waktuSekarang() {
    const d = new Date()
    return `${hariIni()}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}

function buatNomorInvoice(tanggal) {
    const tgl = tanggal.replaceAll('-', '')
    const urutan = tagihanList.filter((t) => t.date === tanggal).length + 1
    return `INV-${tgl}-${String(urutan).padStart(3, '0')}`
}

function buatKodeHewan() {
    return 'HW-' + String(pasienList.length + 1).padStart(4, '0')
}

export function getTagihanList() {
    const hasil = [...tagihanList].sort((a, b) =>
        (b.date + b.invoice_no).localeCompare(a.date + a.invoice_no)
    )
    return respon(hasil)
}

export function getLayananList() {
    return respon(layananList)
}

export function getDokterList() {
    return respon(dokterList.filter((d) => d.aktif))
}

export function getPasienList() {
    return respon(pasienList)
}

export function tambahPasien(data) {
    const pasienBaru = { id: 'P' + Date.now(), code: buatKodeHewan(), ...data }
    pasienList = [...pasienList, pasienBaru]
    return respon(pasienBaru)
}

export function createTagihan(data) {
    const pasien = pasienList.find((p) => p.id === data.patient_id)
    const dokter = dokterList.find((d) => d.id === data.dokter_id)
    const tanggal = hariIni()

    const tagihanBaru = {
        id: 'T' + Date.now(),
        invoice_no: buatNomorInvoice(tanggal),
        date: tanggal,
        patient_id: pasien.id,
        patient_name: pasien.name,
        owner_phone: pasien.owner_phone,
        dokter_id: dokter.id,
        dokter_nama: dokter.nama,
        items: data.items.map((item) => ({ ...item, subtotal: hitungSubtotal(item) })),
        total: hitungTotal(data.items),
        status: data.status,
        paid_at: data.status === 'dibayar' ? waktuSekarang() : null,
    }
    tagihanList = [...tagihanList, tagihanBaru]
    return respon(tagihanBaru)
}

export function ubahStatusTagihan(id, status) {
    tagihanList = tagihanList.map((t) =>
        t.id === id
            ? { ...t, status, paid_at: status === 'dibayar' ? waktuSekarang() : null }
            : t
    )
    return respon(tagihanList.find((t) => t.id === id))
}