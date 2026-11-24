import { getLayananAktif } from './layananService'
import { getDokterAktif, cariKaryawan } from './karyawanService'

export const STATUS = {
    menunggu_pembayaran: 'Belum Dibayar',
    deposit: 'Deposit',
    dibayar: 'Lunas',
}

export const JENIS_HEWAN = ['Kucing', 'Anjing', 'Kelinci', 'Hamster']

let pasienList = []
let tagihanList = []

export function hitungKotor(item) {
    return Number(item.harga || 0) * Number(item.qty || 0)
}

export function hitungPotongan(item) {
    const kotor = hitungKotor(item)
    const potongan = item.diskonTipe === '%'
        ? kotor * Number(item.diskon || 0) / 100
        : Number(item.diskon || 0)
    return Math.min(kotor, Math.max(0, Math.round(potongan)))
}

export function hitungSubtotal(item) {
    return hitungKotor(item) - hitungPotongan(item)
}

export function hitungTotal(items) {
    return items.reduce((sum, item) => sum + hitungSubtotal(item), 0)
}

export function hitungTotalDiskon(items) {
    return items.reduce((sum, item) => sum + hitungPotongan(item), 0)
}

export function statusDariPembayaran(total, jumlahDibayar) {
    if (total <= 0) return 'dibayar'
    if (jumlahDibayar <= 0) return 'menunggu_pembayaran'
    if (jumlahDibayar < total) return 'deposit'
    return 'dibayar'
}

export function sudahFinal(tagihan) {
    return tagihan.status === 'dibayar'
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

function rapikanItems(items) {
    return items.map((item) => ({ ...item, subtotal: hitungSubtotal(item) }))
}

function hitungUlang(t) {
    const total = hitungTotal(t.items)
    const jumlahDibayar = Math.min(total, t.riwayat_bayar.reduce((sum, b) => sum + b.jumlah, 0))
    const status = statusDariPembayaran(total, jumlahDibayar)
    return {
        ...t,
        total,
        total_diskon: hitungTotalDiskon(t.items),
        jumlah_dibayar: jumlahDibayar,
        sisa: total - jumlahDibayar,
        status,
        paid_at: status === 'dibayar' ? (t.paid_at || waktuSekarang()) : null,
    }
}

function simpan(tagihan) {
    const ada = tagihanList.some((t) => t.id === tagihan.id)
    tagihanList = ada
        ? tagihanList.map((t) => (t.id === tagihan.id ? tagihan : t))
        : [...tagihanList, tagihan]
    return tagihan
}

export function getTagihanList() {
    const hasil = [...tagihanList].sort((a, b) =>
        (b.date + b.invoice_no).localeCompare(a.date + a.invoice_no)
    )
    return respon(hasil)
}

export function getTagihan(id) {
    const t = tagihanList.find((x) => x.id === id)
    if (!t) return gagal('Tagihan tidak ditemukan')
    return respon(t)
}

export function getLayananList() {
    return getLayananAktif()
}

export function getDokterList() {
    return getDokterAktif()
}

export function getPasienList() {
    return respon(pasienList)
}

export function tambahPasien(data) {
    const pasienBaru = {
        id: 'P' + Date.now(),
        code: buatKodeHewan(),
        patient_no: `PSN-${String(pasienList.length + 1).padStart(3, '0')}`,
        registered_at: new Date().toISOString(),
        ...data,
    }
    pasienList = [...pasienList, pasienBaru]
    return respon(pasienBaru)
}

export function createTagihan(data) {
    const pasien = pasienList.find((p) => p.id === data.patient_id)
    const dokter = cariKaryawan(data.dokter_id)
    const tanggal = hariIni()
    const items = rapikanItems(data.items)
    const total = hitungTotal(items)
    const bayarAwal = Math.min(total, Number(data.bayar_awal || 0))

    const tagihanBaru = hitungUlang({
        id: 'T' + Date.now(),
        invoice_no: buatNomorInvoice(tanggal),
        date: tanggal,
        patient_id: pasien.id,
        patient_name: pasien.name,
        owner_name: pasien.owner_name,
        owner_phone: pasien.owner_phone,
        dokter_id: dokter.id,
        dokter_nama: dokter.nama,
        items,
        riwayat_bayar: bayarAwal > 0 ? [{ jumlah: bayarAwal, waktu: waktuSekarang() }] : [],
        paid_at: null,
    })
    return respon(simpan(tagihanBaru))
}

export function updateTagihan(id, data) {
    const lama = tagihanList.find((t) => t.id === id)
    if (!lama) return gagal('Tagihan tidak ditemukan')
    if (sudahFinal(lama)) return gagal('Tagihan sudah lunas (final), tidak bisa diedit')

    const items = rapikanItems(data.items)
    if (hitungTotal(items) < lama.jumlah_dibayar) {
        return gagal('Total baru lebih kecil dari uang yang sudah dibayar')
    }

    const dokter = cariKaryawan(data.dokter_id)
    const baru = hitungUlang({
        ...lama,
        dokter_id: dokter.id,
        dokter_nama: dokter.nama,
        items,
    })
    return respon(simpan(baru))
}

export function tambahPembayaran(id, jumlah) {
    const lama = tagihanList.find((t) => t.id === id)
    if (!lama) return gagal('Tagihan tidak ditemukan')
    if (sudahFinal(lama)) return gagal('Tagihan sudah lunas')

    const nominal = Math.min(Number(jumlah), lama.sisa)
    if (!(nominal > 0)) return gagal('Jumlah pembayaran tidak valid')

    const baru = hitungUlang({
        ...lama,
        riwayat_bayar: [...lama.riwayat_bayar, { jumlah: nominal, waktu: waktuSekarang() }],
    })
    return respon(simpan(baru))
}

export function tandaiLunas(id) {
    const t = tagihanList.find((x) => x.id === id)
    if (!t) return gagal('Tagihan tidak ditemukan')
    return tambahPembayaran(id, t.sisa)
}