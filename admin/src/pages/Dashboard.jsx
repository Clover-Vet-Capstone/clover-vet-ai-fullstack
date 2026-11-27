import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    FiArrowRight, FiCalendar, FiDollarSign,
    FiHeart,
} from 'react-icons/fi'
import { getTagihanList, getPasienList } from '../services/tagihanService'
import { formatRupiah } from '../utils/format'
import './Dashboard.css'

const STATUS_BOOKING = {
    menunggu_konfirmasi: 'Menunggu Konfirmasi',
    terjadwal: 'Terjadwal',
    sedang_diperiksa: 'Sedang Diperiksa',
    selesai: 'Selesai',
}

const DAFTAR_ANTREAN = [
    { time: '09:00', pet: 'Mochi', species: 'Kucing', owner: 'Rina', service: 'Konsultasi', doctor: 'drh. Syaiful Islam', status: 'menunggu_konfirmasi' },
    { time: '09:30', pet: 'Bolu', species: 'Anjing', owner: 'Dewi', service: 'Vaksinasi', doctor: 'drh. Indra Permana', status: 'terjadwal' },
    { time: '10:00', pet: 'Oyen', species: 'Kucing', owner: 'Andi', service: 'Konsultasi', doctor: 'drh. Syaiful Islam', status: 'sedang_diperiksa' },
    { time: '10:30', pet: 'Luna', species: 'Kelinci', owner: 'Nadia', service: 'Grooming', doctor: 'Bagas (Groomer)', status: 'terjadwal' },
    { time: '11:00', pet: 'Kiki', species: 'Hamster', owner: 'Rina', service: 'Pemeriksaan', doctor: 'drh. Indra Permana', status: 'selesai' },
    { time: '11:30', pet: 'Milo', species: 'Kucing', owner: 'Fajar', service: 'Grooming', doctor: 'Bagas (Groomer)', status: 'selesai' },
    { time: '13:00', pet: 'Coco', species: 'Anjing', owner: 'Budi', service: 'Kontrol Ulang', doctor: 'drh. Syaiful Islam', status: 'menunggu_konfirmasi' },
    { time: '13:30', pet: 'Mimi', species: 'Kucing', owner: 'Sari', service: 'Vaksinasi', doctor: 'drh. Indra Permana', status: 'terjadwal' },
    { time: '14:00', pet: 'Snowy', species: 'Kelinci', owner: 'Ayu', service: 'Konsultasi', doctor: 'drh. Syaiful Islam', status: 'terjadwal' },
    { time: '14:30', pet: 'Toby', species: 'Anjing', owner: 'Arman', service: 'Grooming', doctor: 'Bagas (Groomer)', status: 'menunggu_konfirmasi' },
    { time: '15:00', pet: 'Moka', species: 'Kucing', owner: 'Lia', service: 'Kontrol Ulang', doctor: 'drh. Indra Permana', status: 'terjadwal' },
    { time: '16:00', pet: 'Piko', species: 'Burung', owner: 'Dimas', service: 'Pemeriksaan', doctor: 'drh. Syaiful Islam', status: 'selesai' },
    { time: '08:30', pet: 'Daisy', species: 'Anjing', owner: 'Rafi', service: 'Pemeriksaan', doctor: 'drh. Syaiful Islam', status: 'terjadwal' },
    { time: '09:15', pet: 'Kitty', species: 'Kucing', owner: 'Yuni', service: 'Vaksinasi', doctor: 'drh. Indra Permana', status: 'menunggu_konfirmasi' },
    { time: '09:45', pet: 'Bruno', species: 'Anjing', owner: 'Dito', service: 'Grooming', doctor: 'Bagas (Groomer)', status: 'terjadwal' },
    { time: '10:15', pet: 'Poppy', species: 'Kucing', owner: 'Nisa', service: 'Konsultasi', doctor: 'drh. Syaiful Islam', status: 'sedang_diperiksa' },
    { time: '10:45', pet: 'Koko', species: 'Burung', owner: 'Tomi', service: 'Pemeriksaan', doctor: 'drh. Indra Permana', status: 'terjadwal' },
    { time: '11:15', pet: 'Snow', species: 'Kucing', owner: 'Fina', service: 'Vaksinasi', doctor: 'drh. Syaiful Islam', status: 'selesai' },
    { time: '11:45', pet: 'Momo', species: 'Kelinci', owner: 'Sinta', service: 'Kontrol Ulang', doctor: 'drh. Indra Permana', status: 'terjadwal' },
    { time: '12:00', pet: 'Taro', species: 'Kucing', owner: 'Rizky', service: 'Konsultasi', doctor: 'drh. Syaiful Islam', status: 'menunggu_konfirmasi' },
    { time: '12:30', pet: 'Bibi', species: 'Anjing', owner: 'Maya', service: 'Grooming', doctor: 'Bagas (Groomer)', status: 'terjadwal' },
    { time: '13:15', pet: 'Tofu', species: 'Kucing', owner: 'Dina', service: 'Pemeriksaan', doctor: 'drh. Indra Permana', status: 'terjadwal' },
    { time: '13:45', pet: 'Chiko', species: 'Burung', owner: 'Bayu', service: 'Konsultasi', doctor: 'drh. Syaiful Islam', status: 'selesai' },
    { time: '14:15', pet: 'Nala', species: 'Kucing', owner: 'Putri', service: 'Vaksinasi', doctor: 'drh. Indra Permana', status: 'menunggu_konfirmasi' },
].sort((a, b) => a.time.localeCompare(b.time))
    .map((item, index) => ({ ...item, id: `dashboard-${index + 1}` }))

