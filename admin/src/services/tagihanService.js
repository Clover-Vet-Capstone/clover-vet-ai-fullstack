import { getLayananAktif, getBarangAktif } from './layananService'
import { getDokterAktif, getGroomerAktif, cariKaryawan } from './karyawanService'

export const STATUS = {
    menunggu_pembayaran: 'Belum Dibayar',
    deposit: 'Deposit',
    lunas_bersyarat: 'Lunas Bersyarat',
    dibayar: 'Lunas',
}

export const METODE_BAYAR = {
    cash: 'Cash',
    qris: 'QRIS',
    transfer: 'Transfer',
    debit_mandiri: 'Debit Mandiri',
    debit_lain: 'Debit Bank Lain',
    kartu_kredit: 'Kartu Kredit',
}

export const PAJAK_METODE = {
    debit_mandiri: 0.15,
    debit_lain: 1,
}

export const KETERANGAN_BAYAR = {
    dp: 'DP',
    pelunasan: 'Pelunasan',
    lunas: 'Lunas',
    lunas_bersyarat: 'Lunas Bersyarat',
    penyelesaian_lunas_bersyarat: 'Penyelesaian Lunas Bersyarat',
}

export const JENIS_HEWAN = ['Kucing', 'Anjing', 'Kelinci', 'Hamster']

export const PASIEN_CONTOH = [
    { id: 'demo-1', name: 'Mochi', species: 'Kucing', owner_name: 'Rina', owner_phone: '081234567890' },
    { id: 'demo-2', name: 'Bolu', species: 'Anjing', owner_name: 'Dewi', owner_phone: '081298765432' },
    { id: 'demo-3', name: 'Oyen', species: 'Kucing', owner_name: 'Andi', owner_phone: '081377766655' },
    { id: 'demo-4', name: 'Luna', species: 'Kelinci', owner_name: 'Nadia', owner_phone: '081211122233' },
]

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

export function hitungPajak(jumlah, metode) {
    return Math.round(Number(jumlah || 0) * (PAJAK_METODE[metode] || 0) / 100)
}

export function statusDariPembayaran(total, jumlahDibayar, adaBersyarat = false) {
    if (total <= 0) return 'dibayar'
    if (jumlahDibayar >= total) return 'dibayar'
    if (adaBersyarat) return 'lunas_bersyarat'
    if (jumlahDibayar <= 0) return 'menunggu_pembayaran'
    return 'deposit'
}

export function tebakKeterangan(tagihan, nominal, bersyarat) {
    if (tagihan.status === 'lunas_bersyarat') return 'penyelesaian_lunas_bersyarat'
    const sisa = tagihan.sisa ?? tagihan.total
    if (nominal >= sisa) {
        return (tagihan.riwayat_bayar || []).length === 0 ? 'lunas' : 'pelunasan'
    }
    return bersyarat ? 'lunas_bersyarat' : 'dp'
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
    return items.map((item) => ({ ...item, gelombang: item.gelombang || 1, subtotal: hitungSubtotal(item) }))
}

function buatPembayaran(tagihan, nominal, opsi = {}) {
    const metode = opsi.metode || 'cash'
    return {
        jumlah: nominal,
        waktu: waktuSekarang(),
        metode,
        pajak: hitungPajak(nominal, metode),
        keterangan: tebakKeterangan(tagihan, nominal, opsi.bersyarat),
        catatan: (opsi.catatan || '').trim(),
    }
}

function hitungUlang(t) {
    const total = hitungTotal(t.items)
    const jumlahDibayar = Math.min(total, t.riwayat_bayar.reduce((sum, b) => sum + b.jumlah, 0))
    const adaBersyarat = t.riwayat_bayar.some((b) => b.keterangan === 'lunas_bersyarat')
    const status = statusDariPembayaran(total, jumlahDibayar, adaBersyarat)
    return {
        ...t,
        total,
        total_diskon: hitungTotalDiskon(t.items),
        jumlah_dibayar: jumlahDibayar,
        total_pajak: t.riwayat_bayar.reduce((sum, b) => sum + (b.pajak || 0), 0),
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

const KATEGORI_BARANG ={ obat: 'Obat', alat: 'Alat Hewan', makanan: 'Pakan' }

export async function getLayananList() {
    const [layanan, barang] = await Promise.all([getLayananAktif(), getBarangAktif()])
    const itemLayanan = layanan.data
        .filter((l) => l.harga != null)
        .map((l) => ({
            id: `L${l.id}`,
            tipe: 'layanan',
            layanan_id: l.id,
            nama: l.nama,
            kategori: l.kategori_nama ?? 'Tindakan',
            harga: l.harga,
        }))
    const itemBarang = barang.data.map((b) => ({
        id: `B${b.id}`,
        tipe:b.jenis,
        barang_id: b.id,
        nama: b.nama,
        kategori: KATEGORI_BARANG[b.jenis],
        harga: b.harga,
    })) 
    return [...itemLayanan, ...itemBarang]   
}

export function getGroomerList() {
    return getGroomerAktif()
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
    const pasien = [...PASIEN_CONTOH, ...pasienList].find((p) => p.id === data.patient_id)
    const dokter = cariKaryawan(data.dokter_id)
    const tanggal = hariIni()
    const items = rapikanItems(data.items.map((i) => ({ ...i, gelombang: 1 })))
    const total = hitungTotal(items)
    const bayarAwal = Math.min(total, Number(data.bayar_awal || 0))

    const draft = {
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
        riwayat_bayar: [],
        status: 'menunggu_pembayaran',
        total,
        sisa: total,
        paid_at: null,
    }
    if (bayarAwal > 0) {
        draft.riwayat_bayar = [buatPembayaran(draft, bayarAwal, { metode: data.metode_bayar_awal })]
    }
    return respon(simpan(hitungUlang(draft)))
}

export function updateTagihan(id, data) {
    const lama = tagihanList.find((t) => t.id === id)
    if (!lama) return gagal('Tagihan tidak ditemukan')
    if (sudahFinal(lama)) return gagal('Tagihan sudah lunas (final), tidak bisa diedit')

    const gelombangMaks = Math.max(1, ...lama.items.map((i) => i.gelombang || 1))
    const sudahAdaBayar = lama.riwayat_bayar.length > 0
    const itemsBaru = data.items.map((item) => {
        const itemLama = lama.items.find((i) => i.layananId === item.layananId)
        const gelombang = itemLama ? (itemLama.gelombang || 1) : (sudahAdaBayar ? gelombangMaks + 1 : 1)
        return { ...item, gelombang }
    })

    const items = rapikanItems(itemsBaru)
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

export function tambahPembayaran(id, jumlah, opsi = {}) {
    const lama = tagihanList.find((t) => t.id === id)
    if (!lama) return gagal('Tagihan tidak ditemukan')
    if (sudahFinal(lama)) return gagal('Tagihan sudah lunas')

    const nominal = Math.min(Number(jumlah), lama.sisa)
    if (!(nominal > 0)) return gagal('Jumlah pembayaran tidak valid')
    if (opsi.bersyarat && nominal < lama.sisa && !(opsi.catatan || '').trim()) {
        return gagal('Lunas bersyarat wajib diberi catatan syaratnya')
    }

    const baru = hitungUlang({
        ...lama,
        riwayat_bayar: [...lama.riwayat_bayar, buatPembayaran(lama, nominal, opsi)],
    })
    return respon(simpan(baru))
}

export function tandaiLunas(id, opsi = {}) {
    const t = tagihanList.find((x) => x.id === id)
    if (!t) return gagal('Tagihan tidak ditemukan')
    return tambahPembayaran(id, t.sisa, opsi)
}