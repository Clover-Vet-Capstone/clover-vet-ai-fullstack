import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    FiAlertTriangle, FiArrowRight, FiCalendar, FiClipboard, FiDollarSign,
    FiHeart, FiMessageCircle, FiPlus, FiX,
} from 'react-icons/fi'
import { getTagihanList, getPasienList, STATUS as STATUS_TAGIHAN } from '../services/tagihanService'
import { getPercakapanList } from '../services/chatbotService'
import { formatRupiah, formatTanggal } from '../utils/format'
import './Dashboard.css'

const STATUS_BOOKING = {
    menunggu_konfirmasi: 'Menunggu Konfirmasi',
    terjadwal: 'Terjadwal',
    sedang_diperiksa: 'Sedang Diperiksa',
    selesai: 'Selesai',
}

const DAFTAR_ANTREAN = [
    { time: '09:00', pet: 'Mochi', species: 'Kucing', owner: 'Rina', service: 'Konsultasi', doctor: 'DrH. Syaiful Islam', status: 'menunggu_konfirmasi' },
    { time: '09:30', pet: 'Bolu', species: 'Anjing', owner: 'Dewi', service: 'Vaksinasi', doctor: 'DrH. Indra Permana', status: 'terjadwal' },
    { time: '10:00', pet: 'Oyen', species: 'Kucing', owner: 'Andi', service: 'Konsultasi', doctor: 'DrH. Syaiful Islam', status: 'sedang_diperiksa' },
    { time: '10:30', pet: 'Luna', species: 'Kelinci', owner: 'Nadia', service: 'Grooming', doctor: 'Bagas Groomer', status: 'terjadwal' },
    { time: '11:00', pet: 'Kiki', species: 'Hamster', owner: 'Rina', service: 'Pemeriksaan', doctor: 'DrH. Indra Permana', status: 'selesai' },
    { time: '11:30', pet: 'Milo', species: 'Kucing', owner: 'Fajar', service: 'Grooming', doctor: 'Bagas Groomer', status: 'selesai' },
    { time: '13:00', pet: 'Coco', species: 'Anjing', owner: 'Budi', service: 'Kontrol Ulang', doctor: 'DrH. Syaiful Islam', status: 'menunggu_konfirmasi' },
    { time: '13:30', pet: 'Mimi', species: 'Kucing', owner: 'Sari', service: 'Vaksinasi', doctor: 'DrH. Indra Permana', status: 'terjadwal' },
    { time: '14:00', pet: 'Snowy', species: 'Kelinci', owner: 'Ayu', service: 'Konsultasi', doctor: 'DrH. Syaiful Islam', status: 'terjadwal' },
    { time: '14:30', pet: 'Toby', species: 'Anjing', owner: 'Arman', service: 'Grooming', doctor: 'Bagas Groomer', status: 'menunggu_konfirmasi' },
    { time: '15:00', pet: 'Moka', species: 'Kucing', owner: 'Lia', service: 'Kontrol Ulang', doctor: 'DrH. Indra Permana', status: 'terjadwal' },
    { time: '16:00', pet: 'Piko', species: 'Burung', owner: 'Dimas', service: 'Pemeriksaan', doctor: 'DrH. Syaiful Islam', status: 'selesai' },
].map((item, index) => ({ ...item, id: `dashboard-${index + 1}` }))

const DISTRIBUSI_LAYANAN = [
    { label: 'Konsultasi & Pemeriksaan Umum', count: 24, percent: 45, className: 'konsultasi' },
    { label: 'Vaksinasi & Sterilisasi', count: 16, percent: 30, className: 'vaksinasi' },
    { label: 'Grooming & Perawatan', count: 13, percent: 25, className: 'grooming' },
]

const WAKTU_MUAT = Date.now()

function waktuLalu(menit) {
    return new Date(Date.now() - menit * 60 * 1000).toISOString()
}

const AKTIVITAS_REKAM_MEDIS = [
    { id: 'RM-202611-005', type: 'rekam-medis', title: 'Rekam medis baru', patient: 'Mochi · Rina', description: 'Pemeriksaan FLUTD', timestamp: waktuLalu(15) },
    { id: 'RM-202611-004', type: 'rekam-medis', title: 'Rekam medis diperbarui', patient: 'Bolu · Dewi', description: 'Kontrol dermatitis', timestamp: waktuLalu(58) },
    { id: 'RM-202611-003', type: 'rekam-medis', title: 'Vaksinasi dicatat', patient: 'Oyen · Andi', description: 'Vaksinasi F3', timestamp: waktuLalu(130) },
]

function tanggalHariIni(waktu) {
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }).format(new Date(waktu))
}

function relativeTime(waktu, sekarang) {
    const menit = Math.max(0, Math.floor((sekarang - new Date(waktu).getTime()) / 60000))
    if (menit < 1) return 'Baru saja'
    if (menit < 60) return `${menit} menit lalu`
    const jam = Math.floor(menit / 60)
    if (jam < 24) return `${jam} jam lalu`
    return formatTanggal(waktu)
}

