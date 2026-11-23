// DATA MASIH DUMMY 
export const KATEGORI_LAYANAN = [
    'Konsultasi',
    'Vaksinasi',
    'Tindakan Medis',
    'Rawat Inap',
    'Grooming',
    'Obat & Alat',
]

// DUMMY
let layananList = [
    { id: 'L1', nama: 'Konsultasi Dokter Hewan', kategori: 'Konsultasi', harga: 70000, aktif: true },
    { id: 'L2', nama: 'Vaksin Rabies', kategori: 'Vaksinasi', harga: 120000, aktif: true },
    { id: 'L3', nama: 'Vaksin F4 (Kucing)', kategori: 'Vaksinasi', harga: 200000, aktif: true },
    { id: 'L4', nama: 'Vaksin DHPPi (Anjing)', kategori: 'Vaksinasi', harga: 220000, aktif: true },
    { id: 'L5', nama: 'Grooming Basic', kategori: 'Grooming', harga: 80000, aktif: true },
    { id: 'L6', nama: 'Sterilisasi Kucing Betina', kategori: 'Tindakan Medis', harga: 650000, aktif: true },
    { id: 'L7', nama: 'Rawat Inap (per hari)', kategori: 'Rawat Inap', harga: 150000, aktif: true },
    { id: 'O1', nama: 'Obat Cacing', kategori: 'Obat & Alat', harga: 35000, aktif: true },
    { id: 'O2', nama: 'Antibiotik (per strip)', kategori: 'Obat & Alat', harga: 45000, aktif: true },
    { id: 'O3', nama: 'Vitamin Bulu', kategori: 'Obat & Alat', harga: 60000, aktif: true },
    { id: 'O4', nama: 'Obat Kutu Tetes', kategori: 'Obat & Alat', harga: 75000, aktif: true },
    { id: 'O5', nama: 'Elizabeth Collar', kategori: 'Obat & Alat', harga: 40000, aktif: true },
]

function respon(data) {
    return new Promise((resolve) => {
        setTimeout(() => resolve(structuredClone(data)), 200)
    })
}

function gagal(pesan) {
    return new Promise((_, reject) => {
        setTimeout(() => reject(new Error(pesan)), 200)
    })
}

function namaSudahAda(nama, kecualiId) {
    const n = nama.trim().toLowerCase()
    return layananList.some((l) => l.id !== kecualiId && l.nama.toLowerCase() === n)
}

export function getSemuaLayanan() {
    return respon(layananList)
}

export function getLayananAktif() {
    return respon(layananList.filter((l) => l.aktif))
}

export function tambahLayanan(data) {
    if (namaSudahAda(data.nama)) return gagal('Nama layanan sudah ada')
    const baru = {
        id: 'L' + Date.now(),
        nama: data.nama.trim(),
        kategori: data.kategori,
        harga: Number(data.harga),
        aktif: true,
    }
    layananList = [...layananList, baru]
    return respon(baru)
}

export function ubahLayanan(id, data) {
    if (namaSudahAda(data.nama, id)) return gagal('Nama layanan sudah ada')
    layananList = layananList.map((l) =>
        l.id === id
            ? { ...l, nama: data.nama.trim(), kategori: data.kategori, harga: Number(data.harga) }
            : l
    )
    return respon(layananList.find((l) => l.id === id))
}

export function ubahStatusLayanan(id, aktif) {
    layananList = layananList.map((l) => (l.id === id ? { ...l, aktif } : l))
    return respon(layananList.find((l) => l.id === id))
}

export function hapusLayanan(id) {
    layananList = layananList.filter((l) => l.id !== id)
    return respon(true)
}