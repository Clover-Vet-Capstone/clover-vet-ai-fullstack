// DATA MASIH DUMMY - nanti diganti panggil API BE
export const PERAN = {
    dokter: 'Dokter Hewan',
    paramedis: 'Paramedis',
    groomer: 'Groomer',
    admin: 'Admin / Frontliner',
    finance: 'Finance / Digital Marketing',
    khusus: 'Karyawan Khusus',
    manajemen: 'Manajemen',
    investor: 'Investor',
}

export const HAK_AKSES = {
    super_admin: 'Super Admin',
    dokter: 'Dokter',
    admin: 'Admin',
    paramedis_groomer: 'Paramedis/Groomer',
}

export const MENU_PER_AKSES = {
    super_admin: ['*'],
    dokter: ['/dashboard', '/pasien', '/booking', '/rekam-medis', '/tagihan', '/chatbot', '/layanan', '/karyawan', '/slip-gaji'],
    admin: ['/dashboard', '/pasien', '/booking', '/tagihan', '/chatbot', '/layanan', '/slip-gaji'],
    paramedis_groomer: ['/dashboard', '/slip-gaji'],
}

export const FIELD_FEE = {
    dokter: [
        { key: 'tindakan_persen', label: 'Fee Tindakan', satuan: '%', info: 'Dari omzet tindakan pasien yang ditangani' },
        { key: 'operasi_persen', label: 'Fee Operasi', satuan: '%', info: 'Dari omzet operasi pasien yang ditangani' },
    ],
    paramedis: [
        { key: 'ranap_persen', label: 'Fee Rawat Inap', satuan: '%', info: 'Dari total omzet rawat inap, dibagi rata ke semua paramedis' },
    ],
    groomer: [
        { key: 'grooming', label: 'Fee Grooming', satuan: 'Rp/ekor' },
        { key: 'cukur', label: 'Fee Cukur', satuan: 'Rp/ekor', info: 'Contoh: lion cut' },
    ],
    admin: [
        { key: 'reservasi', label: 'Fee Reservasi', satuan: 'Rp/reservasi' },
        { key: 'rating', label: 'Fee Rating Google Maps', satuan: 'Rp/rating', info: 'Wajib ada bukti foto rating' },
    ],
    khusus: [
        { key: 'khusus_nominal', label: 'Fee', satuan: 'Rp/bulan', info: 'Nominal sesuai kesepakatan' },
    ],
    manajemen: [
        { key: 'manajemen_persen', label: 'Fee Manajemen', satuan: '%', info: 'Dari total laba bersih' },
    ],
    investor: [
        { key: 'investasi_persen', label: 'Porsi Investasi', satuan: '%', info: 'Dividen = laba bersih - fee manajemen - dana pengembangan, dikali porsi ini' },
    ],
}

export const FEE_BAWAAN = {
    tindakan_persen: 5,
    operasi_persen: 10,
    ranap_persen: 5,
    grooming: 5000,
    cukur: 7500,
    reservasi: 5000,
    rating: 5000,
    khusus_nominal: 0,
    manajemen_persen: 5,
    investasi_persen: 0,
}

export function semuaPeran(karyawan) {
    return [karyawan.peran, ...(karyawan.peran_tambahan || [])]
}

export function punyaPeran(karyawan, peran) {
    return semuaPeran(karyawan).includes(peran)
}

export function karyawanKhusus(karyawan) {
    return punyaPeran(karyawan, 'khusus')
}

// Finance / Digital Marketing tanpa rangkap peran hanya dapat gaji pokok
export function hanyaGapok(karyawan) {
    return semuaPeran(karyawan).every((p) => p === 'finance')
}

// Uang lembur. Kalau Super Admin mengisi tarif sendiri, itu yang dipakai.
// Kalau kosong: paramedis Rp13.000/jam; dokter, groomer, frontliner gapok / (30 hari x 12 jam).
export const TARIF_LEMBUR_PARAMEDIS = 13000
export const PEMBAGI_JAM_LEMBUR = 30 * 12

