// DATA MASIH DUMMY - nanti diganti panggil API BE
export const PERAN = {
    dokter: 'Dokter Hewan',
    admin: 'Admin',
    paramedis: 'Paramedis',
    groomer: 'Groomer',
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
    paramedis_groomer: ['/dashboard', 'slip-gaji'],
}

export function aksesBawaan(peran) {
    if (peran === 'dokter') return 'dokter'
    if (peran === 'admin') return 'admin'
    return 'paramedis_groomer'
}

// DUMMY
let karyawanList = [
    {
        id: 'K1', nama: 'drh. Indra Permana', peran: 'dokter', hak_akses: 'super_admin',
        email: 'indra@clovervet.id', no_hp: '081234500001',
        tanggal_masuk: '2023-01-02', tanggal_keluar: null, aktif: true, gaji_pokok: 5000000,
    },
    {
        id: 'K2', nama: 'drh. Syaiful Islam Tzar M. Yahya', peran: 'dokter', hak_akses: 'dokter',
        email: 'syaiful@clovervet.id', no_hp: '081234500002',
        tanggal_masuk: '2024-03-01', tanggal_keluar: null, aktif: true, gaji_pokok: 4000000,
    },
    {
        id: 'K3', nama: 'Rina Paramedis', peran: 'paramedis', hak_akses: 'paramedis_groomer',
        email: 'rina@clovervet.id', no_hp: '081234500003',
        tanggal_masuk: '2024-06-10', tanggal_keluar: null, aktif: true, gaji_pokok: 2800000,
    },
    {
        id: 'K4', nama: 'Bagas Groomer', peran: 'groomer', hak_akses: 'paramedis_groomer',
        email: 'bagas@clovervet.id', no_hp: '081234500004',
        tanggal_masuk: '2025-02-03', tanggal_keluar: null, aktif: true, gaji_pokok: 2500000,
    },
    {
        id: 'K5', nama: 'Salsa Admin', peran: 'admin', hak_akses: 'admin',
        email: 'salsa@clovervet.id', no_hp: '081234500005',
        tanggal_masuk: '2025-07-01', tanggal_keluar: null, aktif: true, gaji_pokok: 2300000,
    },
    {
        id: 'K6', nama: 'drh. Maya Lestari', peran: 'dokter', hak_akses: 'dokter',
        email: 'maya@clovervet.id', no_hp: '081234500006',
        tanggal_masuk: '2024-01-15', tanggal_keluar: '2026-10-31', aktif: false, gaji_pokok: 4000000,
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

function rapikan(data) {
    return {
        nama: data.nama.trim(),
        peran: data.peran,
        hak_akses: data.hak_akses,
        email: data.email.trim().toLowerCase(),
        no_hp: data.no_hp,
        tanggal_masuk: data.tanggal_masuk,
        gaji_pokok: Number(data.gaji_pokok || 0),
    }
}

export function getSemuaKaryawan() {
    return respon(karyawanList)
}

export function getDokterAktif() {
    return respon(
        karyawanList
            .filter((k) => k.peran === 'dokter' && k.aktif)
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