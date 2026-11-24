// DATA MASIH DUMMY - hitungan ini nanti dipindah ke BE
import { getTagihanList } from './tagihanService'
import { PERAN, getSemuaKaryawan, punyaPeran, karyawanKhusus } from './karyawanService'

export { PERAN }

export const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

// Urutan uang masuk saat pasien bayar (aturan perhitungan fee):
// 1. barang/jasa tanpa fee dulu, 2. baru yang ada fee-nya
export const KATEGORI_TANPA_FEE = ['Antar Jemput', 'Pakan', 'Alat Hewan', 'Obat', 'Lainnya']
export const KATEGORI_FEE = ['Rawat Inap', 'Operasi', 'Tindakan', 'Grooming', 'Cukur']

// Isian manual per karyawan per periode (diisi super admin)
const PENYESUAIAN_KOSONG = {
    jam_lembur: 0,
    jumlah_reservasi: 0,
    jumlah_rating: 0,
    bonus: 0,
    potongan: 0,
    catatan: '',
}

// Isian manual per periode
const PENGATURAN_KOSONG = {
    laba_bersih: 0,
    dana_pengembangan: 0,
    final: false,
    difinalkan_pada: null,
    difinalkan_oleh: '',
}

let penyesuaianList = {}
let pengaturanList = {}

function pad(n) {
    return String(n).padStart(2, '0')
}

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

function kunciPeriode(bulan, tahun) {
    return `${tahun}-${pad(bulan)}`
}

// Periode "November 2026" = 26 Oktober 2026 s.d. 25 November 2026
// Gapok dkk dibayar 1 Desember, fee dibayar 15 Desember
export function infoPeriode(bulan, tahun) {
    const b = Number(bulan)
    const t = Number(tahun)
    const bulanLalu = b === 1 ? 12 : b - 1
    const tahunLalu = b === 1 ? t - 1 : t
    const bulanDepan = b === 12 ? 1 : b + 1
    const tahunDepan = b === 12 ? t + 1 : t
    return {
        nama: `${NAMA_BULAN[b - 1]} ${t}`,
        awal: `${tahunLalu}-${pad(bulanLalu)}-26`,
        akhir: `${t}-${pad(b)}-25`,
        tanggal_bayar_1: `${tahunDepan}-${pad(bulanDepan)}-01`,
        tanggal_bayar_15: `${tahunDepan}-${pad(bulanDepan)}-15`,
    }
}

// Periode berjalan berdasarkan tanggal hari ini (lewat tanggal 25 = periode bulan depan)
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

function dalamPeriode(tanggal, periode) {
    const tgl = String(tanggal).slice(0, 10)
    return tgl >= periode.awal && tgl <= periode.akhir
}

function urutanKategori(kategori) {
    const i = KATEGORI_TANPA_FEE.indexOf(kategori)
    if (i >= 0) return i
    const j = KATEGORI_FEE.indexOf(kategori)
    return j >= 0 ? 100 + j : 50
}

// Bagi setiap pembayaran ke item tagihan sesuai urutan prioritas.
// Hasil: daftar potongan uang { waktu, kategori, item, jumlah, lunasItem }
export function alokasiPembayaran(tagihan) {
    const wadah = tagihan.items
        .map((item, index) => ({
            item,
            index,
            sisa: Number(item.subtotal ?? 0),
            urutan: [item.gelombang || 1, urutanKategori(item.kategori), index],
        }))
        .sort((a, b) => {
            for (let i = 0; i < 3; i++) {
                if (a.urutan[i] !== b.urutan[i]) return a.urutan[i] - b.urutan[i]
            }
            return 0
        })

    const hasil = []
    const riwayat = [...(tagihan.riwayat_bayar || [])].sort((a, b) => a.waktu.localeCompare(b.waktu))

    for (const bayar of riwayat) {
        let uang = Number(bayar.jumlah || 0)
        for (const w of wadah) {
            if (uang <= 0) break
            if (w.sisa <= 0) continue
            const masuk = Math.min(uang, w.sisa)
            w.sisa -= masuk
            uang -= masuk
            hasil.push({
                waktu: bayar.waktu,
                kategori: w.item.kategori,
                item: w.item,
                jumlah: masuk,
                lunasItem: w.sisa <= 0,
            })
        }
    }
    return hasil
}

