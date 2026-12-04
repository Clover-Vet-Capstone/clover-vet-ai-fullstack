// Bentuk data mengikuti BE:
//   tabel layanan          -> GET /api/layanan, POST/PATCH/DELETE /api/layanan/:id (tulis: superadmin)
//   tabel kategori_layanan -> GET /api/kategori-layanan
//   tabel barang           -> GET /api/barang (obat / alat / makanan) — BE belum punya tambah/ubah/hapus

export const JALUR_LAYANAN = [
    { value: '', label: 'Tanpa jalur (slot tidak dicek)' },
    { value: 'medis', label: 'Medis' },
    { value: 'grooming', label: 'Grooming' },
]

export const MAKS_NAMA = 50
export const MAKS_KODE = 30
export const POLA_KODE = /^[a-z0-9_]+$/

let kategoriList = [
    { id: 1, kode: 'grooming', nama: 'Grooming', sistem: true },
    { id: 2, kode: 'cukur', nama: 'Cukur', sistem: true },
    { id: 3, kode: 'rawat_inap', nama: 'Rawat Inap', sistem: true },
    { id: 4, kode: 'operasi', nama: 'Operasi', sistem: true },
]

// DUMMY
let layananList = [
    { id: 1, kode: 'pemeriksaan_pengobatan', nama: 'Pemeriksaan & Pengobatan', jalur: 'medis', harga: null, aktif: true, kategori_id: null },
    { id: 2, kode: 'vaksinasi', nama: 'Vaksinasi', jalur: 'medis', harga: null, aktif: true, kategori_id: null },
    { id: 3, kode: 'sterilisasi', nama: 'Sterilisasi', jalur: 'medis', harga: null, aktif: true, kategori_id: null },
    { id: 4, kode: 'operasi', nama: 'Operasi Mayor & Minor', jalur: 'medis', harga: null, aktif: true, kategori_id: 4 },
    { id: 5, kode: 'grooming', nama: 'Grooming', jalur: 'grooming', harga: null, aktif: true, kategori_id: 1 },
    { id: 6, kode: 'rawat_inap', nama: 'Rawat Inap', jalur: null, harga: null, aktif: true, kategori_id: 3 },
    { id: 7, kode: 'pet_hotel', nama: 'Pet Hotel', jalur: null, harga: null, aktif: true, kategori_id: null },
    { id: 8, kode: 'house_call', nama: 'House Call', jalur: null, harga: null, aktif: true, kategori_id: null },
    { id: 9, kode: 'antar_jemput', nama: 'Antar Jemput', jalur: null, harga: null, aktif: true, kategori_id: null },
    { id: 10, kode: 'cek_laboratorium', nama: 'Cek Laboratorium', jalur: null, harga: null, aktif: false, kategori_id: null },
    { id: 11, kode: 'dental_scaling', nama: 'Dental Scaling', jalur: null, harga: null, aktif: false, kategori_id: null },
    { id: 12, kode: 'cukur', nama: 'Cukur', jalur: 'grooming', harga: null, aktif: true, kategori_id: 2 },
]

// DUMMY — bentuk tabel barang (BE belum punya seed barang)
let barangList = [
    { id: 1, nama: 'Pakan Kering Kucing 1 kg', jenis: 'makanan', harga: 85000, aktif: true },
    { id: 2, nama: 'Elizabeth Collar', jenis: 'alat', harga: 40000, aktif: true },
    { id: 3, nama: 'Obat Cacing', jenis: 'obat', harga: 35000, aktif: true },
    { id: 4, nama: 'Antibiotik (per strip)', jenis: 'obat', harga: 45000, aktif: true },
    { id: 5, nama: 'Vitamin Bulu', jenis: 'obat', harga: 60000, aktif: true },
    { id: 6, nama: 'Obat Kutu Tetes', jenis: 'obat', harga: 75000, aktif: true },
]

let idBerikut = layananList.length + 1

function respon(data) {
    return new Promise((resolve) => {
        setTimeout(() => resolve(structuredClone(data)), 200)
    })
}

function gagal(kode, pesan, detail = {}) {
    return new Promise((_, reject) => {
        setTimeout(() => {
            const err = new Error(pesan)
            err.kode = kode
            err.detail = detail
            reject(err)
        }, 200)
    })
}

function denganKategori(l) {
    const k = kategoriList.find((x) => x.id === l.kategori_id)
    return { ...l, kategori_kode: k?.kode ?? null, kategori_nama: k?.nama ?? null }
}

function cari(id) {
    return layananList.find((l) => l.id === id)
}

function nilaiHarga(harga) {
    return harga === '' || harga == null ? null : Number(harga)
}

export function getKategoriLayanan() {
    const data = kategoriList.map((k) => ({
        ...k,
        jumlah_layanan: layananList.filter((l) => l.kategori_id === k.id).length,
    }))
    return respon({ data })
}

export function getSemuaLayanan({ aktif } = {}) {
    const data = layananList
        .filter((l) => aktif === undefined || l.aktif === aktif)
        .map(denganKategori)
    return respon({ data })
}

export function getLayananAktif() {
    return getSemuaLayanan({ aktif: true })
}

export function tambahLayanan(data) {
    const nama = data.nama.trim()
    const kode = data.kode.trim()
    if (layananList.some((l) => l.kode === kode)) return gagal('DUPLIKAT_DATA', 'Kode layanan sudah dipakai')
    if (layananList.some((l) => l.nama === nama)) return gagal('DUPLIKAT_DATA', 'Nama layanan sudah dipakai')

    const baru = {
        id: idBerikut++,
        kode,
        nama,
        jalur: data.jalur || null,
        harga: nilaiHarga(data.harga),
        aktif: data.aktif ?? true,
        kategori_id: data.kategori_id ?? null,
    }
    layananList = [...layananList, baru]
    return respon(denganKategori(baru))
}

export function ubahLayanan(id, data) {
    if (!cari(id)) return gagal('TIDAK_DITEMUKAN', 'Layanan tidak ditemukan')
    if (Object.hasOwn(data, 'kode')) return gagal('DATA_TIDAK_VALID', 'Kode layanan tidak bisa diubah')
    if (data.nama !== undefined && layananList.some((l) => l.id !== id && l.nama === data.nama.trim())) {
        return gagal('DUPLIKAT_DATA', 'Nama layanan sudah dipakai')
    }

    const perubahan = {}
    if (data.nama !== undefined) perubahan.nama = data.nama.trim()
    if (data.jalur !== undefined) perubahan.jalur = data.jalur || null
    if (data.harga !== undefined) perubahan.harga = nilaiHarga(data.harga)
    if (data.aktif !== undefined) perubahan.aktif = data.aktif
    if (data.kategori_id !== undefined) perubahan.kategori_id = data.kategori_id

    layananList = layananList.map((l) => (l.id === id ? { ...l, ...perubahan } : l))
    return respon(denganKategori(cari(id)))
}

export function ubahStatusLayanan(id, aktif) {
    return ubahLayanan(id, { aktif })
}

export function hapusLayanan(id) {
    if (!cari(id)) return gagal('TIDAK_DITEMUKAN', 'Layanan tidak ditemukan')
    layananList = layananList.filter((l) => l.id !== id)
    return respon(null)
}

export function getBarangAktif() {
    return respon({ data: barangList.filter((b) => b.aktif) })
}