const WAKTU_MUAT = Date.now()

function tanggalHariIni(waktu) {
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }).format(new Date(waktu))
}

function Dashboard() {
    const [tagihan, setTagihan] = useState([])
    const [pasien, setPasien] = useState([])
    const antrean = DAFTAR_ANTREAN
    const [error, setError] = useState('')
    const [now, setNow] = useState(WAKTU_MUAT)

    useEffect(() => {
        let aktif = true
        let memuat = false

        async function muatRingkasan() {
            if (memuat) return
            memuat = true
            try {
                const [dataTagihan, dataPasien] = await Promise.all([
                    getTagihanList(),
                    getPasienList(),
                ])
                if (!aktif) return
                setTagihan(dataTagihan)
                setPasien(dataPasien)
                setError('')
            } catch {
                if (aktif) setError('Sebagian ringkasan belum dapat dimuat. Coba muat ulang halaman.')
            } finally {
                memuat = false
            }
        }

        muatRingkasan()
        const timer = setInterval(() => {
            if (!document.hidden) {
                muatRingkasan()
                setNow(Date.now())
            }
        }, 15000)
        return () => {
            aktif = false
            clearInterval(timer)
        }
    }, [])

    const tagihanBulanIni = useMemo(() => tagihan.filter((item) => {
        const date = new Date(item.date)
        const current = new Date(now)
        return date.getMonth() === current.getMonth() && date.getFullYear() === current.getFullYear()
    }), [tagihan, now])
    const omzetBulanIni = tagihanBulanIni
        .filter((item) => item.status === 'dibayar')
        .reduce((sum, item) => sum + Number(item.total || 0), 0)
    const tagihanMenunggu = tagihanBulanIni.filter((item) => item.status === 'menunggu_pembayaran').length
    const bookingHariIni = antrean.filter((item) => item.status !== 'dibatalkan').slice(0, 12)
    const menungguKonfirmasi = bookingHariIni.filter((item) => item.status === 'menunggu_konfirmasi').length
    const terjadwal = bookingHariIni.filter((item) => ['terjadwal', 'sedang_diperiksa'].includes(item.status)).length
    const selesai = bookingHariIni.filter((item) => item.status === 'selesai').length

    const pasienTerdaftar = 5 + pasien.length
    const pasienBaruBulanIni = pasien.filter((item) => {
        if (!item.registered_at && !item.created_at) return false
        const date = new Date(item.registered_at || item.created_at)
        const current = new Date(now)
        return date.getMonth() === current.getMonth() && date.getFullYear() === current.getFullYear()
    }).length
    const dataGrafikKunjungan = useMemo(() => {
        const sekarang = new Date(now)
        const mulai = new Date(sekarang.getFullYear(), sekarang.getMonth() - 1, 26)
        const akhir = new Date(sekarang.getFullYear(), sekarang.getMonth(), 25)
        const hari = []
        for (const tanggal = new Date(mulai); tanggal <= akhir; tanggal.setDate(tanggal.getDate() + 1)) {
            const salin = new Date(tanggal)
            const key = `${salin.getFullYear()}-${String(salin.getMonth() + 1).padStart(2, '0')}-${String(salin.getDate()).padStart(2, '0')}`
            hari.push({ key, tanggal: salin, jumlah: 0, rincian: [] })
        }

        const kunjunganPerTanggal = new Map(hari.map((item) => [item.key, item]))
        pasien.forEach((item) => {
            const riwayatMedis = Array.isArray(item.medical_history) ? item.medical_history : []
            const riwayatAktivitas = Array.isArray(item.activity_history) ? item.activity_history : []
            const kunjungan = riwayatMedis.length
                ? riwayatMedis
                : riwayatAktivitas.filter((aktivitas) => /rekam medis|kunjungan/i.test(aktivitas.type || ''))
            const catatan = kunjungan.length
                ? kunjungan
                : item.last_visit ? [{ date: item.last_visit, service: item.last_visit_service }] : []

            catatan.forEach((record) => {
                const tanggal = record.date || record.tanggal || record.created_at
                if (!tanggal) return
                const hariKunjungan = kunjunganPerTanggal.get(String(tanggal).slice(0, 10))
                if (!hariKunjungan) return
                hariKunjungan.jumlah += 1
                const layanan = record.service || record.layanan || record.poli || record.kategori ||
                    record.diagnosis || record.complaint || record.keluhan || record.description || 'Kunjungan'
                hariKunjungan.rincian.push(`${item.name}: ${layanan}`)
            })
        })

        return hari
    }, [pasien, now])

    return (
        <div className="dashboard-page">
            <header className="dashboard-header">
                <div>
                    <h1>Dashboard</h1>
                    <p>Ringkasan operasional Clover Vet · {tanggalHariIni(now)}</p>
                </div>
            </header>

            {error && <div className="dashboard-error" role="alert">{error}</div>}
            <section className="dashboard-kpis" aria-label="Ringkasan klinik">
                <KpiCard
                    icon={<FiCalendar />}
                    label="Booking Hari Ini"
                    value={`${bookingHariIni.length} jadwal`}
                    caption={<><span className={menungguKonfirmasi ? 'dashboard-pending-text' : ''}>{menungguKonfirmasi} menunggu konfirmasi</span> · {terjadwal} terjadwal · {selesai} selesai</>}
                />
                <KpiCard
                    icon={<FiHeart />}
                    label="Pasien Terdaftar"
                    value={`${pasienTerdaftar} ekor`}
                    caption={<span className="dashboard-positive">+{4 + pasienBaruBulanIni} pasien baru bulan ini</span>}
                />
                <KpiCard
                    icon={<FiDollarSign />}
                    label="Pendapatan Bulan Ini"
                    value={formatRupiah(omzetBulanIni)}
                    caption={`${tagihanMenunggu} tagihan menunggu pembayaran`}
                />
            </section>

            <VisitChart data={dataGrafikKunjungan} />

            <article className="dashboard-card dashboard-queue">
                <div className="dashboard-card-header dashboard-queue-header">
                    <div className="dashboard-queue-heading">
                        <h2>Jadwal & Antrean Hari Ini</h2>
                        <p>{bookingHariIni.length} jadwal · {menungguKonfirmasi} menunggu konfirmasi</p>
                    </div>
                    <Link to="/booking" className="dashboard-text-link">Selengkapnya <FiArrowRight /></Link>
                </div>
                <div className="dashboard-queue-table-wrap">
                    <table className="dashboard-queue-table">
                        <thead>
                            <tr><th>Jam</th><th>Pasien & Pemilik</th><th>Layanan</th><th>Dokter / Petugas</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            {bookingHariIni.map((booking) => (
                                <tr key={booking.id}>
                                    <td><span className="dashboard-time">{booking.time}</span></td>
                                    <td><strong>{booking.pet} · {booking.species}</strong><small>{booking.owner}</small></td>
                                    <td>{booking.service}</td>
                                    <td>{booking.doctor}</td>
                                    <td><BookingBadge status={booking.status} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </article>

        </div>
    )
}

function VisitChart({ data }) {
    const width = 720
    const height = 250
    const left = 38
    const right = 12
    const top = 14
    const bottom = 38
    const plotWidth = width - left - right
    const plotHeight = height - top - bottom
    const interval = Math.max(5, Math.ceil(Math.max(0, ...data.map((item) => item.jumlah)) / 30) * 5)
    const max = interval * 6
    const steps = 6
    const points = data.map((item, index) => ({
        ...item,
        x: left + (index / Math.max(data.length - 1, 1)) * plotWidth,
        y: top + plotHeight - (item.jumlah / max) * plotHeight,
    }))
    const total = data.reduce((sum, item) => sum + item.jumlah, 0)
    const rentang = data.length
        ? `${new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(data[0].tanggal)} – ${new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(data[data.length - 1].tanggal)}`
        : ''
    const labelIndex = new Set([0, ...data.map((_, index) => index).filter((index) => index % 5 === 0), data.length - 1])
    const areaPoints = points.length
        ? `${points[0].x},${top + plotHeight} ${points.map((point) => `${point.x},${point.y}`).join(' ')} ${points[points.length - 1].x},${top + plotHeight}`
        : ''

    return (
        <article className="dashboard-card dashboard-patient-chart">
            <div className="dashboard-card-header">
                <div><h2>Grafik Kunjungan Pasien Per Periode</h2><p>Periode {rentang} · {total} kunjungan</p></div>
            </div>
            <div className="dashboard-chart-wrap">
                <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={`Grafik kunjungan pasien dari tanggal 26 bulan sebelumnya sampai tanggal 25 bulan ini, total ${total} kunjungan`}>
                    <defs>
                        <linearGradient id="dashboard-visit-area" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#3b6249" stopOpacity="0.24" />
                            <stop offset="100%" stopColor="#3b6249" stopOpacity="0.02" />
                        </linearGradient>
                    </defs>
                    {Array.from({ length: steps + 1 }, (_, step) => {
                        const value = max - step * interval
                        const y = top + (step / steps) * plotHeight
                        return (
                            <g key={step}>
                                <line x1={left} x2={width - right} y1={y} y2={y} className="dashboard-chart-gridline" />
                                <text x={left - 10} y={y + 4} className="dashboard-chart-axis-label" textAnchor="end">{value}</text>
                            </g>
                        )
                    })}
                    {areaPoints && <polygon points={areaPoints} className="dashboard-chart-area" />}
                    <polyline points={points.map((point) => `${point.x},${point.y}`).join(' ')} className="dashboard-chart-line" />
                    {points.map((point, index) => (
                        <g
                            key={point.key}
                            className="dashboard-chart-point-group"
                            tabIndex="0"
                            role="img"
                            aria-label={`${new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(point.tanggal)}: ${point.jumlah} kunjungan`}
                        >
                            <title>{[
                                new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(point.tanggal),
                                `Total kunjungan: ${point.jumlah}`,
                                'Rincian layanan:',
                                ...(point.rincian.length ? point.rincian : ['Tidak ada rincian layanan']),
                            ].join('\n')}</title>
                            <circle cx={point.x} cy={point.y} r="8" className="dashboard-chart-hit-area" />
                            <circle cx={point.x} cy={point.y} r="3.5" className="dashboard-chart-point" />
                            {labelIndex.has(index) && (
                                <text x={point.x} y={height - 12} className="dashboard-chart-axis-label" textAnchor="middle">
                                    {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(point.tanggal)}
                                </text>
                            )}
                        </g>
                    ))}
                </svg>
            </div>
            {!total && <p className="dashboard-chart-empty">Belum ada data kunjungan pada periode ini.</p>}
        </article>
    )
}

function KpiCard({ icon, label, value, caption }) {
    return (
        <article className="dashboard-kpi-card">
            <div className="dashboard-kpi-heading">
                <span className="dashboard-kpi-label">{label}</span>
                <span className="dashboard-kpi-icon">{icon}</span>
            </div>
            <strong className="dashboard-kpi-value">{value}</strong>
            <span className="dashboard-kpi-caption">{caption}</span>
        </article>
    )
}

function BookingBadge({ status }) {
    return <span className={`dashboard-booking-badge ${status}`}>{STATUS_BOOKING[status]}</span>
}

export default Dashboard