export function hitungLembur(karyawan, jam) {
    const j = Number(jam || 0)
    const khusus = Number(karyawan.lembur_per_jam || 0)
    const gapok = Number(karyawan.gaji_pokok || 0)
    if (khusus > 0) {
        return { jumlah: Math.round(j * khusus), rumus: `${j} jam × Rp ${khusus.toLocaleString('id-ID')}` }
    }
    if (punyaPeran(karyawan, 'paramedis')) {
        return { jumlah: Math.round(j * TARIF_LEMBUR_PARAMEDIS), rumus: `${j} jam × Rp ${TARIF_LEMBUR_PARAMEDIS.toLocaleString('id-ID')}` }
    }
    if (['dokter', 'groomer', 'admin'].some((p) => punyaPeran(karyawan, p))) {
        return { jumlah: Math.round(gapok * j / PEMBAGI_JAM_LEMBUR), rumus: `${j} jam × gaji pokok ÷ ${PEMBAGI_JAM_LEMBUR}` }
    }
    return { jumlah: 0, rumus: `${j} jam, tarif lembur belum diisi` }
}

export function aksesBawaan(peran) {
    if (peran === 'dokter') return 'dokter'
    if (peran === 'admin' || peran === 'finance' || peran === 'khusus') return 'admin'
    return 'paramedis_groomer'
}

