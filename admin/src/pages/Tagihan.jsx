import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FiDownload, FiEdit2, FiLock, FiPlus, FiSearch, FiX } from 'react-icons/fi'
import {
    getTagihanList, tambahPembayaran, tandaiLunas, hitungKotor, hitungPotongan, hitungSubtotal,
    sudahFinal, STATUS,
} from '../services/tagihanService'
import { downloadInvoicePdf } from '../utils/invoicePdf'
import { formatRupiah, formatTanggal, formatTanggalJam } from '../utils/format'
import './Tagihan.css'

const FILTER = [
    { value: 'semua', label: 'Semua' },
    { value: 'menunggu_pembayaran', label: STATUS.menunggu_pembayaran },
    { value: 'deposit', label: STATUS.deposit },
    { value: 'dibayar', label: STATUS.dibayar },
]

function Tagihan() {
    const location = useLocation()
    const navigate = useNavigate()

    const [list, setList] = useState([])
    const [loading, setLoading] = useState(true)
    const [keyword, setKeyword] = useState('')
    const [filterStatus, setFilterStatus] = useState('semua')
    const [detail, setDetail] = useState(null)
    const [pesan, setPesan] = useState(location.state?.pesan || '')

    useEffect(() => {
        getTagihanList().then((data) => {
            setList(data)
            setLoading(false)
        })
    }, [])

    useEffect(() => {
        if (location.state?.pesan) navigate(location.pathname, { replace: true })
    }, [location, navigate])

    const ringkasan = useMemo(() => {
        const deposit = list.filter((t) => t.status === 'deposit')
        return {
            jumlah: list.length,
            uangMasuk: list.reduce((sum, t) => sum + t.jumlah_dibayar, 0),
            jumlahDeposit: deposit.length,
            totalDeposit: deposit.reduce((sum, t) => sum + t.jumlah_dibayar, 0),
            belumDibayar: list.reduce((sum, t) => sum + t.sisa, 0),
        }
    }, [list])

    const listTampil = list.filter((t) => {
        const kata = keyword.toLowerCase()
        const cocokKata =
            t.invoice_no.toLowerCase().includes(kata) ||
            t.patient_name.toLowerCase().includes(kata) ||
            t.owner_phone.includes(kata) ||
            (t.dokter_nama || '').toLowerCase().includes(kata)
        const cocokStatus = filterStatus === 'semua' || t.status === filterStatus
        return cocokKata && cocokStatus
    })

    function perbarui(updated, teks) {
        setList((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
        setDetail(updated)
        setPesan(teks)
    }

    async function handleBayar(id, jumlah) {
        const updated = await tambahPembayaran(id, jumlah)
        perbarui(updated, updated.status === 'dibayar'
            ? `Tagihan ${updated.invoice_no} lunas`
            : `Deposit ${formatRupiah(jumlah)} untuk ${updated.invoice_no} dicatat. Sisa ${formatRupiah(updated.sisa)}`)
    }

    async function handleLunas(id) {
        const updated = await tandaiLunas(id)
        perbarui(updated, `Tagihan ${updated.invoice_no} lunas`)
    }

    return (
        <div className="tagihan-page">
            <div className="page-header">
                <div>
                    <h1>Tagihan</h1>
                    <p>Kelola tagihan dan status pembayaran pasien</p>
                </div>
                <Link to="/tagihan/baru" className="btn-primary btn-icon">
                    <FiPlus /> Buat Tagihan
                </Link>
            </div>

            {pesan && (
                <div className="alert-sukses">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup"><FiX /></button>
                </div>
            )}

            <div className="ringkasan-grid">
                <div className="ringkasan-card">
                    <span>Total Tagihan</span>
                    <strong>{ringkasan.jumlah}</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Uang Masuk</span>
                    <strong>{formatRupiah(ringkasan.uangMasuk)}</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Tagihan Deposit</span>
                    <strong>{ringkasan.jumlahDeposit} tagihan</strong>
                    <small>{formatRupiah(ringkasan.totalDeposit)} sudah masuk</small>
                </div>
                <div className="ringkasan-card">
                    <span>Total Belum Dibayar</span>
                    <strong className="teks-merah">{formatRupiah(ringkasan.belumDibayar)}</strong>
                </div>
            </div>

            <div className="card">
                <div className="toolbar">
                    <div className="search-box">
                        <FiSearch />
                        <input
                            type="text"
                            placeholder="Cari no. tagihan, nama hewan, no. HP, atau dokter"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                    <div className="filter-status">
                        {FILTER.map((f) => (
                            <button
                                key={f.value}
                                className={filterStatus === f.value ? 'aktif' : ''}
                                onClick={() => setFilterStatus(f.value)}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="table-wrap">
                    <table className="tabel">
                        <thead>
                            <tr>
                                <th>No. Tagihan</th>
                                <th>Tanggal</th>
                                <th>Pasien</th>
                                <th>Dokter</th>
                                <th className="kanan">Total</th>
                                <th className="kanan">Sisa</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr><td colSpan="8" className="kosong">Memuat data...</td></tr>
                            )}
                            {!loading && listTampil.length === 0 && (
                                <tr><td colSpan="8" className="kosong">
                                    {list.length === 0 ? 'Belum ada tagihan' : 'Tidak ada tagihan yang cocok'}
                                </td></tr>
                            )}
                            {listTampil.map((t) => (
                                <tr key={t.id}>
                                    <td className="tebal">{t.invoice_no}</td>
                                    <td>{formatTanggal(t.date)}</td>
                                    <td>
                                        <div className="tebal">{t.patient_name}</div>
                                        <small>{t.owner_phone}</small>
                                    </td>
                                    <td>{t.dokter_nama || '-'}</td>
                                    <td className="kanan">{formatRupiah(t.total)}</td>
                                    <td className={`kanan ${t.sisa > 0 ? 'teks-merah' : ''}`}>
                                        {t.sisa > 0 ? formatRupiah(t.sisa) : '-'}
                                    </td>
                                    <td><StatusBadge status={t.status} /></td>
                                    <td className="kanan">
                                        <button className="btn-outline" onClick={() => setDetail(t)}>
                                            Detail
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {detail && (
                <DetailTagihan
                    key={detail.id + detail.status + detail.jumlah_dibayar}
                    tagihan={detail}
                    onClose={() => setDetail(null)}
                    onBayar={handleBayar}
                    onLunas={handleLunas}
                    onEdit={() => navigate(`/tagihan/${detail.id}/edit`)}
                />
            )}
        </div>
    )
}

export function StatusBadge({ status }) {
    const kelas = {
        dibayar: 'badge-dibayar',
        deposit: 'badge-deposit',
        menunggu_pembayaran: 'badge-menunggu',
    }[status]
    return (
        <span className={`badge ${kelas}`}>
            {status === 'dibayar' && <FiLock className="badge-ikon" />}
            {STATUS[status]}
        </span>
    )
}

function DetailTagihan({ tagihan, onClose, onBayar, onLunas, onEdit }) {
    const final = sudahFinal(tagihan)
    const [mode, setMode] = useState(null)
    const [jumlah, setJumlah] = useState('')
    const [error, setError] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)
    const [mengunduh, setMengunduh] = useState(false)

    const kotor = tagihan.items.reduce((sum, item) => sum + hitungKotor(item), 0)

    async function simpanDeposit() {
        const n = Number(jumlah)
        if (!(n > 0)) return setError('Isi jumlah deposit')
        if (n >= tagihan.sisa) return setError('Jumlah sama atau lebih dari sisa. Pakai tombol "Lunasi" saja')
        setMenyimpan(true)
        await onBayar(tagihan.id, n)
    }

    async function lunasi() {
        setMenyimpan(true)
        await onLunas(tagihan.id)
    }

    async function unduh() {
        setMengunduh(true)
        try {
            await downloadInvoicePdf(tagihan)
        } finally {
            setMengunduh(false)
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h2>{tagihan.invoice_no}</h2>
                        <small>{formatTanggal(tagihan.date)}</small>
                    </div>
                    <div className="modal-header-aksi">
                        <button className="btn-outline" onClick={unduh} disabled={mengunduh}>
                            <FiDownload /> {mengunduh ? 'Menyiapkan...' : 'Download PDF'}
                        </button>
                        {!final && (
                            <button className="btn-outline" onClick={onEdit}>
                                <FiEdit2 /> Edit
                            </button>
                        )}
                        <button className="btn-tutup" onClick={onClose} aria-label="Tutup"><FiX /></button>
                    </div>
                </div>

                {final && (
                    <div className="info-final">
                        <FiLock /> Tagihan sudah lunas dan final, jadi tidak bisa diedit lagi.
                    </div>
                )}

                <div className="detail-pasien">
                    <div>
                        <small>Pasien</small>
                        <p className="tebal">{tagihan.patient_name}</p>
                    </div>
                    <div>
                        <small>Pemilik · No. HP</small>
                        <p className="tebal">{tagihan.owner_name ? `${tagihan.owner_name} · ` : ''}{tagihan.owner_phone}</p>
                    </div>
                    <div>
                        <small>Dokter yang Menangani</small>
                        <p className="tebal">{tagihan.dokter_nama || '-'}</p>
                    </div>
                    <div>
                        <small>Status</small>
                        <p><StatusBadge status={tagihan.status} /></p>
                    </div>
                </div>

                <table className="tabel tabel-kecil">
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th className="kanan">Harga</th>
                            <th className="kanan">Qty</th>
                            <th className="kanan">Diskon</th>
                            <th className="kanan">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tagihan.items.map((item, i) => (
                            <tr key={i}>
                                <td>
                                    {item.nama}
                                    <small className="kategori"> · {item.kategori}</small>
                                </td>
                                <td className="kanan">{formatRupiah(item.harga)}</td>
                                <td className="kanan">{item.qty}</td>
                                <td className="kanan">
                                    {Number(item.diskon) > 0
                                        ? item.diskonTipe === '%'
                                            ? `${item.diskon}% (${formatRupiah(hitungPotongan(item))})`
                                            : formatRupiah(hitungPotongan(item))
                                        : '-'}
                                </td>
                                <td className="kanan">{formatRupiah(hitungSubtotal(item))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="total-box">
                    <div><span>Subtotal</span><span>{formatRupiah(kotor)}</span></div>
                    {tagihan.total_diskon > 0 && (
                        <div><span>Diskon</span><span className="teks-hijau">- {formatRupiah(tagihan.total_diskon)}</span></div>
                    )}
                    <div className="garis-atas"><span>Total</span><strong>{formatRupiah(tagihan.total)}</strong></div>
                    <div><span>Sudah Dibayar</span><span>{formatRupiah(tagihan.jumlah_dibayar)}</span></div>
                    <div>
                        <span className="tebal">Sisa Tagihan</span>
                        <strong className={tagihan.sisa > 0 ? 'teks-merah' : ''}>{formatRupiah(tagihan.sisa)}</strong>
                    </div>
                </div>

                {tagihan.riwayat_bayar.length > 0 && (
                    <div className="riwayat-bayar">
                        <small className="tebal">Riwayat Pembayaran</small>
                        {tagihan.riwayat_bayar.map((b, i) => (
                            <div key={i}>
                                <span>{formatTanggalJam(b.waktu)}</span>
                                <span>{formatRupiah(b.jumlah)}</span>
                            </div>
                        ))}
                    </div>
                )}

                {!final && (
                    <div className="aksi-bayar">
                        {mode === null && (
                            <div className="aksi-kanan">
                                <button className="btn-outline" onClick={() => setMode('deposit')}>
                                    Catat Deposit
                                </button>
                                <button className="btn-primary btn-kecil" onClick={() => setMode('lunas')}>
                                    Lunasi {formatRupiah(tagihan.sisa)}
                                </button>
                            </div>
                        )}

                        {mode === 'deposit' && (
                            <div className="konfirmasi-box">
                                <label className="field field-inline">
                                    Jumlah deposit (Rp)
                                    <input
                                        type="number" min="1" autoFocus
                                        value={jumlah}
                                        onChange={(e) => { setJumlah(e.target.value); setError('') }}
                                    />
                                    <small>Sisa saat ini {formatRupiah(tagihan.sisa)}</small>
                                </label>
                                {error && <p className="teks-error">{error}</p>}
                                <div className="aksi-kanan">
                                    <button className="btn-outline" onClick={() => { setMode(null); setError('') }} disabled={menyimpan}>
                                        Batal
                                    </button>
                                    <button className="btn-primary btn-kecil" onClick={simpanDeposit} disabled={menyimpan}>
                                        {menyimpan ? 'Menyimpan...' : 'Simpan Deposit'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {mode === 'lunas' && (
                            <div className="konfirmasi-box">
                                <p>
                                    Terima pelunasan sebesar <strong>{formatRupiah(tagihan.sisa)}</strong>?
                                    Setelah lunas, tagihan <strong>tidak bisa diedit lagi</strong>.
                                </p>
                                <div className="aksi-kanan">
                                    <button className="btn-outline" onClick={() => setMode(null)} disabled={menyimpan}>
                                        Batal
                                    </button>
                                    <button className="btn-primary btn-kecil" onClick={lunasi} disabled={menyimpan}>
                                        {menyimpan ? 'Menyimpan...' : 'Ya, Lunas'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Tagihan