function rekapPeriode(semuaTagihan, periode) {
    const omzetKategori = {}
    const omzetDokter = {}
    const rincianDokter = {}
    let ekorGrooming = 0
    let ekorCukur = 0
    let pajak = 0
    let uangMasuk = 0

    for (const t of semuaTagihan) {
        for (const b of t.riwayat_bayar || []) {
            if (dalamPeriode(b.waktu, periode)) {
                pajak += b.pajak || 0
                uangMasuk += b.jumlah
            }
        }

        for (const a of alokasiPembayaran(t)) {
            if (!dalamPeriode(a.waktu, periode)) continue
            omzetKategori[a.kategori] = (omzetKategori[a.kategori] || 0) + a.jumlah

            if (a.kategori === 'Tindakan' || a.kategori === 'Operasi') {
                const d = (omzetDokter[t.dokter_id] ||= { Tindakan: 0, Operasi: 0 })
                d[a.kategori] += a.jumlah
                ;(rincianDokter[t.dokter_id] ||= []).push({
                    invoice_no: t.invoice_no,
                    pasien: t.patient_name,
                    kategori: a.kategori,
                    item: a.item.nama,
                    jumlah: a.jumlah,
                    tanggal: a.waktu.slice(0, 10),
                })
            }

            // fee groomer per ekor dihitung saat item grooming/cukur sudah lunas
            if (a.lunasItem && a.kategori === 'Grooming') ekorGrooming += Number(a.item.qty || 0)
            if (a.lunasItem && a.kategori === 'Cukur') ekorCukur += Number(a.item.qty || 0)
        }
    }

    return { omzetKategori, omzetDokter, rincianDokter, ekorGrooming, ekorCukur, pajak, uangMasuk }
}

function aktifDiPeriode(k, periode) {
    return k.tanggal_masuk <= periode.akhir && (!k.tanggal_keluar || k.tanggal_keluar >= periode.awal)
}

function persen(nilai, p) {
    return Math.round(Number(nilai || 0) * Number(p || 0) / 100)
}

