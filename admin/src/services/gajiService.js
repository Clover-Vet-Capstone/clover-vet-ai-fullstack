import { apiFetch } from './apiClient'
import { PERAN } from './karyawanService'

export { PERAN }

export const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

export function periodeSekarang() {
    const d = new Date()
    let bulan = d.getMonth() + 1
    let tahun = d.getFullYear()
    if (d.getDate() >= 26) {
        bulan += 1
        if (bulan === 13) { bulan = 1; tahun += 1 }
    }
    return { bulan, tahun }
}

function teksBulan(bulan, tahun) {
    return `${tahun}-${String(bulan).padStart(2, '0')}`
}

function bentukKaryawan(k) {
    const daftar = (k.peran || []).map((p) =>
        p === 'khusus' && k.jabatan === 'finance_marketing' ? 'finance' : p
    )
    const [peran = 'khusus', ...peranTambahan] = daftar
    return { ...k, id: k.karyawan_id, peran, peran_tambahan: peranTambahan }
}

async function kirim(path, method, body) {
    try {
        return await apiFetch(path, { method, body })
    } catch (err) {
        const rinci = err.detail?.fields?.map((f) => `${f.field}: ${f.pesan}`).join(', ')
        if (rinci) throw new Error(rinci, { cause: err })
        throw err
    }
}

export async function getLaporanGaji(bulan, tahun) {
    const data = await apiFetch(`/api/gaji?bulan=${teksBulan(bulan, tahun)}`)
    return { ...data, karyawan: data.karyawan.map(bentukKaryawan) }
}

export function simpanPenyesuaian(karyawanId, bulan, tahun, data) {
    return kirim('/api/gaji/penyesuaian', 'PUT', {
        karyawan_id: Number(karyawanId),
        bulan: teksBulan(bulan, tahun),
        jam_lembur: Number(data.jam_lembur || 0),
        jumlah_reservasi: Number(data.jumlah_reservasi || 0),
        jumlah_rating: Number(data.jumlah_rating || 0),
        bonus: Number(data.bonus || 0),
        potongan: Number(data.potongan || 0),
        catatan: (data.catatan || '').trim(),
    })
}

export function simpanPengaturanPeriode(bulan, tahun, data) {
    return kirim('/api/gaji/pengaturan', 'PUT', {
        bulan: teksBulan(bulan, tahun),
        laba_bersih: Number(data.laba_bersih || 0),
        dana_pengembangan: Number(data.dana_pengembangan || 0),
    })
}

export function finalisasiPeriode(bulan, tahun) {
    return kirim('/api/gaji/finalisasi', 'POST', { bulan: teksBulan(bulan, tahun) })
}

export async function getSlipGaji(bulan, tahun) {
    try {
        const data = await apiFetch(`/api/gaji/saya?bulan=${teksBulan(bulan, tahun)}`)
        return { ...bentukKaryawan(data), pengaturan: { final: data.final } }
    } catch (err) {
        if (err.status === 404) return null
        throw err
    }
}