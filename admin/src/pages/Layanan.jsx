import { useEffect, useMemo, useState } from 'react'
import { FiEdit2, FiPlus, FiSearch, FiTrash2, FiX } from 'react-icons/fi'
import {
    getSemuaLayanan, getKategoriLayanan, tambahLayanan, ubahLayanan, ubahStatusLayanan, hapusLayanan,
    getKatalogHarga, ubahHargaKatalog, ubahStatusKatalog,
    JALUR_LAYANAN, MAKS_NAMA, MAKS_KODE, POLA_KODE,
} from '../services/layananService'
import { getPenggunaAktif } from '../services/authService'
import { formatRupiah } from '../utils/format'
import './Tagihan.css'
import './Manajemen.css'

const FORM_KOSONG = { kode: '', nama: '', jalur: '', kategori_id: '' }
const LABEL_JALUR = { medis: 'Medis', grooming: 'Grooming' }

function buatKode(nama) {
    return nama.toLowerCase().replace(/&/g, ' dan ').replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '').slice(0, MAKS_KODE)
}

function Layanan() {
    const superAdmin = getPenggunaAktif().hak_akses === 'super_admin'
    const [list, setList] = useState([])
    const [kategoriList, setKategoriList] = useState([])
    const [loading, setLoading] = useState(true)
    const [keyword, setKeyword] = useState('')
    const [filterKategori, setFilterKategori] = useState('semua')
    const [pesan, setPesan] = useState('')
    const [pesanError, setPesanError] = useState('')

    const [formData, setFormData] = useState(null)
    const [hapusData, setHapusData] = useState(null)

    useEffect(() => {
        Promise.all([getSemuaLayanan(), getKategoriLayanan()])
            .then(([layanan, kategori]) => {
                setList(layanan.data.filter((item) => item.kode !== 'cukur'))
                setKategoriList(kategori.data.filter((item) => item.kode !== 'cukur'))
            })
            .catch((err) => setPesanError(err.message))
            .finally(() => setLoading(false))
    }, [])

    const ringkasan = useMemo(() => ({
        total: list.length,
        aktif: list.filter((l) => l.aktif).length,
        nonaktif: list.filter((l) => !l.aktif).length,
    }), [list])

    const listTampil = list.filter((l) => {
        const cocokKata = l.nama.toLowerCase().includes(keyword.toLowerCase())
        const cocokKategori = filterKategori === 'semua'
            || (filterKategori === 'tanpa' && l.kategori_id == null)
            || String(l.kategori_id) === filterKategori
        return cocokKata && cocokKategori
    })

    function tampilSukses(teks) {
        setPesanError('')
        setPesan(teks)
    }

    function tampilError(err) {
        setPesan('')
        setPesanError(err.message)
    }

    async function handleSimpan(id, data) {
        if (id) {
            const updated = await ubahLayanan(id, data)
            setList((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
            tampilSukses(`Layanan "${updated.nama}" diperbarui`)
        } else {
            const baru = await tambahLayanan(data)
            setList((prev) => [...prev, baru])
            tampilSukses(`Layanan "${baru.nama}" ditambahkan`)
        }
        setFormData(null)
    }

    async function handleToggle(layanan) {
        try {
            const updated = await ubahStatusLayanan(layanan.id, !layanan.aktif)
            setList((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
            tampilSukses(`Layanan "${updated.nama}" ${updated.aktif ? 'diaktifkan' : 'dinonaktifkan'}`)
        } catch (err) {
            tampilError(err)
        }
    }

    async function handleHapus() {
        const target = hapusData
        setHapusData(null)
        try {
            await hapusLayanan(target.id)
            setList((prev) => prev.filter((l) => l.id !== target.id))
            tampilSukses(`Layanan "${target.nama}" dihapus`)
        } catch (err) {
            tampilError(err)
        }
    }

    return (
        <div className="tagihan-page">
            <div className="page-header">
                <div>
                    <h1>Manajemen Layanan</h1>
                    <p>Atur layanan klinik beserta kategori dan jalur booking. Harga diatur di daftar harga di bawah</p>
                </div>
                {superAdmin && (
                    <button className="btn-primary btn-icon" onClick={() => setFormData(FORM_KOSONG)}>
                        <FiPlus /> Tambah Layanan
                    </button>
                )}
            </div>

            {pesan && (
                <div className="alert-sukses">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup"><FiX /></button>
                </div>
            )}
            {pesanError && (
                <div className="alert-sukses alert-error">
                    <span>{pesanError}</span>
                    <button onClick={() => setPesanError('')} aria-label="Tutup"><FiX /></button>
                </div>
            )}

            <div className="ringkasan-grid">
                <div className="ringkasan-card"><span>Total Layanan</span><strong>{ringkasan.total}</strong></div>
                <div className="ringkasan-card"><span>Aktif</span><strong>{ringkasan.aktif}</strong></div>
                <div className="ringkasan-card"><span>Nonaktif</span><strong>{ringkasan.nonaktif}</strong></div>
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
                        {kategoriList.map((k) => <option key={k.id} value={String(k.id)}>{k.nama}</option>)}
                        <option value="tanpa">Tanpa kategori (Tindakan)</option>
                    </select>
                </div>

                <div className="table-wrap">
                    <table className="tabel">
                        <thead>
                            <tr>
                                <th>Nama Layanan</th>
                                <th>Kategori</th>
                                <th>Jalur</th>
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
                                        {l.kategori_nama
                                            ? <span className="chip-kategori">{l.kategori_nama}</span>
                                            : <small className="kategori">Tindakan</small>}
                                    </td>
                                    <td>{LABEL_JALUR[l.jalur] ?? <small className="kategori">-</small>}</td>
                                    <td>
                                        <label className="switch" title={l.aktif ? 'Nonaktifkan' : 'Aktifkan'}>
                                            <input type="checkbox" checked={l.aktif} disabled={!superAdmin} onChange={() => handleToggle(l)} />
                                            <span className="switch-track"><span className="switch-bulat" /></span>
                                            <span className="switch-teks">{l.aktif ? 'Aktif' : 'Nonaktif'}</span>
                                        </label>
                                    </td>
                                    <td className="kanan">
                                        {superAdmin && <div className="aksi-baris">
                                            <button className="btn-outline" onClick={() => setFormData(l)}>
                                                <FiEdit2 /> Edit
                                            </button>
                                            <button className="btn-hapus" onClick={() => setHapusData(l)} aria-label={`Hapus ${l.nama}`}>
                                                <FiTrash2 />
                                            </button>
                                        </div>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="catatan-bawah">
                    Layanan di sini dipakai untuk booking dan perhitungan gaji. Harga tagihan diambil dari daftar harga di bawah.
                    Layanan yang sudah pernah dipakai di booking atau tagihan tidak bisa dihapus, cukup dinonaktifkan.
                </p>
            </div>

            <KatalogHarga superAdmin={superAdmin} onSukses={tampilSukses} onError={tampilError} />

            {formData && (
                <FormLayanan
                    awal={formData}
                    kategoriList={kategoriList}
                    onClose={() => setFormData(null)}
                    onSimpan={handleSimpan}
                />
            )}

            {hapusData && (
                <div className="modal-overlay" onClick={() => setHapusData(null)}>
                    <div className="modal modal-kecil" onClick={(e) => e.stopPropagation()}>
                        <h2>Hapus layanan?</h2>
                        <p>
                            <strong>{hapusData.nama}</strong> akan dihapus dari daftar layanan.
                            Kalau sudah pernah dipakai di booking/tagihan, hapus akan ditolak — nonaktifkan saja.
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

function FormLayanan({ awal, kategoriList, onClose, onSimpan }) {
    const modeEdit = Boolean(awal.id)
    const [data, setData] = useState({
        kode: awal.kode || '',
        nama: awal.nama || '',
        jalur: awal.jalur || '',
        kategori_id: awal.kategori_id == null ? '' : String(awal.kategori_id),
    })
    const [kodeDiubahManual, setKodeDiubahManual] = useState(false)
    const [error, setError] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)

    function ubah(field, value) {
        setData((prev) => {
            const next = { ...prev, [field]: value }
            if (field === 'nama' && !modeEdit && !kodeDiubahManual) next.kode = buatKode(value)
            return next
        })
    }

    async function submit(e) {
        e.preventDefault()
        const nama = data.nama.trim()
        if (!nama) return setError('Nama layanan wajib diisi')
        if (!modeEdit && !POLA_KODE.test(data.kode)) {
            return setError('Kode hanya boleh huruf kecil, angka, dan garis bawah (_)')
        }

        const body = {
            nama,
            jalur: data.jalur || null,
            kategori_id: data.kategori_id === '' ? null : Number(data.kategori_id),
        }
        if (!modeEdit) body.kode = data.kode

        setMenyimpan(true)
        try {
            await onSimpan(awal.id, body)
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
                    <input maxLength={MAKS_NAMA} value={data.nama} onChange={(e) => ubah('nama', e.target.value)} autoFocus />
                </label>
                {!modeEdit && (
                    <label className="field">
                        Kode *
                        <input
                            maxLength={MAKS_KODE}
                            value={data.kode}
                            onChange={(e) => {
                                setKodeDiubahManual(true)
                                ubah('kode', e.target.value.toLowerCase())
                            }}
                        />
                        <small>Terisi otomatis dari nama. Dipakai chatbot & booking, tidak bisa diubah setelah disimpan</small>
                    </label>
                )}
                <label className="field">
                    Kategori
                    <select value={data.kategori_id} onChange={(e) => ubah('kategori_id', e.target.value)}>
                        <option value="">Tanpa kategori (Tindakan)</option>
                        {kategoriList.map((k) => <option key={k.id} value={String(k.id)}>{k.nama}</option>)}
                    </select>
                    <small>Dipakai untuk perhitungan fee gaji</small>
                </label>
                <label className="field">
                    Jalur Booking
                    <select value={data.jalur} onChange={(e) => ubah('jalur', e.target.value)}>
                        {JALUR_LAYANAN.map((j) => <option key={j.value} value={j.value}>{j.label}</option>)}
                    </select>
                    <small>Menentukan kapasitas slot booking yang dicek</small>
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

function namaKategori(kode) {
    return String(kode || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

function KatalogHarga({ superAdmin, onSukses, onError }) {
    const [list, setList] = useState([])
    const [loading, setLoading] = useState(true)
    const [keyword, setKeyword] = useState('')
    const [filterKategori, setFilterKategori] = useState('semua')
    const [editData, setEditData] = useState(null)

    useEffect(() => {
        getKatalogHarga()
            .then((hasil) => setList(hasil.data))
            .catch((err) => onError(err))
            .finally(() => setLoading(false))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const kategoriList = useMemo(() => [...new Set(list.map((l) => l.kategori))].sort(), [list])
    const perluKonfirmasi = list.filter((l) => l.aktif && l.harga == null).length

    const listTampil = list.filter((l) => {
        const cocokKata = l.nama.toLowerCase().includes(keyword.toLowerCase())
        const cocokKategori = filterKategori === 'semua' || l.kategori === filterKategori
        return cocokKata && cocokKategori
    })

    async function handleSimpan(id, harga) {
        const updated = await ubahHargaKatalog(id, harga)
        setList((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
        onSukses(`Harga "${updated.nama}" diperbarui`)
        setEditData(null)
    }

    async function handleToggle(item) {
        try {
            const updated = await ubahStatusKatalog(item.id, !item.aktif)
            setList((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
            onSukses(`"${updated.nama}" ${updated.aktif ? 'diaktifkan' : 'dinonaktifkan'}`)
        } catch (err) {
            onError(err)
        }
    }

    return (
        <div className="card" style={{ marginTop: 24 }}>
            <div className="page-header">
                <div>
                    <h2 className="card-title">Daftar Harga</h2>
                    <p>
                        Sumber harga untuk tagihan dan chatbot, jadi satu perubahan berlaku di keduanya.
                        {perluKonfirmasi > 0 && ` ${perluKonfirmasi} item belum punya harga dan belum bisa ditagih.`}
                    </p>
                </div>
            </div>

            <div className="toolbar">
                <div className="search-box">
                    <FiSearch />
                    <input
                        type="text"
                        placeholder="Cari nama item"
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                    />
                </div>
                <select
                    className="select-filter"
                    value={filterKategori}
                    onChange={(e) => setFilterKategori(e.target.value)}
                    aria-label="Filter kategori harga"
                >
                    <option value="semua">Semua Kategori</option>
                    {kategoriList.map((k) => <option key={k} value={k}>{namaKategori(k)}</option>)}
                </select>
            </div>

            <div className="table-wrap">
                <table className="tabel">
                    <thead>
                        <tr>
                            <th>Nama Item</th>
                            <th>Kategori</th>
                            <th>Spesies</th>
                            <th className="kanan">Harga</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && <tr><td colSpan="6" className="kosong">Memuat data...</td></tr>}
                        {!loading && listTampil.length === 0 && (
                            <tr><td colSpan="6" className="kosong">
                                {list.length === 0 ? 'Daftar harga masih kosong. Jalankan npm run seed-harga di backend' : 'Tidak ada item yang cocok'}
                            </td></tr>
                        )}
                        {listTampil.map((l) => (
                            <tr key={l.id} className={l.aktif ? '' : 'baris-nonaktif'}>
                                <td className="tebal">{l.nama}</td>
                                <td><span className="chip-kategori">{namaKategori(l.kategori)}</span></td>
                                <td>{(l.spesies || []).join(', ')}</td>
                                <td className="kanan">
                                    {l.harga == null
                                        ? <small className="teks-error">Belum diisi</small>
                                        : <>{formatRupiah(l.harga)}{l.satuan && <small> / {l.satuan.replace(/^per\s+/i, '')}</small>}</>}
                                </td>
                                <td>
                                    <label className="switch" title={l.aktif ? 'Nonaktifkan' : 'Aktifkan'}>
                                        <input type="checkbox" checked={l.aktif} disabled={!superAdmin} onChange={() => handleToggle(l)} />
                                        <span className="switch-track"><span className="switch-bulat" /></span>
                                        <span className="switch-teks">{l.aktif ? 'Aktif' : 'Nonaktif'}</span>
                                    </label>
                                </td>
                                <td className="kanan">
                                    {superAdmin && (
                                        <button className="btn-outline" onClick={() => setEditData(l)}>
                                            <FiEdit2 /> Ubah Harga
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="catatan-bawah">
                Harga baru hanya berlaku untuk tagihan berikutnya, tagihan lama tidak berubah.
                Mengosongkan harga membuat item belum bisa ditagih. Item nonaktif tidak muncul di pilihan tagihan
                dan tidak dijawab chatbot. Menjalankan npm run seed-harga akan mengaktifkan kembali semua item yang ada di file JSON.
            </p>

            {editData && (
                <FormHargaKatalog awal={editData} onClose={() => setEditData(null)} onSimpan={handleSimpan} />
            )}
        </div>
    )
}

function FormHargaKatalog({ awal, onClose, onSimpan }) {
    const [harga, setHarga] = useState(awal.harga == null ? '' : String(awal.harga))
    const [error, setError] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)

    async function submit(e) {
        e.preventDefault()
        if (harga !== '' && (!Number.isInteger(Number(harga)) || Number(harga) < 0)) {
            return setError('Harga harus bilangan bulat dan tidak boleh minus')
        }
        setMenyimpan(true)
        try {
            await onSimpan(awal.id, harga === '' ? null : Number(harga))
        } catch (err) {
            setError(err.message)
            setMenyimpan(false)
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <form className="modal modal-kecil" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
                <div className="modal-header">
                    <h2>Ubah Harga</h2>
                    <button type="button" className="btn-tutup" onClick={onClose} aria-label="Tutup"><FiX /></button>
                </div>
                <p><strong>{awal.nama}</strong></p>
                <label className="field">
                    Harga (Rp)
                    <input type="number" min="0" step="1" value={harga} onChange={(e) => setHarga(e.target.value)} autoFocus />
                    <small>Kosongkan = perlu konfirmasi, belum bisa masuk tagihan</small>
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