function Dashboard() {
    const [tagihan, setTagihan] = useState([])
    const [pasien, setPasien] = useState([])
    const [percakapan, setPercakapan] = useState([])
    const [antrean, setAntrean] = useState(DAFTAR_ANTREAN)
    const [error, setError] = useState('')
    const [pesan, setPesan] = useState('')
    const [now, setNow] = useState(WAKTU_MUAT)

    useEffect(() => {
        let aktif = true
        let memuat = false

        async function muatRingkasan() {
            if (memuat) return
            memuat = true
            try {
                const [dataTagihan, dataPasien, dataPercakapan] = await Promise.all([
                    getTagihanList(),
                    getPasienList(),
                    getPercakapanList(),
                ])
                if (!aktif) return
                setTagihan(dataTagihan)
                setPasien(dataPasien)
                setPercakapan(dataPercakapan)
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
    const perluAdmin = percakapan.filter((item) => item.handover)
    const darurat = perluAdmin.filter((item) => item.reason === 'darurat').length
    const bookingHariIni = antrean.filter((item) => item.status !== 'dibatalkan')
    const menungguKonfirmasi = bookingHariIni.filter((item) => item.status === 'menunggu_konfirmasi').length
    const terjadwal = bookingHariIni.filter((item) => ['terjadwal', 'sedang_diperiksa'].includes(item.status)).length
    const selesai = bookingHariIni.filter((item) => item.status === 'selesai').length

    const aktivitas = useMemo(() => {
        const dataTagihan = tagihan.map((item) => ({
            id: item.invoice_no,
            type: 'tagihan',
            title: item.status === 'dibayar' ? 'Tagihan dilunasi' : 'Tagihan dibuat',
            patient: item.patient_name,
            description: `${item.invoice_no} · ${formatRupiah(item.total)}`,
            timestamp: item.paid_at || item.date,
        }))
        return [...dataTagihan, ...AKTIVITAS_REKAM_MEDIS]
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, 4)
    }, [tagihan])

    function konfirmasiBooking(id) {
        setAntrean((sebelumnya) => sebelumnya.map((item) =>
            item.id === id ? { ...item, status: 'terjadwal' } : item
        ))
        setPesan('Booking berhasil dikonfirmasi')
    }

    const pasienTerdaftar = 5 + pasien.length
    const pasienBaruBulanIni = pasien.filter((item) => {
        if (!item.registered_at && !item.created_at) return false
        const date = new Date(item.registered_at || item.created_at)
        const current = new Date(now)
        return date.getMonth() === current.getMonth() && date.getFullYear() === current.getFullYear()
    }).length

    return (
        <div className="dashboard-page">
            <header className="dashboard-header">
                <div>
                    <h1>Dashboard</h1>
                    <p>Ringkasan operasional Clover Vet · {tanggalHariIni(now)}</p>
                </div>
                <div className="dashboard-quick-actions">
                    <Link to="/pasien" className="dashboard-outline"><FiPlus /> Pasien Baru</Link>
                    <Link to="/booking" className="dashboard-primary"><FiPlus /> Buat Booking</Link>
                </div>
            </header>

            {error && <div className="dashboard-error" role="alert">{error}</div>}
            {pesan && (
                <div className="dashboard-alert" role="status">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup notifikasi"><FiX /></button>
                </div>
            )}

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
                <KpiCard
                    icon={<FiMessageCircle />}
                    label="Chat Perlu Admin"
                    value={`${perluAdmin.length} percakapan`}
                    caption={<><span className="dashboard-urgent-chip">{darurat} berstatus Darurat</span></>}
                    urgent={darurat > 0}
                />
            </section>

            <section className="dashboard-operational">
                <article className="dashboard-card dashboard-queue">
                    <div className="dashboard-card-header">
                        <div>
                            <h2>Jadwal & Antrean Hari Ini</h2>
                            <p>{bookingHariIni.length} jadwal · {menungguKonfirmasi} menunggu konfirmasi</p>
                        </div>
                        <Link to="/booking" className="dashboard-text-link">Lihat Semua Booking <FiArrowRight /></Link>
                    </div>
                    <div className="dashboard-queue-table-wrap">
                        <table className="dashboard-queue-table">
                            <thead>
                                <tr><th>Jam</th><th>Pasien & Pemilik</th><th>Layanan</th><th>Dokter / Petugas</th><th>Status & Aksi</th></tr>
                            </thead>
                            <tbody>
                                {bookingHariIni.slice(0, 6).map((booking) => (
                                    <tr key={booking.id}>
                                        <td><span className="dashboard-time">{booking.time}</span></td>
                                        <td><strong>{booking.pet} · {booking.species}</strong><small>{booking.owner}</small></td>
                                        <td>{booking.service}</td>
                                        <td>{booking.doctor}</td>
                                        <td>
                                            <div className="dashboard-queue-actions">
                                                <BookingBadge status={booking.status} />
                                                {booking.status === 'menunggu_konfirmasi' ? (
                                                    <button className="dashboard-mini-action" onClick={() => konfirmasiBooking(booking.id)}>Konfirmasi</button>
                                                ) : ['terjadwal', 'sedang_diperiksa'].includes(booking.status) ? (
                                                    <Link className="dashboard-mini-action" to="/rekam-medis">Periksa</Link>
                                                ) : null}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </article>

                <article className="dashboard-card dashboard-escalations">
                    <div className="dashboard-card-header">
                        <div className="dashboard-escalation-title">
                            <h2>Perlu Respons Admin</h2>
                            <span>{perluAdmin.length}</span>
                        </div>
                        <Link to="/chatbot" className="dashboard-text-link">Buka Chatbot <FiArrowRight /></Link>
                    </div>
                    <div className="dashboard-escalation-list">
                        {perluAdmin.slice(0, 3).map((chat) => (
                            <article className="dashboard-chat-item" key={chat.id}>
                                <div className="dashboard-chat-avatar">{(chat.nama || '?').charAt(0).toUpperCase()}</div>
                                <div className="dashboard-chat-content">
                                    <div className="dashboard-chat-top">
                                        <strong>{chat.nama || chat.no_hp}</strong>
                                        <time>{new Date(chat.pesan_terakhir.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</time>
                                    </div>
                                    <p><b>{chat.pesan_terakhir.pengirim === 'ai' ? 'AI:' : 'Pelanggan:'}</b> {chat.pesan_terakhir.teks}</p>
                                    <div className="dashboard-chat-bottom">
                                        {chat.reason === 'darurat' && <span className="dashboard-emergency"><FiAlertTriangle /> Darurat</span>}
                                        <span className="dashboard-admin-tag">Admin</span>
                                        <Link to="/chatbot" state={{ conversationId: chat.id }} className="dashboard-reply">Balas</Link>
                                    </div>
                                </div>
                            </article>
                        ))}
                        {perluAdmin.length === 0 && <p className="dashboard-empty">Tidak ada percakapan yang menunggu admin.</p>}
                    </div>
                </article>
            </section>

            <section className="dashboard-bottom">
                <article className="dashboard-card dashboard-services">
                    <div className="dashboard-card-header">
                        <div><h2>Distribusi Layanan Bulan Ini</h2><p>Proporsi kunjungan berdasarkan kategori layanan</p></div>
                    </div>
                    <div className="dashboard-service-list">
                        {DISTRIBUSI_LAYANAN.map((service) => (
                            <div className="dashboard-service-row" key={service.label}>
                                <div className="dashboard-service-label">
                                    <strong>{service.label}</strong>
                                    <span>{service.percent}% <small>· {service.count} kasus</small></span>
                                </div>
                                <div className="dashboard-progress"><span className={service.className} style={{ width: `${service.percent}%` }} /></div>
                            </div>
                        ))}
                    </div>
                    <p className="dashboard-demo-note">Distribusi adalah data contoh sampai statistik booking terhubung.</p>
                </article>

                <article className="dashboard-card dashboard-activity">
                    <div className="dashboard-card-header">
                        <div><h2>Rekam Medis & Tagihan Terbaru</h2><p>Aktivitas klinik terkini</p></div>
                        <Link to="/rekam-medis" className="dashboard-text-link">Lihat Rekam Medis <FiArrowRight /></Link>
                    </div>
                    <div className="dashboard-activity-list">
                        {aktivitas.map((item) => (
                            <article className="dashboard-activity-item" key={item.id}>
                                <span className={`dashboard-activity-icon ${item.type}`}>
                                    {item.type === 'tagihan' ? <FiDollarSign /> : <FiClipboard />}
                                </span>
                                <div className="dashboard-activity-copy">
                                    <div><strong>{item.title}</strong><time>{relativeTime(item.timestamp, now)}</time></div>
                                    <p>{item.patient} · {item.description}</p>
                                    {item.type === 'tagihan' && (
                                        <span className={`dashboard-activity-status ${item.status === 'dibayar' ? 'paid' : 'pending'}`}>
                                            {STATUS_TAGIHAN[item.status]}
                                        </span>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                </article>
            </section>
        </div>
    )
}

function KpiCard({ icon, label, value, caption, urgent = false }) {
    return (
        <article className={`dashboard-kpi-card ${urgent ? 'urgent' : ''}`}>
            <span className="dashboard-kpi-icon">{icon}</span>
            <span className="dashboard-kpi-label">{label}</span>
            <strong className="dashboard-kpi-value">{value}</strong>
            <span className="dashboard-kpi-caption">{caption}</span>
        </article>
    )
}

function BookingBadge({ status }) {
    return <span className={`dashboard-booking-badge ${status}`}>{STATUS_BOOKING[status]}</span>
}

export default Dashboard
