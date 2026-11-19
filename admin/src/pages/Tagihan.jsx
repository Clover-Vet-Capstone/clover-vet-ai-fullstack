import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FiPlus, FiSearch, FiX } from 'react-icons/fi'
import { getTagihanList, ubahStatusTagihan, hitungSubtotal, STATUS } from '../services/tagihanService'
import { formatRupiah, formatTanggal, formatTanggalJam } from '../utils/format'
import './Tagihan.css'

const FILTER = [
    { value: 'semua', label: 'Semua' },
    { value: 'menunggu_pembayaran', label: STATUS.menunggu_pembayaran },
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
        const dibayar = list.filter((t) => t.status === 'dibayar')
        const menunggu = list.filter((t) => t.status === 'menunggu_pembayaran')
        return {
            jumlah: list.length,
            totalDibayar: dibayar.reduce((sum, t) => sum + t.total, 0),
            jumlahMenunggu: menunggu.length,
            totalMenunggu: menunggu.reduce((sum, t) => sum + t.total, 0),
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

    async function handleTandaiDibayar(id) {
        const updated = await ubahStatusTagihan(id, 'dibayar')
        setList((prev) => prev.map((t) => (t.id === id ? updated : t)))
        setDetail(updated)
        setPesan(`Tagihan ${updated.invoice_no} ditandai sudah dibayar`)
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
                    <span>Sudah Dibayar</span>
                    <strong>{formatRupiah(ringkasan.totalDibayar)}</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Menunggu Pembayaran</span>
                    <strong>{ringkasan.jumlahMenunggu} tagihan</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Belum Dibayar</span>
                    <strong className="teks-merah">{formatRupiah(ringkasan.totalMenunggu)}</strong>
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
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr><td colSpan="7" className="kosong">Memuat data...</td></tr>
                            )}
                            {!loading && listTampil.length === 0 && (
                                <tr><td colSpan="7" className="kosong">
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
                    key={detail.id + detail.status}
                    tagihan={detail}
                    onClose={() => setDetail(null)}
                    onTandaiDibayar={handleTandaiDibayar}
                />
            )}
        </div>
    )
}

function StatusBadge({ status }) {
    const kelas = status === 'dibayar' ? 'badge-dibayar' : 'badge-menunggu'
    return <span className={`badge ${kelas}`}>{STATUS[status]}</span>
}

function DetailTagihan({ tagihan, onClose, onTandaiDibayar }) {
    const [konfirmasi, setKonfirmasi] = useState(false)
    const [menyimpan, setMenyimpan] = useState(false)

    async function tandaiDibayar() {
        setMenyimpan(true)
        await onTandaiDibayar(tagihan.id)
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h2>{tagihan.invoice_no}</h2>
                        <small>{formatTanggal(tagihan.date)}</small>
                    </div>
                    <button className="btn-tutup" onClick={onClose} aria-label="Tutup"><FiX /></button>
                </div>

                <div className="detail-pasien">
                    <div>
                        <small>Pasien</small>
                        <p className="tebal">{tagihan.patient_name}</p>
                    </div>
                    <div>
                        <small>No. HP Pemilik</small>
                        <p className="tebal">{tagihan.owner_phone}</p>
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
                                        ? item.diskonTipe === '%' ? `${item.diskon}%` : formatRupiah(item.diskon)
                                        : '-'}
                                </td>
                                <td className="kanan">{formatRupiah(hitungSubtotal(item))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="total-box">
                    <div><span>Total</span><strong>{formatRupiah(tagihan.total)}</strong></div>
                    {tagihan.paid_at && (
                        <div><span>Dibayar pada</span><span>{formatTanggalJam(tagihan.paid_at)}</span></div>
                    )}
                </div>

                {tagihan.status === 'menunggu_pembayaran' && (
                    <div className="aksi-bayar">
                        {!konfirmasi ? (
                            <button className="btn-primary" onClick={() => setKonfirmasi(true)}>
                                Tandai Sudah Dibayar
                            </button>
                        ) : (
                            <div className="konfirmasi-box">
                                <p>
                                    Tandai tagihan ini sudah dibayar sebesar <strong>{formatRupiah(tagihan.total)}</strong>?
                                </p>
                                <div className="aksi-kanan">
                                    <button className="btn-outline" onClick={() => setKonfirmasi(false)} disabled={menyimpan}>
                                        Batal
                                    </button>
                                    <button className="btn-primary btn-kecil" onClick={tandaiDibayar} disabled={menyimpan}>
                                        {menyimpan ? 'Menyimpan...' : 'Ya, Sudah Dibayar'}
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