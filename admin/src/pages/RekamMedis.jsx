import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    FiActivity, FiCalendar, FiClipboard, FiPlus, FiPrinter, FiSearch,
    FiTrash2, FiUser, FiX,
} from 'react-icons/fi'
import { formatRupiah } from '../utils/format'
import './RekamMedis.css'

const PASIEN = [
    { id: 'P1', nama: 'Mochi', spesies: 'Kucing Persia', pemilik: 'Rina', berat: '4.2', suhu: '38.5' },
    { id: 'P2', nama: 'Bolu', spesies: 'Anjing Pomeranian', pemilik: 'Dewi', berat: '3.8', suhu: '38.7' },
    { id: 'P3', nama: 'Oyen', spesies: 'Kucing Domestik', pemilik: 'Andi', berat: '4.6', suhu: '39.1' },
    { id: 'P4', nama: 'Luna', spesies: 'Kelinci Holland Lop', pemilik: 'Nadia', berat: '2.1', suhu: '38.4' },
]

const DATA_AWAL = [
    {
        id: 'RM-202611-004', tanggal: '2026-11-22T10:30:00', pasienId: 'P1',
        dokter: 'DrH. Syaiful Islam Tzar M. Yahya', diagnosis: 'Feline Lower Urinary Tract Disease (FLUTD)',
        status: 'Kontrol Ulang', kategori: 'Pemeriksaan Umum', berat: '4.2', suhu: '38.5',
        keluhan: 'Mochi kesulitan buang air kecil sejak kemarin dan lebih sering ke litter box.',
        pemeriksaan: 'Kandung kemih teraba penuh, mukosa merah muda, suhu dalam batas normal.',
        tindakan: 'Pemeriksaan fisik dan palpasi abdomen',
        items: [{ nama: 'Konsultasi dan pemeriksaan', dosis: 'Kontrol kembali 3 hari', biaya: 70000 }],
    },
    {
        id: 'RM-202611-003', tanggal: '2026-11-21T14:15:00', pasienId: 'P2',
        dokter: 'DrH. Indra Permana', diagnosis: 'Dermatitis alergi ringan',
        status: 'Selesai', kategori: 'Pemeriksaan Umum', berat: '3.8', suhu: '38.7',
        keluhan: 'Sering menggaruk area telinga dan leher.',
        pemeriksaan: 'Kemerahan ringan pada kulit leher, tidak ditemukan luka terbuka.',
        tindakan: 'Pemeriksaan kulit dan pemberian obat topikal',
        items: [{ nama: 'Obat kutu tetes', dosis: 'Satu kali pemakaian', biaya: 75000 }],
    },
    {
        id: 'RM-202611-002', tanggal: '2026-11-20T09:00:00', pasienId: 'P3',
        dokter: 'DrH. Syaiful Islam Tzar M. Yahya', diagnosis: 'Vaksinasi rutin F3',
        status: 'Selesai', kategori: 'Vaksinasi', berat: '4.6', suhu: '39.1',
        keluhan: 'Kunjungan vaksinasi rutin. Nafsu makan dan aktivitas baik.',
        pemeriksaan: 'Kondisi umum baik, suhu dan mukosa normal.',
        tindakan: 'Pemberian vaksin F3',
        items: [{ nama: 'Vaksin F3', dosis: 'Dosis sesuai berat badan', biaya: 200000 }],
    },
    {
        id: 'RM-202611-001', tanggal: '2026-11-18T16:45:00', pasienId: 'P4',
        dokter: 'DrH. Indra Permana', diagnosis: 'Pemulihan pasca tindakan sterilisasi',
        status: 'Rawat Inap', kategori: 'Tindakan / Bedah', berat: '2.1', suhu: '38.4',
        keluhan: 'Pemantauan pasca tindakan sterilisasi.',
        pemeriksaan: 'Luka operasi kering, respons baik, perlu observasi lanjutan.',
        tindakan: 'Perawatan luka dan observasi pasca operasi',
        items: [{ nama: 'Rawat inap', dosis: 'Observasi 1 malam', biaya: 150000 }],
    },
]

