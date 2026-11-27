import { useEffect, useMemo, useState } from 'react'
import { FiEdit2, FiPlus, FiSearch, FiTrash2, FiX } from 'react-icons/fi'
import {
    getSemuaLayanan, tambahLayanan, ubahLayanan, ubahStatusLayanan, hapusLayanan, KATEGORI_LAYANAN, KATEGORI_WAJIB_CATATAN,
} from '../services/layananService'
import { formatRupiah } from '../utils/format'
import './Tagihan.css'
import './Manajemen.css'

const FORM_KOSONG = { nama: '', kategori: KATEGORI_LAYANAN[0], catatan: '', harga: '' }

function Layanan() {
    const [list, setList] = useState([])
    const [loading, setLoading] = useState(true)
    const [keyword, setKeyword] = useState('')
    const [filterKategori, setFilterKategori] = useState('semua')
    const [pesan, setPesan] = useState('')

    const [formData, setFormData] = useState(null)
    const [hapusData, setHapusData] = useState(null)

    useEffect(() => {
        getSemuaLayanan().then((data) => {
            setList(data)
            setLoading(false)
        })
    }, [])

    const ringkasan = useMemo(() => ({
        total: list.length,
        aktif: list.filter((l) => l.aktif).length,
        nonaktif: list.filter((l) => !l.aktif).length,
        kategori: new Set(list.map((l) => l.kategori)).size,
    }), [list])

    const listTampil = list.filter((l) => {
        const cocokKata = l.nama.toLowerCase().includes(keyword.toLowerCase())
        const cocokKategori = filterKategori === 'semua' || l.kategori === filterKategori
        return cocokKata && cocokKategori
    })

    async function handleSimpan(data) {
        if (data.id) {
            const updated = await ubahLayanan(data.id, data)
            setList((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
            setPesan(`Layanan "${updated.nama}" diperbarui`)
        } else {
            const baru = await tambahLayanan(data)
            setList((prev) => [...prev, baru])
            setPesan(`Layanan "${baru.nama}" ditambahkan`)
        }
        setFormData(null)
    }

    async function handleToggle(layanan) {
        const updated = await ubahStatusLayanan(layanan.id, !layanan.aktif)
        setList((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
        setPesan(`Layanan "${updated.nama}" ${updated.aktif ? 'diaktifkan' : 'dinonaktifkan'}`)
    }

    async function handleHapus() {
        await hapusLayanan(hapusData.id)
        setList((prev) => prev.filter((l) => l.id !== hapusData.id))
        setPesan(`Layanan "${hapusData.nama}" dihapus`)
        setHapusData(null)
    }

    return (
        <div className="tagihan-page">
            <div className="page-header">
                <div>
                    <h1>Manajemen Layanan</h1>
                    <p>Atur layanan dan obat yang tersedia beserta kategori dan harganya</p>
                </div>
                <button className="btn-primary btn-icon" onClick={() => setFormData(FORM_KOSONG)}>
                    <FiPlus /> Tambah Layanan
                </button>
            </div>

            {pesan && (
                <div className="alert-sukses">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup"><FiX /></button>
                </div>
            )}

            <div className="ringkasan-grid">
                <div className="ringkasan-card"><span>Total Layanan</span><strong>{ringkasan.total}</strong></div>
                <div className="ringkasan-card"><span>Aktif</span><strong>{ringkasan.aktif}</strong></div>
                <div className="ringkasan-card"><span>Nonaktif</span><strong>{ringkasan.nonaktif}</strong></div>
                <div className="ringkasan-card"><span>Kategori</span><strong>{ringkasan.kategori}</strong></div>
            </div>

            <div className="card">
                <div className="toolbar">
                    <div className="search-box">
                        <FiSearch />
                        <input
                            type="text"
                            placeholder="Cari nama layanan"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                    <select
                        className="select-filter"
                        value={filterKategori}
                        onChange={(e) => setFilterKategori(e.target.value)}
                        aria-label="Filter kategori"
                    >
                        <option value="semua">Semua Kategori</option>
                        {KATEGORI_LAYANAN.map((k) => <option key={k}>{k}</option>)}
                    </select>
                </div>

                <div className="table-wrap">
                    <table className="tabel">
                        <thead>
                            <tr>
                                <th>Nama Layanan</th>
                                <th>Kategori</th>
                                <th className="kanan">Harga</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && <tr><td colSpan="5" className="kosong">Memuat data...</td></tr>}
                            {!loading && listTampil.length === 0 && (
                                <tr><td colSpan="5" className="kosong">
                                    {list.length === 0 ? 'Belum ada layanan' : 'Tidak ada layanan yang cocok'}
                                </td></tr>
                            )}
                            {listTampil.map((l) => (
                                <tr key={l.id} className={l.aktif ? '' : 'baris-nonaktif'}>
                                    <td className="tebal">{l.nama}</td>
                                    <td>
                                        <span className="chip-kategori">{l.kategori}</span>
                                        {l.catatan && <small className="kategori"> · {l.catatan}</small>}
                                    </td>
                                    <td className="kanan">{formatRupiah(l.harga)}</td>
                                    <td>
                                        <label className="switch" title={l.aktif ? 'Nonaktifkan' : 'Aktifkan'}>
                                            <input type="checkbox" checked={l.aktif} onChange={() => handleToggle(l)} />
                                            <span className="switch-track"><span className="switch-bulat" /></span>
                                            <span className="switch-teks">{l.aktif ? 'Aktif' : 'Nonaktif'}</span>
                                        </label>
                                    </td>
                                    <td className="kanan">
                                        <div className="aksi-baris">
                                            <button className="btn-outline" onClick={() => setFormData(l)}>
                                                <FiEdit2 /> Edit
                                            </button>
                                            <button className="btn-hapus" onClick={() => setHapusData(l)} aria-label={`Hapus ${l.nama}`}>
                                                <FiTrash2 />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="catatan-bawah">
                    Layanan nonaktif tidak muncul di pilihan item saat membuat tagihan.
                    Menghapus layanan tidak mengubah tagihan yang sudah dibuat.
                </p>
            </div>

            {formData && (
                <FormLayanan awal={formData} onClose={() => setFormData(null)} onSimpan={handleSimpan} />
            )}

            {hapusData && (
                <div className="modal-overlay" onClick={() => setHapusData(null)}>
                    <div className="modal modal-kecil" onClick={(e) => e.stopPropagation()}>
                        <h2>Hapus layanan?</h2>
                        <p>
                            <strong>{hapusData.nama}</strong> akan dihapus dari daftar layanan.
                            Kalau cuma mau disembunyikan sementara, nonaktifkan saja.
                        </p>
                        <div className="aksi-kanan">
                            <button className="btn-outline" onClick={() => setHapusData(null)}>Batal</button>
                            <button className="btn-bahaya" onClick={handleHapus}>Ya, Hapus</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

function FormLayanan({ awal, onClose, onSimpan }) {
    const [data, setData] = useState({
        ...awal,
        catatan: awal.catatan || '',
        harga: awal.harga === '' ? '' : String(awal.harga),
    })
    const [error, setError] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)
    const modeEdit = Boolean(awal.id)
    const perluCatatan = data.kategori === KATEGORI_WAJIB_CATATAN

    function ubah(field, value) {
        setData({ ...data, [field]: value })
    }

    async function submit(e) {
        e.preventDefault()
        if (!data.nama.trim()) return setError('Nama layanan wajib diisi')
        if (perluCatatan && !data.catatan.trim()) return setError('Kategori Lainnya wajib diberi catatan')
        if (data.harga === '' || Number(data.harga) < 0) return setError('Harga wajib diisi dan tidak boleh minus')

        setMenyimpan(true)
        try {
            await onSimpan(data)
        } catch (err) {
            setError(err.message)
            setMenyimpan(false)
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <form className="modal modal-kecil" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
                <div className="modal-header">
                    <h2>{modeEdit ? 'Edit Layanan' : 'Tambah Layanan'}</h2>
                    <button type="button" className="btn-tutup" onClick={onClose} aria-label="Tutup"><FiX /></button>
                </div>

                <label className="field">
                    Nama Layanan *
                    <input maxLength={100} value={data.nama} onChange={(e) => ubah('nama', e.target.value)} autoFocus />
                </label>
                <label className="field">
                    Kategori *
                    <select value={data.kategori} onChange={(e) => ubah('kategori', e.target.value)}>
                        {KATEGORI_LAYANAN.map((k) => <option key={k}>{k}</option>)}
                    </select>
                    <small>Dipakai untuk pengelompokan di tagihan dan perhitungan fee gaji</small>
                </label>
                {perluCatatan && (
                    <label className="field">
                        Catatan *
                        <input
                            maxLength={60}
                            placeholder="Contoh: Obat, Suplemen, Pasir kucing"
                            value={data.catatan}
                            onChange={(e) => ubah('catatan', e.target.value)}
                        />
                    </label>
                )}
                <label className="field">
                    Harga (Rp) *
                    <input type="number" min="0" value={data.harga} onChange={(e) => ubah('harga', e.target.value)} />
                    {modeEdit && <small>Harga baru hanya berlaku untuk tagihan berikutnya</small>}
                </label>

                {error && <p className="teks-error">{error}</p>}

                <div className="aksi-kanan">
                    <button type="button" className="btn-outline" onClick={onClose}>Batal</button>
                    <button type="submit" className="btn-primary btn-kecil" disabled={menyimpan}>
                        {menyimpan ? 'Menyimpan...' : 'Simpan'}
                    </button>
                </div>
            </form>
        </div>
    )
}

export default Layanan