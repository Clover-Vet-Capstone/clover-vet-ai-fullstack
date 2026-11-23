import { getTagihanList } from './tagihanService'
import { PERAN, getKaryawanPeriode } from './karyawanService'

export const KOMISI_DOKTER_PERSEN = 10

export { PERAN }

export const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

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

    const karyawanList = await getKaryawanPeriode(bulan, tahun)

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
                .filter((t) => t.dokter_id === k.id)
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

export async function getSlipGaji(karyawanId, bulan, tahun) {
    const semua = await getLaporanGaji(bulan, tahun)
    return semua.find((k) => k.id === karyawanId) || null
}