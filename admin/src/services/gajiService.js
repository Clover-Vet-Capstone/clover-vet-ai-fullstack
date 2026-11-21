// DATA & HITUNGAN MASIH DUMMY
// Asumsi sementara (belom konfirmasi):
import { getTagihanList } from './tagihanService'

// ANGKA SEMENTARA: ganti kalau PIC udah ngasih aturan aslinya
export const KOMISI_DOKTER_PERSEN = 10

export const PERAN = {
    dokter: 'Dokter Hewan',
    paramedis: 'Paramedis',
    groomer: 'Groomer',
    frontliner: 'Frontliner',
    manajemen: 'Manajemen',
}

export const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

// DUMMY: dokter_id harus sama kayak dokterList di tagihanService.js
const karyawanList = [
    { id: 'K2', nama: 'DrH. Syaiful Islam Tzar M. Yahya', peran: 'dokter', dokter_id: 2, gaji_pokok: 4000000 },
    { id: 'K3', nama: 'Rina Paramedis', peran: 'paramedis', gaji_pokok: 2800000 },
    { id: 'K4', nama: 'Bagas Groomer', peran: 'groomer', gaji_pokok: 2500000 },
    { id: 'K5', nama: 'Salsa Frontliner', peran: 'frontliner', gaji_pokok: 2300000 },
    { id: 'K6', nama: 'Dimas Manajemen', peran: 'manajemen', gaji_pokok: 3500000 },
]

// Bonus/potongan manual, key: "K3-2026-11"
let penyesuaianList = {}

function keyPenyesuaian(karyawanId, bulan, tahun) {
    return `${karyawanId}-${tahun}-${String(bulan).padStart(2, '0')}`
}

function respon(data) {
    return new Promise((resolve) => {
        setTimeout(() => resolve(structuredClone(data)), 200)
    })
}

function diBulanIni(tanggal, bulan, tahun) {
    const [t, b] = tanggal.split('-').map(Number)
    return t === Number(tahun) && b === Number(bulan)
}

export async function getLaporanGaji(bulan, tahun) {
    const semuaTagihan = await getTagihanList()
    const tagihanBulanIni = semuaTagihan.filter((t) => diBulanIni(t.date, bulan, tahun))

    const hasil = karyawanList.map((k) => {
        const penyesuaian = penyesuaianList[keyPenyesuaian(k.id, bulan, tahun)] || {
            bonus: 0, potongan: 0, catatan: '',
        }

        let tagihan = []
        let kasus = null
        let omzet = null
        let komisi = 0

        if (k.peran === 'dokter') {
            tagihan = tagihanBulanIni
                .filter((t) => t.dokter_id === k.dokter_id)
                .map((t) => ({
                    id: t.id,
                    invoice_no: t.invoice_no,
                    date: t.date,
                    patient_name: t.patient_name,
                    total: t.total,
                    status: t.status,
                }))
            const dibayar = tagihan.filter((t) => t.status === 'dibayar')
            kasus = dibayar.length
            omzet = dibayar.reduce((sum, t) => sum + t.total, 0)
            komisi = Math.round(omzet * KOMISI_DOKTER_PERSEN / 100)
        }

        const total = k.gaji_pokok + komisi + Number(penyesuaian.bonus) - Number(penyesuaian.potongan)

        return {
            ...k,
            kasus,
            omzet,
            komisi,
            bonus: Number(penyesuaian.bonus),
            potongan: Number(penyesuaian.potongan),
            catatan: penyesuaian.catatan,
            total: Math.max(0, total),
            tagihan,
        }
    })

    return respon(hasil)
}

export function simpanPenyesuaian(karyawanId, bulan, tahun, data) {
    penyesuaianList = {
        ...penyesuaianList,
        [keyPenyesuaian(karyawanId, bulan, tahun)]: {
            bonus: Number(data.bonus || 0),
            potongan: Number(data.potongan || 0),
            catatan: data.catatan || '',
        },
    }
    return respon(true)
}