export async function getLaporanGaji(bulan, tahun) {
    const periode = infoPeriode(bulan, tahun)
    const kunci = kunciPeriode(bulan, tahun)
    const pengaturan = { ...PENGATURAN_KOSONG, ...(pengaturanList[kunci] || {}) }

    const [semuaTagihan, semuaKaryawan] = await Promise.all([getTagihanList(), getSemuaKaryawan()])
    const rekap = rekapPeriode(semuaTagihan, periode)
    const karyawanPeriode = semuaKaryawan.filter((k) => aktifDiPeriode(k, periode))

    const jumlahParamedis = karyawanPeriode.filter((k) => punyaPeran(k, 'paramedis')).length
    const jumlahGroomer = karyawanPeriode.filter((k) => punyaPeran(k, 'groomer')).length
    const omzetRanap = rekap.omzetKategori['Rawat Inap'] || 0

    // fee manajemen dihitung dulu, karena dividen investor = laba bersih - fee manajemen - dana pengembangan
    const totalFeeManajemen = karyawanPeriode
        .filter((k) => punyaPeran(k, 'manajemen'))
        .reduce((sum, k) => sum + persen(pengaturan.laba_bersih, k.fee?.manajemen_persen), 0)
    const sisaUntukDividen = Math.max(
        0,
        Number(pengaturan.laba_bersih) - totalFeeManajemen - Number(pengaturan.dana_pengembangan)
    )

    const karyawan = karyawanPeriode.map((k) => {
        const p = { ...PENYESUAIAN_KOSONG, ...(penyesuaianList[`${k.id}-${kunci}`] || {}) }
        const fee = k.fee || {}

        // ===== Dibayar tanggal 1 =====
        const tanggal1 = [
            { label: 'Gaji Pokok', jumlah: Number(k.gaji_pokok || 0) },
        ]
        if (k.uang_mesh) tanggal1.push({ label: 'Uang Mesh', jumlah: Number(k.uang_mesh) })
        if (Number(p.jam_lembur) > 0) {
            tanggal1.push({
                label: 'Uang Lembur',
                rumus: `${p.jam_lembur} jam × ${rp(k.lembur_per_jam)}`,
                jumlah: Number(p.jam_lembur) * Number(k.lembur_per_jam || 0),
            })
        }
        if (punyaPeran(k, 'investor')) {
            tanggal1.push({
                label: 'Dividen Investor',
                rumus: `${fee.investasi_persen || 0}% × ${rp(sisaUntukDividen)}`,
                jumlah: persen(sisaUntukDividen, fee.investasi_persen),
            })
        }
        if (Number(p.bonus) > 0) tanggal1.push({ label: 'Bonus', jumlah: Number(p.bonus) })

        // ===== Dibayar tanggal 15 (semua fee) =====
        const tanggal15 = []
        if (punyaPeran(k, 'dokter')) {
            const o = rekap.omzetDokter[k.id] || { Tindakan: 0, Operasi: 0 }
            tanggal15.push({
                label: 'Fee Tindakan',
                rumus: `${fee.tindakan_persen || 0}% × omzet tindakan ${rp(o.Tindakan)}`,
                jumlah: persen(o.Tindakan, fee.tindakan_persen),
            })
            tanggal15.push({
                label: 'Fee Operasi',
                rumus: `${fee.operasi_persen || 0}% × omzet operasi ${rp(o.Operasi)}`,
                jumlah: persen(o.Operasi, fee.operasi_persen),
            })
        }
        if (punyaPeran(k, 'paramedis')) {
            const bagian = jumlahParamedis > 0 ? persen(omzetRanap, fee.ranap_persen) / jumlahParamedis : 0
            tanggal15.push({
                label: 'Fee Rawat Inap',
                rumus: `${fee.ranap_persen || 0}% × omzet rawat inap ${rp(omzetRanap)} ÷ ${jumlahParamedis} paramedis`,
                jumlah: Math.round(bagian),
            })
        }
        if (punyaPeran(k, 'groomer')) {
            const bagi = jumlahGroomer || 1
            const keterangan = bagi > 1 ? ` ÷ ${bagi} groomer` : ''
            tanggal15.push({
                label: 'Fee Grooming',
                rumus: `${rekap.ekorGrooming} ekor × ${rp(fee.grooming)}${keterangan}`,
                jumlah: Math.round(rekap.ekorGrooming * Number(fee.grooming || 0) / bagi),
            })
            tanggal15.push({
                label: 'Fee Cukur',
                rumus: `${rekap.ekorCukur} ekor × ${rp(fee.cukur)}${keterangan}`,
                jumlah: Math.round(rekap.ekorCukur * Number(fee.cukur || 0) / bagi),
            })
        }
        if (punyaPeran(k, 'admin')) {
            tanggal15.push({
                label: 'Fee Reservasi',
                rumus: `${p.jumlah_reservasi} reservasi × ${rp(fee.reservasi)}`,
                jumlah: Number(p.jumlah_reservasi) * Number(fee.reservasi || 0),
            })
            tanggal15.push({
                label: 'Fee Rating Google Maps',
                rumus: `${p.jumlah_rating} rating × ${rp(fee.rating)}`,
                jumlah: Number(p.jumlah_rating) * Number(fee.rating || 0),
            })
        }
        if (punyaPeran(k, 'khusus') && Number(fee.khusus_nominal) > 0) {
            tanggal15.push({ label: 'Fee Finance / Digital Marketing', jumlah: Number(fee.khusus_nominal) })
        }
        if (punyaPeran(k, 'manajemen')) {
            tanggal15.push({
                label: 'Fee Manajemen',
                rumus: `${fee.manajemen_persen || 0}% × laba bersih ${rp(pengaturan.laba_bersih)}`,
                jumlah: persen(pengaturan.laba_bersih, fee.manajemen_persen),
            })
        }

        const totalTanggal1 = tanggal1.reduce((s, x) => s + x.jumlah, 0)
        const totalTanggal15 = tanggal15.reduce((s, x) => s + x.jumlah, 0)
        const potongan = Number(p.potongan || 0)

        return {
            ...k,
            penyesuaian: p,
            tanggal1,
            tanggal15,
            potongan,
            catatan: p.catatan,
            total_tanggal_1: Math.max(0, totalTanggal1 - potongan), // potongan diambil dari pembayaran tanggal 1
            total_tanggal_15: totalTanggal15,
            total: Math.max(0, totalTanggal1 + totalTanggal15 - potongan),
            tidak_masuk_laporan: karyawanKhusus(k),
            rincian_omzet: rekap.rincianDokter[k.id] || [],
        }
    })

    const masukLaporan = karyawan.filter((k) => !k.tidak_masuk_laporan)
    const ringkasan = {
        total_gaji: masukLaporan.reduce((s, k) => s + k.total, 0),
        total_tanggal_1: masukLaporan.reduce((s, k) => s + k.total_tanggal_1, 0),
        total_tanggal_15: masukLaporan.reduce((s, k) => s + k.total_tanggal_15, 0),
        total_khusus: karyawan.filter((k) => k.tidak_masuk_laporan).reduce((s, k) => s + k.total, 0),
        uang_masuk: rekap.uangMasuk,
        pajak: rekap.pajak,
        omzet_kategori: rekap.omzetKategori,
        jumlah_karyawan: karyawan.length,
    }

    return respon({ periode, pengaturan, ringkasan, karyawan })
}