const FILTER = [
    { value: 'Semua', label: 'Semua' },
    { value: 'Pemeriksaan Umum', label: 'Pemeriksaan Umum' },
    { value: 'Vaksinasi', label: 'Vaksinasi' },
    { value: 'Tindakan / Bedah', label: 'Tindakan / Bedah' },
]

function formatTanggal(tanggal) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric',
    }).format(new Date(tanggal))
}

function formatTanggalJam(tanggal) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(tanggal))
}

function RekamMedis() {
    const navigate = useNavigate()
    const [records, setRecords] = useState(DATA_AWAL)
    const [keyword, setKeyword] = useState('')
    const [filterKategori, setFilterKategori] = useState('Semua')
    const [detail, setDetail] = useState(null)
    const [modeForm, setModeForm] = useState(false)
    const [pesan, setPesan] = useState('')

    const listTampil = useMemo(() => records.filter((record) => {
        const pasien = PASIEN.find((item) => item.id === record.pasienId)
        const query = keyword.trim().toLowerCase()
        const cocokKata = !query || [
            record.id, record.diagnosis, record.dokter, pasien?.nama, pasien?.pemilik,
        ].some((value) => value?.toLowerCase().includes(query))
        return cocokKata && (filterKategori === 'Semua' || record.kategori === filterKategori)
    }), [records, keyword, filterKategori])

    const ringkasan = useMemo(() => {
        const bulanIni = records.filter((record) => {
            const tanggal = new Date(record.tanggal)
            const sekarang = new Date()
            return tanggal.getMonth() === sekarang.getMonth() && tanggal.getFullYear() === sekarang.getFullYear()
        })
        return {
            total: records.length,
            bulanIni: bulanIni.length,
            preventif: bulanIni.filter((record) => record.kategori !== 'Pemeriksaan Umum').length,
            observasi: records.filter((record) => record.status === 'Kontrol Ulang' || record.status === 'Rawat Inap').length,
        }
    }, [records])

    function simpanRekamMedis(data, buatTagihan) {
        const tanggal = new Date()
        const urutan = String(records.length + 1).padStart(3, '0')
        const nomor = `RM-${tanggal.getFullYear()}${String(tanggal.getMonth() + 1).padStart(2, '0')}-${urutan}`
        const record = {
            ...data,
            id: nomor,
            tanggal: tanggal.toISOString(),
            status: 'Selesai',
        }
        setRecords((sebelumnya) => [record, ...sebelumnya])
        setModeForm(false)
        setPesan(`Rekam medis ${nomor} berhasil disimpan`)
        if (buatTagihan) navigate('/tagihan/baru')
    }

    function cetakRekamMedis(record) {
        setDetail(record)
        window.setTimeout(() => window.print(), 150)
    }

    return (
        <div className="rekam-page">
            <header className="rekam-header">
                <div>
                    <h1>Rekam Medis</h1>
                    <p>Riwayat pemeriksaan klinis, diagnosis, dan tindakan medis pasien</p>
                </div>
                <button className="rekam-primary" onClick={() => setModeForm(true)}>
                    <FiPlus /> Tambah Rekam Medis
                </button>
            </header>

            {pesan && (
                <div className="rekam-alert" role="status">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup notifikasi"><FiX /></button>
                </div>
            )}

            <section className="rekam-summary" aria-label="Ringkasan rekam medis">
                <SummaryCard icon={<FiClipboard />} label="Total Rekam Medis" value={ringkasan.total} />
                <SummaryCard icon={<FiCalendar />} label="Pemeriksaan Bulan Ini" value={`${ringkasan.bulanIni} kasus`} />
                <SummaryCard icon={<FiActivity />} label="Vaksinasi & Steril" value={`${ringkasan.preventif} tindakan`} />
                <SummaryCard icon={<FiUser />} label="Pasien Observasi" value={`${ringkasan.observasi} pasien`} />
            </section>

            <section className="rekam-table-card">
                <div className="rekam-toolbar">
                    <label className="rekam-search">
                        <FiSearch aria-hidden="true" />
                        <input
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                            placeholder="Cari no. RM, nama hewan, pemilik, atau diagnosis..."
                            aria-label="Cari rekam medis"
                        />
                    </label>
                    <div className="rekam-filters" aria-label="Filter kategori layanan">
                        {FILTER.map((filter) => (
                            <button
                                key={filter.value}
                                className={filterKategori === filter.value ? 'aktif' : ''}
                                onClick={() => setFilterKategori(filter.value)}
                                aria-pressed={filterKategori === filter.value}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="rekam-table-wrap">
                    <table className="rekam-table">
                        <thead>
                            <tr>
                                <th>No. RM</th>
                                <th>Tanggal</th>
                                <th>Pasien & Pemilik</th>
                                <th>Dokter Pemeriksa</th>
                                <th>Diagnosis Utama</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {listTampil.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="rekam-empty">
                                        {records.length === 0 ? 'Belum ada data rekam medis' : 'Tidak ada rekam medis yang cocok'}
                                    </td>
                                </tr>
                            ) : listTampil.map((record) => {
                                const pasien = PASIEN.find((item) => item.id === record.pasienId)
                                return (
                                    <tr key={record.id}>
                                        <td className="rekam-code">{record.id}</td>
                                        <td>{formatTanggal(record.tanggal)}</td>
                                        <td>
                                            <span className="rekam-patient">{pasien?.nama} · {pasien?.spesies}</span>
                                            <small>{pasien?.pemilik}</small>
                                        </td>
                                        <td>{record.dokter}</td>
                                        <td className="rekam-diagnosis" title={record.diagnosis}>{record.diagnosis}</td>
                                        <td><StatusBadge status={record.status} /></td>
                                        <td>
                                            <div className="rekam-row-actions">
                                                <button className="rekam-outline" onClick={() => setDetail(record)}>Detail</button>
                                                <button
                                                    className="rekam-icon-button"
                                                    onClick={() => cetakRekamMedis(record)}
                                                    aria-label={`Cetak rekam medis ${record.id}`}
                                                    title="Cetak rekam medis"
                                                >
                                                    <FiPrinter />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            {modeForm && (
                <FormDrawer
                    onClose={() => setModeForm(false)}
                    onSave={simpanRekamMedis}
                />
            )}
            {detail && (
                <DetailDrawer
                    record={detail}
                    onClose={() => setDetail(null)}
                    onBuatTagihan={() => navigate('/tagihan/baru')}
                />
            )}
        </div>
    )
}

function SummaryCard({ icon, label, value }) {
    return (
        <article className="rekam-summary-card">
            <span className="rekam-summary-icon">{icon}</span>
            <span className="rekam-summary-label">{label}</span>
            <strong>{value}</strong>
        </article>
    )
}

function StatusBadge({ status }) {
    const kelas = status === 'Selesai' ? 'selesai' : status === 'Rawat Inap' ? 'rawat-inap' : 'kontrol'
    return <span className={`rekam-badge ${kelas}`}>{status}</span>
}

function Drawer({ title, subtitle, onClose, children, className = '' }) {
    return (
        <div className="rekam-overlay" onMouseDown={onClose}>
            <section
                className={`rekam-drawer ${className}`}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <header className="rekam-drawer-header">
                    <div>
                        <h2>{title}</h2>
                        {subtitle && <p>{subtitle}</p>}
                    </div>
                    <button className="rekam-close" onClick={onClose} aria-label="Tutup drawer"><FiX /></button>
                </header>
                {children}
            </section>
        </div>
    )
}

function FormDrawer({ onClose, onSave }) {
    const [pasienId, setPasienId] = useState('')
    const [dokter, setDokter] = useState('DrH. Syaiful Islam Tzar M. Yahya')
    const [berat, setBerat] = useState('')
    const [suhu, setSuhu] = useState('')
    const [keluhan, setKeluhan] = useState('')
    const [pemeriksaan, setPemeriksaan] = useState('')
    const [diagnosis, setDiagnosis] = useState('')
    const [kategori, setKategori] = useState('Pemeriksaan Umum')
    const [items, setItems] = useState([{ nama: '', dosis: '', biaya: '' }])
    const [error, setError] = useState('')
    const pasien = PASIEN.find((item) => item.id === pasienId)

    function ubahItem(index, field, value) {
        setItems((sebelumnya) => sebelumnya.map((item, i) => i === index ? { ...item, [field]: value } : item))
    }

    function simpan(event, buatTagihan = false) {
        event.preventDefault()
        if (!pasien || !dokter || !diagnosis.trim()) {
            setError('Pilih pasien, dokter, dan isi diagnosis utama sebelum menyimpan.')
            return
        }
        const itemValid = items.filter((item) => item.nama.trim())
        onSave({
            pasienId,
            dokter,
            berat,
            suhu,
            keluhan,
            pemeriksaan,
            diagnosis: diagnosis.trim(),
            kategori,
            tindakan: itemValid.map((item) => item.nama).join(', ') || '-',
            items: itemValid.map((item) => ({ ...item, biaya: Number(item.biaya) || 0 })),
        }, buatTagihan)
    }

    return (
        <Drawer title="Tambah Rekam Medis" subtitle="Catat kunjungan klinis dan rencana perawatan pasien" onClose={onClose} className="rekam-form-drawer">
            <form className="rekam-form" onSubmit={(event) => simpan(event)}>
                <div className="rekam-form-content">
                    <section className="rekam-form-section">
                        <h3>Informasi Kunjungan & Tanda Vital</h3>
                        <label className="rekam-field">
                            Pilih Pasien *
                            <select value={pasienId} onChange={(event) => setPasienId(event.target.value)} required>
                                <option value="">Pilih pasien</option>
                                {PASIEN.map((item) => (
                                    <option key={item.id} value={item.id}>{item.nama} · {item.spesies} · {item.pemilik}</option>
                                ))}
                            </select>
                            {pasien && <small>{pasien.spesies} · Pemilik {pasien.pemilik}</small>}
                        </label>
                        <label className="rekam-field">
                            Dokter Pemeriksa *
                            <select value={dokter} onChange={(event) => setDokter(event.target.value)} required>
                                <option>DrH. Syaiful Islam Tzar M. Yahya</option>
                                <option>DrH. Indra Permana</option>
                            </select>
                        </label>
                        <div className="rekam-form-grid">
                            <label className="rekam-field">Berat Badan (kg)
                                <input type="number" min="0" step="0.1" value={berat} onChange={(event) => setBerat(event.target.value)} placeholder={pasien?.berat || 'Contoh: 4.2'} />
                            </label>
                            <label className="rekam-field">Suhu Tubuh (°C)
                                <input type="number" min="0" step="0.1" value={suhu} onChange={(event) => setSuhu(event.target.value)} placeholder={pasien?.suhu || 'Contoh: 38.5'} />
                            </label>
                        </div>
                    </section>

                    <section className="rekam-form-section">
                        <h3>Catatan Klinis · SOAP</h3>
                        <label className="rekam-field">Keluhan / Anamnesis
                            <textarea rows="2" value={keluhan} onChange={(event) => setKeluhan(event.target.value)} placeholder="Keluhan yang disampaikan pemilik hewan" />
                        </label>
                        <label className="rekam-field">Pemeriksaan Fisik
                            <textarea rows="2" value={pemeriksaan} onChange={(event) => setPemeriksaan(event.target.value)} placeholder="Mukosa, palpasi, auskultasi, dan temuan lainnya" />
                        </label>
                        <label className="rekam-field">Diagnosis *
                            <input value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} placeholder="Diagnosis utama" required />
                        </label>
                        <label className="rekam-field">Kategori Layanan
                            <select value={kategori} onChange={(event) => setKategori(event.target.value)}>
                                {FILTER.slice(1).map((filter) => <option key={filter.value}>{filter.value}</option>)}
                            </select>
                        </label>
                        <div className="rekam-items-heading">
                            <h4>Tindakan & Resep Obat</h4>
                            <button
                                type="button"
                                className="rekam-add-item"
                                onClick={() => setItems((sebelumnya) => [...sebelumnya, { nama: '', dosis: '', biaya: '' }])}
                            >
                                <FiPlus /> Tambah Item
                            </button>
                        </div>
                        {items.map((item, index) => (
                            <div className="rekam-item-row" key={index}>
                                <label className="rekam-field">Tindakan / Obat
                                    <input value={item.nama} onChange={(event) => ubahItem(index, 'nama', event.target.value)} placeholder="Nama tindakan atau obat" />
                                </label>
                                <label className="rekam-field">Dosis / Catatan
                                    <input value={item.dosis} onChange={(event) => ubahItem(index, 'dosis', event.target.value)} placeholder="Dosis atau instruksi" />
                                </label>
                                <label className="rekam-field">Estimasi Biaya
                                    <input type="number" min="0" value={item.biaya} onChange={(event) => ubahItem(index, 'biaya', event.target.value)} placeholder="Rp" />
                                </label>
                                {items.length > 1 && (
                                    <button
                                        type="button"
                                        className="rekam-remove-item"
                                        aria-label="Hapus item"
                                        onClick={() => setItems((sebelumnya) => sebelumnya.filter((_, i) => i !== index))}
                                    >
                                        <FiTrash2 />
                                    </button>
                                )}
                            </div>
                        ))}
                    </section>
                    {error && <p className="rekam-form-error" role="alert">{error}</p>}
                </div>
                <footer className="rekam-form-footer">
                    <button type="button" className="rekam-cancel" onClick={onClose}>Batal</button>
                    <button type="submit" className="rekam-outline">Simpan Rekam Medis</button>
                    <button type="button" className="rekam-primary" onClick={(event) => simpan(event, true)}>Simpan & Buat Tagihan</button>
                </footer>
            </form>
        </Drawer>
    )
}

function DetailDrawer({ record, onClose, onBuatTagihan }) {
    const pasien = PASIEN.find((item) => item.id === record.pasienId)

    return (
        <Drawer title={record.id} subtitle={formatTanggalJam(record.tanggal)} onClose={onClose} className="rekam-detail-drawer">
            <div className="rekam-detail-content">
                <div className="rekam-detail-actions">
                    <StatusBadge status={record.status} />
                    <button className="rekam-outline" onClick={() => window.print()}><FiPrinter /> Cetak PDF</button>
                    <button className="rekam-primary" onClick={onBuatTagihan}>Buat Tagihan</button>
                </div>
                <section className="rekam-patient-snapshot">
                    <span className="rekam-snapshot-icon"><FiUser /></span>
                    <div>
                        <strong>{pasien?.nama} · {pasien?.spesies}</strong>
                        <span>Pemilik {pasien?.pemilik}</span>
                    </div>
                    <div><small>Berat</small><strong>{record.berat || '-'} kg</strong></div>
                    <div><small>Suhu</small><strong>{record.suhu || '-'} °C</strong></div>
                </section>
                <div className="rekam-detail-doctor"><span>Dokter pemeriksa</span><strong>{record.dokter}</strong></div>
                <SoapSection title="Subjective · Keluhan" content={record.keluhan} />
                <SoapSection title="Objective · Pemeriksaan Fisik" content={record.pemeriksaan} />
                <SoapSection title="Assessment · Diagnosis" content={record.diagnosis} />
                <section className="rekam-soap-section">
                    <h3>Plan · Tindakan & Resep</h3>
                    {record.items?.length ? (
                        <div className="rekam-plan-list">
                            {record.items.map((item, index) => (
                                <div className="rekam-plan-item" key={`${item.nama}-${index}`}>
                                    <div><strong>{item.nama}</strong><span>{item.dosis || 'Tidak ada catatan dosis'}</span></div>
                                    <strong>{formatRupiah(Number(item.biaya) || 0)}</strong>
                                </div>
                            ))}
                        </div>
                    ) : <p>{record.tindakan || '-'}</p>}
                </section>
            </div>
        </Drawer>
    )
}

function SoapSection({ title, content }) {
    return (
        <section className="rekam-soap-section">
            <h3>{title}</h3>
            <p>{content || 'Belum ada catatan.'}</p>
        </section>
    )
}

export default RekamMedis
