import { useEffect, useState } from 'react'
import { FiDownload } from 'react-icons/fi'
import { getSlipGaji, PERAN, NAMA_BULAN, KOMISI_DOKTER_PERSEN } from '../services/gajiService'
import { getPenggunaAktif } from '../services/authService'
import { downloadSlipGajiPdf, nomorSlip } from '../utils/slipGajiPdf'
import { formatRupiah, formatTanggal } from '../utils/format'
import './Tagihan.css'
import './LaporanGaji.css'
import './SlipGaji.css'

function daftarTahun() {
    const sekarang = new Date().getFullYear()
    return [sekarang - 1, sekarang]
}

function SlipGaji() {
    const user = getPenggunaAktif()
    const hariIni = new Date()
    const [bulan, setBulan] = useState(hariIni.getMonth() + 1)
    const [tahun, setTahun] = useState(hariIni.getFullYear())
    const [slip, setSlip] = useState(null)
    const [loading, setLoading] = useState(true)
    const [mengunduh, setMengunduh] = useState(false)

    useEffect(() => {
        let batal = false
        setLoading(true)
        getSlipGaji(user.id, bulan, tahun).then((data) => {
            if (batal) return
            setSlip(data)
            setLoading(false)
        })
        return () => { batal = true }
    }, [user.id, bulan, tahun])

    const periode = `${NAMA_BULAN[bulan - 1]} ${tahun}`

    async function unduh() {
        setMengunduh(true)
        try {
            await downloadSlipGajiPdf(slip, bulan, tahun, periode)
        } finally {
            setMengunduh(false)
        }
    }

    return (
        <div className="tagihan-page">
            <div className="page-header">
                <div>
                    <h1>Slip Gaji</h1>
                    <p>Slip gaji {user.nama}</p>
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

            {loading && <div className="card"><p>Memuat slip gaji...</p></div>}

            {!loading && !slip && (
                <div className="card slip-kosong">
                    Belum ada slip gaji untuk {periode}.
                </div>
            )}

            {!loading && slip && <KartuSlip slip={slip} bulan={bulan} tahun={tahun} periode={periode} onUnduh={unduh} mengunduh={mengunduh} />}
        </div>
    )
}

function KartuSlip({ slip, bulan, tahun, periode, onUnduh, mengunduh }) {
    const isDokter = slip.peran === 'dokter'
    const totalPendapatan = slip.gaji_pokok + slip.komisi + slip.bonus

    return (
        <div className="card slip-card">
            <div className="slip-atas">
                <div>
                    <small>{nomorSlip(slip, bulan, tahun)}</small>
                    <h2>{slip.nama}</h2>
                    <p>{PERAN[slip.peran]} · Periode {periode}</p>
                </div>
                <button className="btn-outline" onClick={onUnduh} disabled={mengunduh}>
                    <FiDownload /> {mengunduh ? 'Menyiapkan...' : 'Download PDF'}
                </button>
            </div>

            <div className="slip-grid">
                <div className="slip-bagian">
                    <h3>Pendapatan</h3>
                    <div><span>Gaji Pokok</span><span>{formatRupiah(slip.gaji_pokok)}</span></div>
                    {isDokter && (
                        <div>
                            <span>
                                Komisi {KOMISI_DOKTER_PERSEN}%
                                <small> ({slip.kasus || 0} kasus · omzet {formatRupiah(slip.omzet || 0)})</small>
                            </span>
                            <span>{formatRupiah(slip.komisi)}</span>
                        </div>
                    )}
                    <div><span>Bonus</span><span>{formatRupiah(slip.bonus)}</span></div>
                    <div className="slip-subtotal"><span>Total Pendapatan</span><strong>{formatRupiah(totalPendapatan)}</strong></div>
                </div>

                <div className="slip-bagian">
                    <h3>Potongan</h3>
                    <div><span>Potongan</span><span>{formatRupiah(slip.potongan)}</span></div>
                    <div className="slip-subtotal"><span>Total Potongan</span><strong>{formatRupiah(slip.potongan)}</strong></div>
                </div>
            </div>

            <div className="slip-bersih">
                <span>Gaji Bersih Diterima</span>
                <strong>{formatRupiah(slip.total)}</strong>
            </div>

            {slip.catatan && <p className="slip-catatan">Catatan: {slip.catatan}</p>}
            <small className="slip-status">
                Belum difinalisasi Super Admin, angka masih bisa berubah. Dicetak {formatTanggal(new Date())}.
            </small>
        </div>
    )
}

export default SlipGaji