export function simpanPenyesuaian(karyawanId, bulan, tahun, data) {
    const kunci = kunciPeriode(bulan, tahun)
    if (pengaturanList[kunci]?.final) return gagal('Gaji periode ini sudah difinalisasi, tidak bisa diubah')
    penyesuaianList = {
        ...penyesuaianList,
        [`${karyawanId}-${kunci}`]: {
            jam_lembur: Number(data.jam_lembur || 0),
            jumlah_reservasi: Number(data.jumlah_reservasi || 0),
            jumlah_rating: Number(data.jumlah_rating || 0),
            bonus: Number(data.bonus || 0),
            potongan: Number(data.potongan || 0),
            catatan: (data.catatan || '').trim(),
        },
    }
    return respon(true)
}

export function simpanPengaturanPeriode(bulan, tahun, data) {
    const kunci = kunciPeriode(bulan, tahun)
    if (pengaturanList[kunci]?.final) return gagal('Gaji periode ini sudah difinalisasi, tidak bisa diubah')
    pengaturanList = {
        ...pengaturanList,
        [kunci]: {
            ...PENGATURAN_KOSONG,
            ...(pengaturanList[kunci] || {}),
            laba_bersih: Number(data.laba_bersih || 0),
            dana_pengembangan: Number(data.dana_pengembangan || 0),
        },
    }
    return respon(pengaturanList[kunci])
}

// Hanya Super Admin (pengecekan akses aslinya nanti di BE / fitur login FE 2)
export function finalisasiPeriode(bulan, tahun, oleh) {
    const kunci = kunciPeriode(bulan, tahun)
    if (pengaturanList[kunci]?.final) return gagal('Periode ini sudah difinalisasi')
    const d = new Date()
    pengaturanList = {
        ...pengaturanList,
        [kunci]: {
            ...PENGATURAN_KOSONG,
            ...(pengaturanList[kunci] || {}),
            final: true,
            difinalkan_pada: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`,
            difinalkan_oleh: oleh,
        },
    }
    return respon(pengaturanList[kunci])
}

export async function getSlipGaji(karyawanId, bulan, tahun) {
    const laporan = await getLaporanGaji(bulan, tahun)
    const slip = laporan.karyawan.find((k) => k.id === karyawanId)
    if (!slip) return null
    return { ...slip, periode: laporan.periode, pengaturan: laporan.pengaturan }
}

function rp(angka) {
    return 'Rp ' + Number(angka || 0).toLocaleString('id-ID')
}