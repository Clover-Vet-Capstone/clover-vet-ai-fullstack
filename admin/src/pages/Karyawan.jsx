import { useEffect, useMemo, useState } from 'react'
import { FiEdit2, FiPlus, FiSearch, FiUserCheck, FiUserX, FiX } from 'react-icons/fi'
import {
    getSemuaKaryawan, tambahKaryawan, ubahKaryawan, nonaktifkanKaryawan, aktifkanKaryawan,
    PERAN, HAK_AKSES, aksesBawaan,
} from '../services/karyawanService'
import { formatRupiah, formatTanggal, normalisasiNoHp, noHpValid } from '../utils/format'
import './Tagihan.css'
import './Manajemen.css'

const FILTER_STATUS = [
    { value: 'aktif', label: 'Aktif' },
    { value: 'nonaktif', label: 'Nonaktif' },
    { value: 'semua', label: 'Semua' },
]

function pad(n) {
    return String(n).padStart(2, '0')
}

function hariIni() {
    const d = new Date()
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function bulanIni(tanggal) {
    return Boolean(tanggal) && tanggal.slice(0, 7) === hariIni().slice(0, 7)
}

const FORM_KOSONG = {
    nama: '', peran: 'dokter', hak_akses: 'dokter', email: '', no_hp: '',
    tanggal_masuk: hariIni(), gaji_pokok: '',
}

function Karyawan() {
    const [list, setList] = useState([])
    const [loading, setLoading] = useState(true)
    const [keyword, setKeyword] = useState('')
    const [filterStatus, setFilterStatus] = useState('aktif')
    const [filterPeran, setFilterPeran] = useState('semua')
    const [pesan, setPesan] = useState('')

    const [formData, setFormData] = useState(null)
    const [keluarData, setKeluarData] = useState(null)

    useEffect(() => {
        getSemuaKaryawan().then((data) => {
            setList(data)
            setLoading(false)
        })
    }, [])

    const ringkasan = useMemo(() => {
        const aktif = list.filter((k) => k.aktif)
        return {
            aktif: aktif.length,
            dokterAktif: aktif.filter((k) => k.peran === 'dokter').length,
            dokterNonaktif: list.filter((k) => k.peran === 'dokter' && !k.aktif).length,
            masuk: list.filter((k) => bulanIni(k.tanggal_masuk)).length,
            keluar: list.filter((k) => bulanIni(k.tanggal_keluar)).length,
        }
    }, [list])

    const listTampil = list
        .filter((k) => {
            const kata = keyword.toLowerCase()
            const cocokKata = k.nama.toLowerCase().includes(kata) || k.email.toLowerCase().includes(kata)
            const cocokStatus = filterStatus === 'semua' || (filterStatus === 'aktif' ? k.aktif : !k.aktif)
            const cocokPeran = filterPeran === 'semua' || k.peran === filterPeran
            return cocokKata && cocokStatus && cocokPeran
        })
        .sort((a, b) => Number(b.aktif) - Number(a.aktif) || a.nama.localeCompare(b.nama))

    function ganti(updated) {
        setList((prev) => prev.map((k) => (k.id === updated.id ? updated : k)))
    }

    async function handleSimpan(data) {
        if (data.id) {
            const updated = await ubahKaryawan(data.id, data)
            ganti(updated)
            setPesan(`Data ${updated.nama} diperbarui`)
        } else {
            const baru = await tambahKaryawan(data)
            setList((prev) => [...prev, baru])
            setPesan(`${baru.nama} ditambahkan sebagai ${PERAN[baru.peran]}`)
        }
        setFormData(null)
    }

    async function handleNonaktifkan(karyawan, tanggal) {
        const updated = await nonaktifkanKaryawan(karyawan.id, tanggal)
        ganti(updated)
        setKeluarData(null)
        setPesan(`${updated.nama} dinonaktifkan (keluar ${formatTanggal(tanggal)})`)
    }

    async function handleAktifkan(karyawan) {
        const updated = await aktifkanKaryawan(karyawan.id)
        ganti(updated)
        setPesan(`${updated.nama} diaktifkan kembali`)
    }

    return (
        <div className="tagihan-page">
            <div className="page-header">
                <div>
                    <h1>Manajemen Karyawan</h1>
                    <p>Kelola data karyawan, status aktif, dan hak akses akun</p>
                </div>
                <button className="btn-primary btn-icon" onClick={() => setFormData(FORM_KOSONG)}>
                    <FiPlus /> Tambah Karyawan
                </button>
            </div>

            {pesan && (
                <div className="alert-sukses">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup"><FiX /></button>
                </div>
            )}

            <div className="ringkasan-grid">
                <div className="ringkasan-card">
                    <span>Karyawan Aktif</span>
                    <strong>{ringkasan.aktif}</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Dokter Aktif</span>
                    <strong>{ringkasan.dokterAktif}</strong>
                    <small>{ringkasan.dokterNonaktif} dokter nonaktif</small>
                </div>
                <div className="ringkasan-card">
                    <span>Masuk Bulan Ini</span>
                    <strong>{ringkasan.masuk}</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Keluar Bulan Ini</span>
                    <strong>{ringkasan.keluar}</strong>
                </div>
            </div>

            <div className="card">
                <div className="toolbar">
                    <div className="search-box">
                        <FiSearch />
                        <input
                            type="text"
                            placeholder="Cari nama atau email"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                    <div className="toolbar-kanan">
                        <div className="filter-status">
                            {FILTER_STATUS.map((f) => (
                                <button
                                    key={f.value}
                                    className={filterStatus === f.value ? 'aktif' : ''}
                                    onClick={() => setFilterStatus(f.value)}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                        <select
                            className="select-filter"
                            value={filterPeran}
                            onChange={(e) => setFilterPeran(e.target.value)}
                            aria-label="Filter peran"
                        >
                            <option value="semua">Semua Peran</option>
                            {Object.entries(PERAN).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="table-wrap">
                    <table className="tabel">
                        <thead>
                            <tr>
                                <th>Nama</th>
                                <th>Peran</th>
                                <th>Hak Akses</th>
                                <th>Masuk</th>
                                <th>Keluar</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && <tr><td colSpan="7" className="kosong">Memuat data...</td></tr>}
                            {!loading && listTampil.length === 0 && (
                                <tr><td colSpan="7" className="kosong">Tidak ada karyawan yang cocok</td></tr>
                            )}
                            {listTampil.map((k) => (
                                <tr key={k.id} className={k.aktif ? '' : 'baris-nonaktif'}>
                                    <td>
                                        <div className="tebal">{k.nama}</div>
                                        <small>{k.email}</small>
                                    </td>
                                    <td><span className={`chip-kategori ${k.peran === 'dokter' ? '' : 'chip-abu'}`}>{PERAN[k.peran]}</span></td>
                                    <td>{HAK_AKSES[k.hak_akses]}</td>
                                    <td>{formatTanggal(k.tanggal_masuk)}</td>
                                    <td>{k.tanggal_keluar ? formatTanggal(k.tanggal_keluar) : '-'}</td>
                                    <td>
                                        <span className={`badge ${k.aktif ? 'badge-dibayar' : 'badge-nonaktif'}`}>
                                            {k.aktif ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </td>
                                    <td className="kanan">
                                        <div className="aksi-baris">
                                            <button className="btn-outline" onClick={() => setFormData(k)}>
                                                <FiEdit2 /> Edit
                                            </button>
                                            {k.aktif ? (
                                                <button className="btn-outline btn-merah" onClick={() => setKeluarData(k)}>
                                                    <FiUserX /> Nonaktifkan
                                                </button>
                                            ) : (
                                                <button className="btn-outline" onClick={() => handleAktifkan(k)}>
                                                    <FiUserCheck /> Aktifkan
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="catatan-bawah">
                    Karyawan nonaktif tidak bisa login dan tidak muncul di pilihan dokter pada tagihan,
                    tapi datanya tetap tersimpan untuk riwayat tagihan dan laporan gaji.
                </p>
            </div>

            {formData && (
                <FormKaryawan awal={formData} onClose={() => setFormData(null)} onSimpan={handleSimpan} />
            )}

            {keluarData && (
                <ModalKeluar
                    karyawan={keluarData}
                    onClose={() => setKeluarData(null)}
                    onSimpan={handleNonaktifkan}
                />
            )}
        </div>
    )
}

function FormKaryawan({ awal, onClose, onSimpan }) {
    const modeEdit = Boolean(awal.id)
    const [data, setData] = useState({ ...awal, gaji_pokok: awal.gaji_pokok === '' ? '' : String(awal.gaji_pokok) })
    const [aksesDiubah, setAksesDiubah] = useState(modeEdit)
    const [error, setError] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)

    function ubah(field, value) {
        setData((prev) => {
            const baru = { ...prev, [field]: value }
            if (field === 'peran' && !aksesDiubah) baru.hak_akses = aksesBawaan(value)
            return baru
        })
        if (field === 'hak_akses') setAksesDiubah(true)
    }

    async function submit(e) {
        e.preventDefault()
        if (!data.nama.trim()) return setError('Nama wajib diisi')
        if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) return setError('Email tidak valid')
        const hp = normalisasiNoHp(data.no_hp || '')
        if (!noHpValid(hp)) return setError('No. HP tidak valid. Harus diawali 08 (atau +62) dan berisi 11-13 digit')
        if (!data.tanggal_masuk) return setError('Tanggal masuk wajib diisi')
        if (Number(data.gaji_pokok) < 0) return setError('Gaji pokok tidak boleh minus')

        setMenyimpan(true)
        try {
            await onSimpan({ ...data, no_hp: hp })
        } catch (err) {
            setError(err.message)
            setMenyimpan(false)
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <form className="modal modal-sedang" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
                <div className="modal-header">
                    <h2>{modeEdit ? 'Edit Karyawan' : 'Tambah Karyawan'}</h2>
                    <button type="button" className="btn-tutup" onClick={onClose} aria-label="Tutup"><FiX /></button>
                </div>

                <label className="field">
                    Nama Lengkap *
                    <input maxLength={100} value={data.nama} onChange={(e) => ubah('nama', e.target.value)} autoFocus />
                    {data.peran === 'dokter' && <small>Untuk dokter, tulis dengan gelar, contoh: drh. Indra Permana</small>}
                </label>

                <div className="form-row">
                    <label>
                        Peran *
                        <select value={data.peran} onChange={(e) => ubah('peran', e.target.value)}>
                            {Object.entries(PERAN).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Hak Akses *
                        <select value={data.hak_akses} onChange={(e) => ubah('hak_akses', e.target.value)}>
                            {Object.entries(HAK_AKSES).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </label>
                </div>

                <div className="form-row">
                    <label>
                        Email (untuk login) *
                        <input type="email" value={data.email} onChange={(e) => ubah('email', e.target.value)} />
                    </label>
                    <label>
                        No. HP *
                        <input placeholder="08xxxxxxxxxx" value={data.no_hp} onChange={(e) => ubah('no_hp', e.target.value)} />
                    </label>
                </div>

                <div className="form-row">
                    <label>
                        Tanggal Masuk *
                        <input type="date" value={data.tanggal_masuk} onChange={(e) => ubah('tanggal_masuk', e.target.value)} />
                    </label>
                    <label>
                        Gaji Pokok (Rp)
                        <input type="number" min="0" value={data.gaji_pokok} onChange={(e) => ubah('gaji_pokok', e.target.value)} />
                    </label>
                </div>
                {data.gaji_pokok !== '' && <small>Gaji pokok: {formatRupiah(data.gaji_pokok)} / bulan</small>}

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

function ModalKeluar({ karyawan, onClose, onSimpan }) {
    const [tanggal, setTanggal] = useState(hariIni())
    const [error, setError] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)

    async function simpan() {
        if (!tanggal) return setError('Isi tanggal keluar')
        if (tanggal < karyawan.tanggal_masuk) return setError('Tanggal keluar tidak boleh sebelum tanggal masuk')
        setMenyimpan(true)
        await onSimpan(karyawan, tanggal)
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal modal-kecil" onClick={(e) => e.stopPropagation()}>
                <h2>Nonaktifkan karyawan?</h2>
                <p>
                    <strong>{karyawan.nama}</strong> tidak bisa login lagi
                    {karyawan.peran === 'dokter' && ' dan tidak muncul di pilihan dokter saat buat tagihan'}.
                    Riwayat tagihan dan gajinya tetap tersimpan.
                </p>
                <label className="field field-inline">
                    Tanggal Keluar
                    <input type="date" value={tanggal} onChange={(e) => { setTanggal(e.target.value); setError('') }} />
                </label>
                {error && <p className="teks-error">{error}</p>}
                <div className="aksi-kanan">
                    <button className="btn-outline" onClick={onClose} disabled={menyimpan}>Batal</button>
                    <button className="btn-bahaya" onClick={simpan} disabled={menyimpan}>
                        {menyimpan ? 'Menyimpan...' : 'Ya, Nonaktifkan'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default Karyawan