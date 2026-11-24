export const KATEGORI_LAYANAN = [
    'Tindakan',
    'Operasi',
    'Rawat Inap',
    'Grooming',
    'Cukur',
    'Antar Jemput',
    'Pakan',
    'Alat Hewan',
    'Obat',
    'Lainnya',
]

export const KATEGORI_WAJIB_CATATAN = 'Lainnya'

// DUMMY
let layananList = [
    { id: 'L1', nama: 'Konsultasi Dokter Hewan', kategori: 'Tindakan', catatan: '', harga: 70000, aktif: true },
    { id: 'L2', nama: 'Vaksin Rabies', kategori: 'Tindakan', catatan: '', harga: 120000, aktif: true },
    { id: 'L3', nama: 'Vaksin F4 (Kucing)', kategori: 'Tindakan', catatan: '', harga: 200000, aktif: true },
    { id: 'L4', nama: 'Vaksin DHPPi (Anjing)', kategori: 'Tindakan', catatan: '', harga: 220000, aktif: true },
    { id: 'L5', nama: 'Grooming Basic', kategori: 'Grooming', catatan: '', harga: 80000, aktif: true },
    { id: 'L6', nama: 'Sterilisasi Kucing Betina', kategori: 'Operasi', catatan: '', harga: 650000, aktif: true },
    { id: 'L7', nama: 'Rawat Inap (per hari)', kategori: 'Rawat Inap', catatan: '', harga: 150000, aktif: true },
    { id: 'L8', nama: 'Cukur Lion Cut', kategori: 'Cukur', catatan: '', harga: 100000, aktif: true },
    { id: 'L9', nama: 'Antar Jemput (dalam kota)', kategori: 'Antar Jemput', catatan: '', harga: 50000, aktif: true },
    { id: 'P1', nama: 'Pakan Kering Kucing 1 kg', kategori: 'Pakan', catatan: '', harga: 85000, aktif: true },
    { id: 'A1', nama: 'Elizabeth Collar', kategori: 'Alat Hewan', catatan: '', harga: 40000, aktif: true },
    { id: 'O1', nama: 'Obat Cacing', kategori: 'Obat', catatan: '', harga: 35000, aktif: true },
    { id: 'O2', nama: 'Antibiotik (per strip)', kategori: 'Obat', catatan: '', harga: 45000, aktif: true },
    { id: 'O3', nama: 'Vitamin Bulu', kategori: 'Obat', catatan: '', harga: 60000, aktif: true },
    { id: 'O4', nama: 'Obat Kutu Tetes', kategori: 'Obat', catatan: '', harga: 75000, aktif: true },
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

function rapikan(data) {
    return {
        nama: data.nama.trim(),
        kategori: data.kategori,
        catatan: data.kategori === KATEGORI_WAJIB_CATATAN ? (data.catatan || '').trim() : '',
        harga: Number(data.harga),
    }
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
        ...rapikan(data),
        aktif: true,
    }
    layananList = [...layananList, baru]
    return respon(baru)
}

export function ubahLayanan(id, data) {
    if (namaSudahAda(data.nama, id)) return gagal('Nama layanan sudah ada')
    layananList = layananList.map((l) => (l.id === id ? { ...l, ...rapikan(data) } : l))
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