// DUMMY
let karyawanList = [
    {
        id: 'K1', nama: 'drh. Indra Permana', peran: 'dokter', peran_tambahan: ['manajemen', 'investor'],
        hak_akses: 'super_admin', email: 'indra@clovervet.id', no_hp: '081234500001',
        tanggal_masuk: '2023-01-02', tanggal_keluar: null, aktif: true,
        gaji_pokok: 5000000, uang_mesh: 500000, lembur_per_jam: 0,
        fee: { ...FEE_BAWAAN, investasi_persen: 60 },
    },
    {
        id: 'K2', nama: 'drh. Syaiful Islam Tzar M. Yahya', peran: 'dokter', peran_tambahan: [],
        hak_akses: 'dokter', email: 'syaiful@clovervet.id', no_hp: '081234500002',
        tanggal_masuk: '2024-03-01', tanggal_keluar: null, aktif: true,
        gaji_pokok: 4000000, uang_mesh: 400000, lembur_per_jam: 0,
        fee: { ...FEE_BAWAAN },
    },
    {
        id: 'K3', nama: 'Rina Paramedis', peran: 'paramedis', peran_tambahan: [],
        hak_akses: 'paramedis_groomer', email: 'rina@clovervet.id', no_hp: '081234500003',
        tanggal_masuk: '2024-06-10', tanggal_keluar: null, aktif: true,
        gaji_pokok: 2800000, uang_mesh: 300000, lembur_per_jam: 0,
        fee: { ...FEE_BAWAAN },
    },
    {
        id: 'K4', nama: 'Bagas Groomer', peran: 'groomer', peran_tambahan: [],
        hak_akses: 'paramedis_groomer', email: 'bagas@clovervet.id', no_hp: '081234500004',
        tanggal_masuk: '2025-02-03', tanggal_keluar: null, aktif: true,
        gaji_pokok: 2500000, uang_mesh: 300000, lembur_per_jam: 0,
        fee: { ...FEE_BAWAAN },
    },
    {
        id: 'K5', nama: 'Salsa Admin', peran: 'admin', peran_tambahan: [],
        hak_akses: 'admin', email: 'salsa@clovervet.id', no_hp: '081234500005',
        tanggal_masuk: '2025-07-01', tanggal_keluar: null, aktif: true,
        gaji_pokok: 2300000, uang_mesh: 300000, lembur_per_jam: 0,
        fee: { ...FEE_BAWAAN },
    },
    {
        id: 'K6', nama: 'drh. Maya Lestari', peran: 'dokter', peran_tambahan: [],
        hak_akses: 'dokter', email: 'maya@clovervet.id', no_hp: '081234500006',
        tanggal_masuk: '2024-01-15', tanggal_keluar: '2026-10-31', aktif: false,
        gaji_pokok: 4000000, uang_mesh: 400000, lembur_per_jam: 0,
        fee: { ...FEE_BAWAAN },
    },
    {
        id: 'K7', nama: 'Dimas Finance', peran: 'finance', peran_tambahan: [],
        hak_akses: 'admin', email: 'dimas@clovervet.id', no_hp: '081234500007',
        tanggal_masuk: '2025-09-01', tanggal_keluar: null, aktif: true,
        gaji_pokok: 3000000, uang_mesh: 0, lembur_per_jam: 0,
        fee: { ...FEE_BAWAAN },
    },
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

function emailSudahDipakai(email, kecualiId) {
    const e = email.trim().toLowerCase()
    return karyawanList.some((k) => k.id !== kecualiId && k.email.toLowerCase() === e)
}

function rapikanFee(fee = {}) {
    const hasil = {}
    Object.keys(FEE_BAWAAN).forEach((key) => {
        hasil[key] = Number(fee[key] ?? FEE_BAWAAN[key]) || 0
    })
    return hasil
}

function rapikan(data) {
    return {
        nama: data.nama.trim(),
        peran: data.peran,
        peran_tambahan: (data.peran_tambahan || []).filter((p) => p !== data.peran),
        hak_akses: data.hak_akses,
        email: data.email.trim().toLowerCase(),
        no_hp: data.no_hp,
        tanggal_masuk: data.tanggal_masuk,
        gaji_pokok: Number(data.gaji_pokok || 0),
        uang_mesh: Number(data.uang_mesh || 0),
        lembur_per_jam: Number(data.lembur_per_jam || 0),
        fee: rapikanFee(data.fee),
    }
}

export function getSemuaKaryawan() {
    return respon(karyawanList)
}

export function getGroomerAktif() {
    return respon(
        karyawanList
            .filter((k) => punyaPeran(k, 'groomer') && k.aktif)
            .map((k) => ({ id: k.id, nama: k.nama }))
    )
}

export function getDokterAktif() {
    return respon(
        karyawanList
            .filter((k) => punyaPeran(k, 'dokter') && k.aktif)
            .map((k) => ({ id: k.id, nama: k.nama }))
    )
}

export function cariKaryawan(id) {
    return karyawanList.find((k) => k.id === id)
}

export function getKaryawanPeriode(bulan, tahun) {
    const b = String(bulan).padStart(2, '0')
    const awal = `${tahun}-${b}-01`
    const akhir = `${tahun}-${b}-31`
    return respon(karyawanList.filter((k) =>
        k.tanggal_masuk <= akhir && (!k.tanggal_keluar || k.tanggal_keluar >= awal)
    ))
}

export function tambahKaryawan(data) {
    if (emailSudahDipakai(data.email)) return gagal('Email sudah dipakai karyawan lain')
    const baru = {
        id: 'K' + Date.now(),
        ...rapikan(data),
        tanggal_keluar: null,
        aktif: true,
    }
    karyawanList = [...karyawanList, baru]
    return respon(baru)
}

export function ubahKaryawan(id, data) {
    if (emailSudahDipakai(data.email, id)) return gagal('Email sudah dipakai karyawan lain')
    karyawanList = karyawanList.map((k) => (k.id === id ? { ...k, ...rapikan(data) } : k))
    return respon(cariKaryawan(id))
}

export function nonaktifkanKaryawan(id, tanggalKeluar) {
    karyawanList = karyawanList.map((k) =>
        k.id === id ? { ...k, aktif: false, tanggal_keluar: tanggalKeluar } : k
    )
    return respon(cariKaryawan(id))
}

export function aktifkanKaryawan(id) {
    karyawanList = karyawanList.map((k) =>
        k.id === id ? { ...k, aktif: true, tanggal_keluar: null } : k
    )
    return respon(cariKaryawan(id))
}