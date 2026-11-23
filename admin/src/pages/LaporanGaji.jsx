import { useEffect, useMemo, useState } from 'react'
import { FiDownload, FiSearch, FiX } from 'react-icons/fi'
import {
    getLaporanGaji, simpanPenyesuaian,
    PERAN, NAMA_BULAN, KOMISI_DOKTER_PERSEN,
} from '../services/gajiService'
import { STATUS } from '../services/tagihanService'
import { formatRupiah, formatTanggal } from '../utils/format'
import { downloadSlipGajiPdf } from '../utils/slipGajiPdf'
import './Tagihan.css'
import './LaporanGaji.css'

const FILTER_PERAN = [{ value: 'semua', label: 'Semua' }].concat(
    Object.entries(PERAN).map(([value, label]) => ({ value, label }))
)

function daftarTahun() {
    const sekarang = new Date().getFullYear()
    return [sekarang - 1, sekarang]
}

function LaporanGaji() {
    const hariIni = new Date()
    const [bulan, setBulan] = useState(hariIni.getMonth() + 1)
    const [tahun, setTahun] = useState(hariIni.getFullYear())

    const [list, setList] = useState([])
    const [loading, setLoading] = useState(true)
    const [keyword, setKeyword] = useState('')
    const [filterPeran, setFilterPeran] = useState('semua')
    const [detailId, setDetailId] = useState(null)
    const [pesan, setPesan] = useState('')

    useEffect(() => {
        let batal = false
        setLoading(true)
        getLaporanGaji(bulan, tahun).then((data) => {
            if (batal) return
            setList(data)
            setLoading(false)
        })
        return () => { batal = true }
    }, [bulan, tahun])

    const ringkasan = useMemo(() => ({
        jumlah: list.length,
        totalGaji: list.reduce((sum, k) => sum + k.total, 0),
        totalKomisi: list.reduce((sum, k) => sum + k.komisi, 0),
        omzetDokter: list.reduce((sum, k) => sum + (k.omzet || 0), 0),
    }), [list])

    const listTampil = list.filter((k) => {
        const cocokKata = k.nama.toLowerCase().includes(keyword.toLowerCase())
        const cocokPeran = filterPeran === 'semua' || k.peran === filterPeran
        return cocokKata && cocokPeran
    })

    const detail = list.find((k) => k.id === detailId)
    const periode = `${NAMA_BULAN[bulan - 1]} ${tahun}`

    async function handleSimpan(karyawan, data) {
        await simpanPenyesuaian(karyawan.id, bulan, tahun, data)
        const baru = await getLaporanGaji(bulan, tahun)
        setList(baru)
        setDetailId(null)
        setPesan(`Bonus/potongan ${karyawan.nama} untuk ${periode} disimpan`)
    }

    return (
        <div className="tagihan-page gaji-page">
            <div className="page-header">
                <div>
                    <h1>Laporan Gaji</h1>
                    <p>Rekap gaji karyawan per bulan</p>
                </div>
                <div className="filter-periode">
                    <select value={bulan} onChange={(e) => setBulan(Number(e.target.value))} aria-label="Bulan">
                        {NAMA_BULAN.map((nama, i) => (
                            <option key={nama} value={i + 1}>{nama}</option>
                        ))}
                    </select>
                    <select value={tahun} onChange={(e) => setTahun(Number(e.target.value))} aria-label="Tahun">
                        {daftarTahun().map((t) => (
                            <option key={t} value={t}>{t}</option>
                        ))}
                    </select>
                </div>
            </div>

            {pesan && (
                <div className="alert-sukses">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup"><FiX /></button>
                </div>
            )}

            <div className="ringkasan-grid">
                <div className="ringkasan-card">
                    <span>Total Gaji {periode}</span>
                    <strong>{formatRupiah(ringkasan.totalGaji)}</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Jumlah Karyawan</span>
                    <strong>{ringkasan.jumlah} orang</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Omzet Dokter (sudah dibayar)</span>
                    <strong>{formatRupiah(ringkasan.omzetDokter)}</strong>
                </div>
                <div className="ringkasan-card">
                    <span>Total Komisi Dokter</span>
                    <strong>{formatRupiah(ringkasan.totalKomisi)}</strong>
                </div>
            </div>

            <div className="card">
                <div className="toolbar">
                    <div className="search-box">
                        <FiSearch />
                        <input
                            type="text"
                            placeholder="Cari nama karyawan"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                    <div className="filter-status">
                        {FILTER_PERAN.map((f) => (
                            <button
                                key={f.value}
                                className={filterPeran === f.value ? 'aktif' : ''}
                                onClick={() => setFilterPeran(f.value)}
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
                                <th>Karyawan</th>
                                <th className="kanan">Kasus</th>
                                <th className="kanan">Omzet</th>
                                <th className="kanan">Gaji Pokok</th>
                                <th className="kanan">Komisi</th>
                                <th className="kanan">Bonus / Potongan</th>
                                <th className="kanan">Total Gaji</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr><td colSpan="8" className="kosong">Memuat data...</td></tr>
                            )}
                            {!loading && listTampil.length === 0 && (
                                <tr><td colSpan="8" className="kosong">Tidak ada karyawan yang cocok</td></tr>
                            )}
                            {!loading && listTampil.map((k) => (
                                <tr key={k.id}>
                                    <td>
                                        <div className="tebal">{k.nama}</div>
                                        <span className={`badge badge-peran peran-${k.peran}`}>{PERAN[k.peran]}</span>
                                    </td>
                                    <td className="kanan">{k.kasus ?? '-'}</td>
                                    <td className="kanan">{k.omzet === null ? '-' : formatRupiah(k.omzet)}</td>
                                    <td className="kanan">{formatRupiah(k.gaji_pokok)}</td>
                                    <td className="kanan">{k.peran === 'dokter' ? formatRupiah(k.komisi) : '-'}</td>
                                    <td className="kanan"><Penyesuaian bonus={k.bonus} potongan={k.potongan} /></td>
                                    <td className="kanan tebal">{formatRupiah(k.total)}</td>
                                    <td className="kanan">
                                        <button className="btn-outline" onClick={() => setDetailId(k.id)}>
                                            Detail
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <p className="catatan-sementara">
                    * Angka sementara: komisi dokter {KOMISI_DOKTER_PERSEN}% dari tagihan yang sudah dibayar,
                    karyawan lain gaji pokok + bonus/potongan manual. Aturan asli masih dikonfirmasi ke PIC.
                </p>
            </div>

            {detail && (
                <DetailGaji
                    key={detail.id}
                    karyawan={detail}
                    periode={periode}
                    bulan={bulan}
                    tahun={tahun}
                    onClose={() => setDetailId(null)}
                    onSimpan={handleSimpan}
                />
            )}
        </div>
    )
}

function Penyesuaian({ bonus, potongan }) {
    if (!bonus && !potongan) return '-'
    return (
        <div className="penyesuaian">
            {bonus > 0 && <span className="teks-hijau">+{formatRupiah(bonus)}</span>}
            {potongan > 0 && <span className="teks-merah">-{formatRupiah(potongan)}</span>}
        </div>
    )
}

function DetailGaji({ karyawan, periode, bulan, tahun, onClose, onSimpan }) {
    const [mengunduh, setMengunduh] = useState(false)

    async function unduhSlip() {
        setMengunduh(true)
        try {
            await downloadSlipGajiPdf(karyawan, bulan, tahun, periode)
        } finally {
            setMengunduh(false)
        }
    }
    
    const [bonus, setBonus] = useState(karyawan.bonus || '')
    const [potongan, setPotongan] = useState(karyawan.potongan || '')
    const [catatan, setCatatan] = useState(karyawan.catatan || '')
    const [menyimpan, setMenyimpan] = useState(false)

    const isDokter = karyawan.peran === 'dokter'
    const totalBaru = Math.max(
        0,
        karyawan.gaji_pokok + karyawan.komisi + Number(bonus || 0) - Number(potongan || 0)
    )
    const angkaValid = Number(bonus || 0) >= 0 && Number(potongan || 0) >= 0

    async function simpan(e) {
        e.preventDefault()
        if (!angkaValid) return
        setMenyimpan(true)
        await onSimpan(karyawan, { bonus, potongan, catatan })
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h2>{karyawan.nama}</h2>
                        <small>{PERAN[karyawan.peran]} · {periode}</small>
                    </div>
                    <div className="modal-header-aksi">
                        <button className="btn-outline" onClick={unduhSlip} disabled={mengunduh}>
                            <FiDownload /> {mengunduh ? 'Menyiapkan...' : 'Slip Gaji PDF'}
                        </button>
                        <button className="btn-tutup" onClick={onClose} aria-label="Tutup"><FiX /></button>
                    </div>
                </div>

                {isDokter && (
                    <>
                        <div>
                            <h3 className="judul-bagian">Tagihan yang Ditangani</h3>
                            <table className="tabel tabel-kecil">
                                <thead>
                                    <tr>
                                        <th>No. Tagihan</th>
                                        <th>Tanggal</th>
                                        <th>Pasien</th>
                                        <th>Status</th>
                                        <th className="kanan">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {karyawan.tagihan.length === 0 && (
                                        <tr><td colSpan="5" className="kosong">Belum ada tagihan di bulan ini</td></tr>
                                    )}
                                    {karyawan.tagihan.map((t) => (
                                        <tr key={t.id} className={t.status !== 'dibayar' ? 'baris-redup' : ''}>
                                            <td className="tebal">{t.invoice_no}</td>
                                            <td>{formatTanggal(t.date)}</td>
                                            <td>{t.patient_name}</td>
                                            <td>
                                                <span className={`badge ${{ dibayar: 'badge-dibayar', deposit: 'badge-deposit' }[t.status] || 'badge-menunggu'}`}>
                                                    {STATUS[t.status]}
                                                </span>
                                            </td>
                                            <td className="kanan">{formatRupiah(t.total)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {karyawan.tagihan.some((t) => t.status !== 'dibayar') && (
                                <small>Tagihan yang belum dibayar belum dihitung ke komisi.</small>
                            )}
                        </div>
                    </>
                )}

                <form onSubmit={simpan} className="form-penyesuaian">
                    <h3 className="judul-bagian">Bonus / Potongan</h3>
                    <div className="form-row">
                        <label>
                            Bonus (Rp)
                            <input type="number" min="0" value={bonus} onChange={(e) => setBonus(e.target.value)} placeholder="0" />
                        </label>
                        <label>
                            Potongan (Rp)
                            <input type="number" min="0" value={potongan} onChange={(e) => setPotongan(e.target.value)} placeholder="0" />
                        </label>
                    </div>
                    <label className="field">
                        Catatan
                        <textarea
                            rows="2"
                            value={catatan}
                            onChange={(e) => setCatatan(e.target.value)}
                            placeholder="Misal: lembur 2 hari, potongan izin 1 hari"
                        />
                    </label>
                    {!angkaValid && <p className="teks-error">Bonus dan potongan tidak boleh minus</p>}

                    <div className="total-box rincian-gaji">
                        <div><span>Gaji Pokok</span><span>{formatRupiah(karyawan.gaji_pokok)}</span></div>
                        {isDokter && (
                            <div>
                                <span>Komisi ({KOMISI_DOKTER_PERSEN}% × {formatRupiah(karyawan.omzet)})</span>
                                <span>{formatRupiah(karyawan.komisi)}</span>
                            </div>
                        )}
                        <div><span>Bonus</span><span>+{formatRupiah(bonus)}</span></div>
                        <div><span>Potongan</span><span>-{formatRupiah(potongan)}</span></div>
                        <div className="baris-total"><span>Total Gaji</span><strong>{formatRupiah(totalBaru)}</strong></div>
                    </div>

                    <div className="aksi-kanan">
                        <button type="button" className="btn-outline" onClick={onClose} disabled={menyimpan}>Batal</button>
                        <button type="submit" className="btn-primary btn-kecil" disabled={menyimpan || !angkaValid}>
                            {menyimpan ? 'Menyimpan...' : 'Simpan'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default LaporanGaji