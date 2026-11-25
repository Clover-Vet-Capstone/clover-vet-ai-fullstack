import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    FiActivity, FiCalendar, FiClipboard, FiPlus, FiSearch,
    FiTrash2, FiUser, FiX,
} from 'react-icons/fi'
import LocalizedDateInput from '../components/LocalizedDateInput'
import { formatRupiah } from '../utils/format'
import './RekamMedis.css'

const PASIEN = [
    { id: 'PSN-001', nama: 'Mochi', spesies: 'Kucing Persia', pemilik: 'Rina', berat: '4.2', suhu: '38.5' },
    { id: 'PSN-002', nama: 'Bolu', spesies: 'Anjing Pomeranian', pemilik: 'Dewi', berat: '3.8', suhu: '38.7' },
    { id: 'PSN-003', nama: 'Oyen', spesies: 'Kucing Domestik', pemilik: 'Andi', berat: '4.6', suhu: '39.1' },
    { id: 'PSN-004', nama: 'Luna', spesies: 'Kelinci Holland Lop', pemilik: 'Nadia', berat: '2.1', suhu: '38.4' },
]

function tanggalBooking(offset = 0) {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function bookingContoh(offset, urutan, waktu) {
    const tanggal = tanggalBooking(offset)
    return {
        id: `BKG-${tanggal.slice(0, 4)}${tanggal.slice(5, 7)}-${String(urutan).padStart(3, '0')}`,
        waktu: `${tanggal}T${waktu}:00`,
    }
}

const BOOKING_TERAKHIR = {
    'PSN-001': bookingContoh(0, 4, '09:00'),
    'PSN-002': bookingContoh(0, 3, '10:00'),
    'PSN-003': bookingContoh(0, 2, '11:00'),
    'PSN-004': bookingContoh(1, 5, '14:00'),
}

const DATA_AWAL = [
    {
        id: 'RM-202611-004', tanggal: '2026-11-22T10:30:00', pasienId: 'PSN-001',
        booking: BOOKING_TERAKHIR['PSN-001'],
        dokter: 'drh. Syaiful Islam Tzar M. Yahya', diagnosis: 'Feline Lower Urinary Tract Disease (FLUTD)',
        status: 'Kontrol Ulang', kategori: 'Pemeriksaan Umum', berat: '4.2', suhu: '38.5',
        keluhan: 'Mochi kesulitan buang air kecil sejak kemarin dan lebih sering ke litter box.',
        pemeriksaan: 'Kandung kemih teraba penuh, mukosa merah muda, suhu dalam batas normal.',
        tindakan: 'Pemeriksaan fisik dan palpasi abdomen',
        items: [{ nama: 'Konsultasi dan pemeriksaan', dosis: 'Kontrol kembali 3 hari', biaya: 70000 }],
    },
    {
        id: 'RM-202611-003', tanggal: '2026-11-21T14:15:00', pasienId: 'PSN-002',
        booking: BOOKING_TERAKHIR['PSN-002'],
        dokter: 'drh. Indra Permana', diagnosis: 'Dermatitis alergi ringan',
        status: 'Selesai', kategori: 'Pemeriksaan Umum', berat: '3.8', suhu: '38.7',
        keluhan: 'Sering menggaruk area telinga dan leher.',
        pemeriksaan: 'Kemerahan ringan pada kulit leher, tidak ditemukan luka terbuka.',
        tindakan: 'Pemeriksaan kulit dan pemberian obat topikal',
        items: [{ nama: 'Obat kutu tetes', dosis: 'Satu kali pemakaian', biaya: 75000 }],
    },
    {
        id: 'RM-202611-002', tanggal: '2026-11-20T09:00:00', pasienId: 'PSN-003',
        booking: BOOKING_TERAKHIR['PSN-003'],
        dokter: 'drh. Syaiful Islam Tzar M. Yahya', diagnosis: 'Vaksinasi rutin F3',
        status: 'Selesai', kategori: 'Vaksinasi', berat: '4.6', suhu: '39.1',
        keluhan: 'Kunjungan vaksinasi rutin. Nafsu makan dan aktivitas baik.',
        pemeriksaan: 'Kondisi umum baik, suhu dan mukosa normal.',
        tindakan: 'Pemberian vaksin F3',
        items: [{ nama: 'Vaksin F3', dosis: 'Dosis sesuai berat badan', biaya: 200000 }],
    },
    {
        id: 'RM-202611-001', tanggal: '2026-11-18T16:45:00', pasienId: 'PSN-004',
        booking: BOOKING_TERAKHIR['PSN-004'],
        dokter: 'drh. Indra Permana', diagnosis: 'Pemulihan pasca tindakan sterilisasi',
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

function formatTanggalJam(tanggal) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(tanggal))
}

function formatTanggalWaktuRingkas(tanggal) {
    const date = new Date(tanggal)
    const tanggalRingkas = new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric',
    }).format(date)
    const waktu = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    return `${tanggalRingkas} · ${waktu}`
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
            record.id, record.diagnosis, record.dokter, pasien?.id, pasien?.nama, pasien?.pemilik,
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
            tanggal: `${data.tanggalKunjungan}T00:00:00`,
            booking: BOOKING_TERAKHIR[data.pasienId],
            status: 'Selesai',
        }
        setRecords((sebelumnya) => [record, ...sebelumnya])
        setModeForm(false)
        setPesan(`Rekam medis ${nomor} berhasil disimpan`)
        if (buatTagihan) navigate('/tagihan/baru')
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
                            placeholder="Cari no. RM, nama hewan, pemilik, ID pasien, atau diagnosis..."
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
                                <th>Kode Rekam Medis</th>
                                <th>Data Pasien</th>
                                <th>Data Booking Terakhir</th>
                                <th>Dokter Pemeriksa</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {listTampil.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="rekam-empty">
                                        {records.length === 0 ? 'Belum ada data rekam medis' : 'Tidak ada rekam medis yang cocok'}
                                    </td>
                                </tr>
                            ) : listTampil.map((record) => {
                                const pasien = PASIEN.find((item) => item.id === record.pasienId)
                                return (
                                    <tr key={record.id}>
                                        <td>
                                            <span className="rekam-code">{record.id}</span>
                                        </td>
                                        <td>
                                            <span className="rekam-code">{pasien?.id}</span>
                                            <small>{pasien?.nama} · Pemilik {pasien?.pemilik}</small>
                                        </td>
                                        <td>
                                            <span className={record.booking ? 'rekam-code' : 'rekam-booking-empty'}>
                                                {record.booking?.id || 'Belum terhubung'}
                                            </span>
                                            {record.booking && <small>{formatTanggalWaktuRingkas(record.booking.waktu)}</small>}
                                        </td>
                                        <td>{record.dokter}</td>
                                        <td><StatusBadge status={record.status} /></td>
                                        <td>
                                            <div className="rekam-row-actions">
                                                <button className="rekam-outline" onClick={() => setDetail(record)}>Detail</button>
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
    const [tanggalKunjungan, setTanggalKunjungan] = useState('')
    const [dokter, setDokter] = useState('')
    const [berat, setBerat] = useState('')
    const [suhu, setSuhu] = useState('')
    const [keluhan, setKeluhan] = useState('')
    const [pemeriksaan, setPemeriksaan] = useState('')
    const [diagnosis, setDiagnosis] = useState('')
    const [kategori, setKategori] = useState('')
    const [items, setItems] = useState([{ nama: '', dosis: '', biaya: '' }])
    const [error, setError] = useState('')
    const pasien = PASIEN.find((item) => item.id === pasienId)

    function ubahItem(index, field, value) {
        setItems((sebelumnya) => sebelumnya.map((item, i) => i === index ? { ...item, [field]: value } : item))
    }

    function simpan(event, buatTagihan = false) {
        event.preventDefault()
        if (!pasien || !tanggalKunjungan || !dokter || !kategori || !diagnosis.trim()) {
            setError('Pilih pasien, tanggal kunjungan, dokter, layanan, dan isi diagnosis utama sebelum menyimpan.')
            return
        }
        const itemValid = items.filter((item) => item.nama.trim())
        onSave({
            pasienId,
            tanggalKunjungan,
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
                        <div className="rekam-form-grid">
                            <label className="rekam-field">
                                Pilih Pasien *
                                <select
                                    className={pasienId ? '' : 'rekam-placeholder'}
                                    value={pasienId}
                                    onChange={(event) => setPasienId(event.target.value)}
                                    required
                                >
                                    <option value="" disabled>Pilih pasien</option>
                                    {PASIEN.map((item) => (
                                        <option key={item.id} value={item.id}>{item.nama} · {item.spesies} · {item.pemilik}</option>
                                    ))}
                                </select>
                                {pasien && <small>{pasien.spesies} · Pemilik {pasien.pemilik}</small>}
                            </label>
                            <label className="rekam-field">
                                Tanggal Kunjungan *
                                <LocalizedDateInput
                                    className="rekam-form-date"
                                    value={tanggalKunjungan}
                                    onChange={setTanggalKunjungan}
                                    required
                                    ariaLabel="Tanggal kunjungan"
                                />
                            </label>
                        </div>
                        <label className="rekam-field">
                            Pilih Dokter Pemeriksa *
                            <select
                                className={dokter ? '' : 'rekam-placeholder'}
                                value={dokter}
                                onChange={(event) => setDokter(event.target.value)}
                                required
                            >
                                <option value="" disabled>Pilih dokter pemeriksa</option>
                                <option>drh. Syaiful Islam Tzar M. Yahya</option>
                                <option>drh. Indra Permana</option>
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
                        <label className="rekam-field">Pilih Layanan *
                            <select
                                className={kategori ? '' : 'rekam-placeholder'}
                                value={kategori}
                                onChange={(event) => setKategori(event.target.value)}
                                required
                            >
                                <option value="" disabled>Pilih layanan</option>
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
                    <button className="rekam-outline" onClick={() => window.print()}>Cetak PDF</button>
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
