import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
    FiCalendar, FiCheck, FiClock, FiMessageCircle, FiPlus, FiSearch,
    FiX,
} from 'react-icons/fi'
import LocalizedDateInput from '../components/LocalizedDateInput'
import { getPasienList } from '../services/tagihanService'
import { getPenggunaAktif } from '../services/authService'
import { formatTanggalInput } from '../utils/format'
import './Booking.css'

const STATUS = {
    menunggu_konfirmasi: 'Menunggu Konfirmasi',
    terjadwal: 'Terjadwal',
    sedang_diperiksa: 'Sedang Diperiksa',
    selesai: 'Selesai',
    dibatalkan: 'Dibatalkan',
}

const LAYANAN = [
    'Konsultasi Umum',
    'Vaksinasi',
    'Grooming',
    'Sterilisasi / Bedah',
    'Kontrol Ulang',
]

const DOKTER = [
    { nama: 'drh. Syaiful Islam Tzar M. Yahya', peran: 'dokter' },
    { nama: 'drh. Indra Permana', peran: 'dokter' },
    { nama: 'Bagas (Groomer)', peran: 'groomer' },
]

const SLOT_JAM = Array.from({ length: 23 }, (_, index) => {
    const totalMenit = 9 * 60 + index * 30
    return `${String(Math.floor(totalMenit / 60)).padStart(2, '0')}:${String(totalMenit % 60).padStart(2, '0')}`
})

const STATUS_BOOKING_AKTIF = ['menunggu_konfirmasi', 'terjadwal', 'sedang_diperiksa']

function tanggalLokal(offset = 0) {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function kodeBooking(tanggal, nomor) {
    return `BKG-${tanggal.slice(0, 4)}${tanggal.slice(5, 7)}-${String(nomor).padStart(3, '0')}`
}

function buatPasienContoh(id, nama, spesies, pemilik, hp) {
    return { id, name: nama, species: spesies, owner_name: pemilik, owner_phone: hp }
}

const PASIEN_CONTOH = [
    buatPasienContoh('demo-1', 'Mochi', 'Kucing', 'Rina', '081234567890'),
    buatPasienContoh('demo-2', 'Bolu', 'Anjing', 'Dewi', '081298765432'),
    buatPasienContoh('demo-3', 'Oyen', 'Kucing', 'Andi', '081377766655'),
    buatPasienContoh('demo-4', 'Luna', 'Kelinci', 'Nadia', '081211122233'),
]

function buatBookingContoh() {
    const hariIni = tanggalLokal()
    const besok = tanggalLokal(1)
    return [
        {
            id: kodeBooking(hariIni, 4), date: hariIni, time: '09:00', patient: PASIEN_CONTOH[0],
            service: 'Konsultasi Umum', assignee: 'drh. Syaiful Islam Tzar M. Yahya',
            notes: 'Mochi lebih sering ke litter box dan kesulitan buang air kecil.',
            status: 'menunggu_konfirmasi', source: { role: 'ai', name: 'Clover AI' }, createdAt: `${hariIni}T07:45:00`,
        },
        {
            id: kodeBooking(hariIni, 3), date: hariIni, time: '10:00', patient: PASIEN_CONTOH[1],
            service: 'Konsultasi Umum', assignee: 'drh. Indra Permana',
            notes: 'Bolu sering menggaruk area telinga.',
            status: 'terjadwal', source: { role: 'admin', name: 'Salsa Admin' }, createdAt: `${hariIni}T08:10:00`,
        },
        {
            id: kodeBooking(hariIni, 2), date: hariIni, time: '11:00', patient: PASIEN_CONTOH[2],
            service: 'Vaksinasi', assignee: 'drh. Syaiful Islam Tzar M. Yahya',
            notes: 'Vaksinasi rutin F3.',
            status: 'sedang_diperiksa', source: { role: 'ai', name: 'Clover AI' }, createdAt: `${hariIni}T08:40:00`,
        },
        {
            id: kodeBooking(hariIni, 1), date: hariIni, time: '13:00', patient: PASIEN_CONTOH[3],
            service: 'Grooming', assignee: 'Bagas (Groomer)',
            notes: 'Grooming ringan dan potong kuku.',
            status: 'selesai', source: { role: 'admin', name: 'Salsa Admin' }, createdAt: `${hariIni}T09:00:00`,
        },
        {
            id: kodeBooking(besok, 5), date: besok, time: '14:00', patient: PASIEN_CONTOH[0],
            service: 'Kontrol Ulang', assignee: 'drh. Indra Permana',
            notes: 'Kontrol pasca perawatan.',
            status: 'dibatalkan', source: { role: 'ai', name: 'Clover AI' }, createdAt: `${hariIni}T10:20:00`,
        },
    ]
}

function tanggalPanjang(tanggal) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric',
    }).format(new Date(`${tanggal}T00:00:00`))
}

function jalurLayanan(service) {
    return service === 'Grooming' ? 'grooming' : 'medis'
}

function slotBelumLewat(date, time) {
    if (date !== tanggalLokal()) return true
    const sekarang = new Date()
    const menitSekarang = sekarang.getHours() * 60 + sekarang.getMinutes()
    const [jam, menit] = time.split(':').map(Number)
    return jam * 60 + menit > menitSekarang
}

function slotTersedia(bookings, service, date, time, excludeId) {
    if (!service || !date || !time || !slotBelumLewat(date, time)) return false
    const jalur = jalurLayanan(service)
    return !bookings.some((booking) =>
        booking.id !== excludeId &&
        STATUS_BOOKING_AKTIF.includes(booking.status) &&
        booking.date === date &&
        booking.time === time &&
        jalurLayanan(booking.service) === jalur
    )
}

function daftarSlotTersedia(bookings, service, date, excludeId) {
    if (!service || !date) return []
    return SLOT_JAM.filter((time) => slotTersedia(bookings, service, date, time, excludeId))
}

function daftarLayananTersedia(bookings, date, time, excludeId) {
    if (!date) return LAYANAN
    return LAYANAN.filter((service) => {
        if (time) return slotTersedia(bookings, service, date, time, excludeId)
        return daftarSlotTersedia(bookings, service, date, excludeId).length > 0
    })
}

function daftarPetugasTersedia(bookings, service, date, time, excludeId) {
    if (!service || !date || !time) return []
    return DOKTER.filter((person) => {
        const sesuaiLayanan = service === 'Grooming'
            ? person.peran === 'groomer'
            : person.peran === 'dokter'
        if (!sesuaiLayanan) return false
        return !bookings.some((booking) =>
            booking.id !== excludeId &&
            STATUS_BOOKING_AKTIF.includes(booking.status) &&
            booking.date === date &&
            booking.time === time &&
            booking.assignee === person.nama
        )
    })
}

function Booking() {
    const navigate = useNavigate()
    const location = useLocation()
    const [bookings, setBookings] = useState(buatBookingContoh)
    const [pasienTersimpan, setPasienTersimpan] = useState([])
    const [tanggalAktif, setTanggalAktif] = useState(tanggalLokal())
    const [keyword, setKeyword] = useState('')
    const [filterStatus, setFilterStatus] = useState('semua')
    const [detail, setDetail] = useState(null)
    const [formTerbuka, setFormTerbuka] = useState(Boolean(location.state?.pasienId))
    const [pesan, setPesan] = useState('')
    const pasienIdAwal = location.state?.pasienId || ''

    useEffect(() => {
        let aktif = true
        getPasienList().then((data) => {
            if (aktif) setPasienTersimpan(data)
        }).catch(() => {
            if (aktif) setPesan('Data pasien dari layanan belum dapat dimuat.')
        })
        return () => { aktif = false }
    }, [])

    const pasienList = useMemo(() => [...PASIEN_CONTOH, ...pasienTersimpan], [pasienTersimpan])
    const bookingTanggal = bookings.filter((item) => item.date === (tanggalAktif || tanggalLokal()))
    const bookingTampil = bookings.filter((item) => {
        const q = keyword.trim().toLowerCase()
        const sesuaiKata = !q || [
            item.id, item.patient.name, item.patient.species, item.patient.owner_name,
            item.patient.owner_phone, item.assignee, item.service, item.notes,
        ].some((value) => value?.toLowerCase().includes(q))
        const sesuaiTanggal = !tanggalAktif || item.date === tanggalAktif
        const sesuaiStatus = filterStatus === 'semua' ||
            (filterStatus === 'terjadwal' ? ['terjadwal', 'sedang_diperiksa'].includes(item.status) : item.status === filterStatus)
        return sesuaiKata && sesuaiTanggal && sesuaiStatus
    })

    const ringkasan = {
        terjadwalDitangani: bookingTanggal.filter((item) => ['terjadwal', 'sedang_diperiksa'].includes(item.status)).length,
        menunggu: bookingTanggal.filter((item) => item.status === 'menunggu_konfirmasi').length,
        selesai: bookingTanggal.filter((item) => item.status === 'selesai').length,
        dibatalkan: bookingTanggal.filter((item) => item.status === 'dibatalkan').length,
    }

    function ubahBooking(id, perubahan) {
        setBookings((sebelumnya) => sebelumnya.map((item) => item.id === id ? { ...item, ...perubahan } : item))
        setDetail((sebelumnya) => sebelumnya?.id === id ? { ...sebelumnya, ...perubahan } : sebelumnya)
    }

    function simpanBooking(data) {
        const bulanTanggal = data.date
        const awalanKode = `BKG-${bulanTanggal.slice(0, 4)}${bulanTanggal.slice(5, 7)}-`
        const urutan = bookings.filter((item) => item.id.startsWith(awalanKode)).length + 1
        const pengguna = getPenggunaAktif()
        const booking = {
            id: kodeBooking(bulanTanggal, urutan),
            date: data.date,
            time: data.time,
            patient: data.patient,
            service: data.service,
            assignee: data.assignee,
            notes: data.notes.trim(),
            status: 'menunggu_konfirmasi',
            source: { role: pengguna.peran === 'dokter' ? 'dokter' : 'admin', name: pengguna.nama },
            createdAt: new Date().toISOString(),
        }
        setBookings((sebelumnya) => [booking, ...sebelumnya])
        setFormTerbuka(false)
        setPesan(`Booking ${booking.id} berhasil dibuat`)
        setTanggalAktif(booking.date)
    }

    function tampilkanDetail(booking) {
        setDetail(booking)
    }

    return (
        <div className="booking-page">
            <header className="booking-header">
                <div>
                    <h1>Booking</h1>
                    <p>Kelola jadwal janji temu klinik, konfirmasi reservasi WhatsApp, dan antrean layanan</p>
                </div>
                <div className="booking-header-actions">
                    <button className="booking-primary" onClick={() => setFormTerbuka(true)}>
                        <FiPlus /> Buat Booking
                    </button>
                </div>
            </header>

            {pesan && (
                <div className="booking-alert" role="status">
                    <span>{pesan}</span>
                    <button onClick={() => setPesan('')} aria-label="Tutup notifikasi"><FiX /></button>
                </div>
            )}

            <section className="booking-summary" aria-label="Ringkasan booking">
                <Summary icon={<FiCalendar />} label="Terjadwal dan Ditangani" value={`${ringkasan.terjadwalDitangani} jadwal`} />
                <Summary icon={<FiClock />} label="Menunggu Konfirmasi" value={`${ringkasan.menunggu} jadwal`} />
                <Summary icon={<FiCheck />} label="Selesai" value={`${ringkasan.selesai} jadwal`} />
                <Summary icon={<FiX />} label="Dibatalkan" value={`${ringkasan.dibatalkan} jadwal`} />
            </section>

            <section className="booking-directory">
                <div className="booking-toolbar">
                    <div className="booking-search-group">
                        <div className="booking-date-controls">
                            <LocalizedDateInput
                                className="booking-date-input"
                                value={tanggalAktif}
                                onChange={setTanggalAktif}
                                ariaLabel="Pilih tanggal booking"
                            />
                        </div>
                        <label className="booking-search">
                            <FiSearch aria-hidden="true" />
                            <input
                                value={keyword}
                                onChange={(event) => setKeyword(event.target.value)}
                                placeholder="Cari kode booking, nama hewan, pemilik, atau dokter..."
                                aria-label="Cari booking"
                            />
                        </label>
                    </div>
                    <div className="booking-filters" aria-label="Filter status booking">
                        {[
                            { value: 'semua', label: 'Semua' },
                            { value: 'menunggu_konfirmasi', label: 'Menunggu Konfirmasi' },
                            { value: 'terjadwal', label: 'Terjadwal' },
                            { value: 'selesai', label: 'Selesai' },
                            { value: 'dibatalkan', label: 'Dibatalkan' },
                        ].map((filter) => (
                            <button
                                key={filter.value}
                                className={filterStatus === filter.value ? 'aktif' : ''}
                                onClick={() => setFilterStatus(filter.value)}
                                aria-pressed={filterStatus === filter.value}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="booking-table-wrap">
                    <table className="booking-table">
                        <thead>
                            <tr>
                                <th>Kode & Waktu</th>
                                <th>Pasien & Pemilik</th>
                                <th>Layanan & Keluhan</th>
                                <th>Dokter / Petugas</th>
                                <th>Sumber</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bookingTampil.length === 0 ? (
                                <tr><td className="booking-empty" colSpan="7">Tidak ada booking untuk filter ini.</td></tr>
                            ) : bookingTampil.map((booking) => (
                                <tr key={booking.id}>
                                    <td>
                                        <strong className="booking-code">{booking.id}</strong>
                                        <small>{tanggalPanjang(booking.date)} · {booking.time}</small>
                                    </td>
                                    <td>
                                        <strong className="booking-cell-main">{booking.patient.name} · {booking.patient.species}</strong>
                                        <small>{booking.patient.owner_name} · {booking.patient.owner_phone}</small>
                                    </td>
                                    <td>
                                        <strong className="booking-cell-main">{booking.service}</strong>
                                        <small className="booking-note" title={booking.notes || 'Tidak ada catatan'}>{booking.notes || 'Tidak ada catatan'}</small>
                                    </td>
                                    <td>{booking.assignee}</td>
                                    <td><SourceBadge source={booking.source} /></td>
                                    <td><StatusBadge status={booking.status} /></td>
                                    <td>
                                        <div className="booking-row-actions">
                                            {booking.status === 'menunggu_konfirmasi' ? (
                                            <button className="booking-outline booking-confirm" onClick={() => tampilkanDetail(booking)}>
                                                    Konfirmasi
                                                </button>
                                            ) : booking.status !== 'dibatalkan' ? (
                                                <button className="booking-outline" onClick={() => tampilkanDetail(booking)}>Detail</button>
                                            ) : null}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {formTerbuka && (
                <FormDrawer
                    patients={pasienList}
                    bookings={bookings}
                    initialPatientId={pasienIdAwal}
                    onClose={() => setFormTerbuka(false)}
                    onSave={simpanBooking}
                />
            )}
            {detail && (
                <DetailDrawer
                    key={detail.id}
                    booking={detail}
                    bookings={bookings}
                    onClose={() => setDetail(null)}
                    onChangeStatus={(status) => {
                        ubahBooking(detail.id, { status })
                        setPesan(`Status booking ${detail.id} diperbarui menjadi ${STATUS[status]}`)
                    }}
                    onReschedule={(schedule) => {
                        ubahBooking(detail.id, { ...schedule, status: 'terjadwal' })
                        setPesan(`Jadwal booking ${detail.id} berhasil diubah`)
                    }}
                    onTagihan={() => navigate('/tagihan/baru', {
                        state: { pasienId: detail.patient.id, bookingId: detail.id, bookingDraft: detail },
                    })}
                />
            )}
        </div>
    )
}

function Summary({ icon, label, value }) {
    return (
        <article className="booking-summary-card">
            <div className="booking-summary-heading">
                <span>{label}</span>
                <span className="booking-summary-icon">{icon}</span>
            </div>
            <strong>{value}</strong>
        </article>
    )
}

function StatusBadge({ status }) {
    return <span className={`booking-status ${status}`}>{STATUS[status] || status}</span>
}

function labelPeranSumber(source) {
    const role = typeof source === 'string'
        ? (source === 'WhatsApp AI' ? 'ai' : source.toLowerCase())
        : source?.role || 'ai'
    return role === 'ai' ? 'AI' : role === 'dokter' ? 'Dokter' : 'Admin'
}

function sumberLengkap(source) {
    const role = labelPeranSumber(source)
    const name = typeof source === 'string'
        ? (source === 'WhatsApp AI' ? 'Clover AI' : source)
        : source?.name || 'Clover AI'
    return `${role} · ${name}`
}

function SourceBadge({ source }) {
    const role = typeof source === 'string'
        ? (source === 'WhatsApp AI' ? 'ai' : source.toLowerCase())
        : source?.role || 'ai'
    const roleLabel = labelPeranSumber(source)
    const name = typeof source === 'string'
        ? (source === 'WhatsApp AI' ? 'Clover AI' : source)
        : source?.name || 'Clover AI'
    return (
        <span className={`booking-source ${role}`}>
            {role === 'ai' && <FiMessageCircle />}
            {roleLabel} · {name}
        </span>
    )
}

function Drawer({ title, subtitle, onClose, children, className = '' }) {
    return (
        <div className="booking-overlay" onMouseDown={onClose}>
            <section
                className={`booking-drawer ${className}`}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <header className="booking-drawer-header">
                    <div>
                        <h2>{title}</h2>
                        {subtitle && <p>{subtitle}</p>}
                    </div>
                    <button className="booking-close" onClick={onClose} aria-label="Tutup drawer"><FiX /></button>
                </header>
                {children}
            </section>
        </div>
    )
}

function FormDrawer({ patients, bookings, initialPatientId, onClose, onSave }) {
    const [patientId, setPatientId] = useState(initialPatientId)
    const [service, setService] = useState('')
    const [assignee, setAssignee] = useState('')
    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
    const [notes, setNotes] = useState('')
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)

    const layananTersedia = daftarLayananTersedia(bookings, date, time)
    const slotTersedia = daftarSlotTersedia(bookings, service, date)
    const petugasTersedia = slotTersedia.includes(time)
        ? daftarPetugasTersedia(bookings, service, date, time)
        : []
    const pasienDipilih = patients.find((patient) => patient.id === patientId)
    const phone = pasienDipilih?.owner_phone || ''

    function ubahLayanan(value) {
        setService(value)
        setTime('')
        setAssignee('')
    }

    function ubahTanggal(value) {
        setDate(value)
        setTime('')
        setAssignee('')
        if (service && !daftarLayananTersedia(bookings, value, '').includes(service)) {
            setService('')
        }
    }

    async function submit(event) {
        event.preventDefault()
        setError('')
        const patient = patients.find((item) => item.id === patientId)
        if (!patient) {
            setError('Pilih pasien yang terdaftar terlebih dahulu.')
            return
        }

        if (!service || !date || !slotTersedia.includes(time) || !petugasTersedia.some((person) => person.nama === assignee)) {
            setError('Pilih layanan, tanggal, slot yang tersedia, dan dokter / petugas.')
            return
        }

        setSaving(true)
        try {
            await onSave({
                patient,
                service,
                assignee,
                date,
                time,
                notes,
            })
        } catch {
            setError('Booking belum berhasil disimpan. Silakan coba kembali.')
            setSaving(false)
        }
    }

    return (
        <Drawer title="Buat Booking" subtitle="Atur pasien, layanan, dan jadwal kunjungan" onClose={onClose} className="booking-form-drawer">
            <form className="booking-form" onSubmit={submit}>
                <div className="booking-form-content">
                    <section className="booking-form-section">
                        <div className="booking-form-grid booking-form-primary-fields">
                            <label className="booking-field">
                                Pilih Pasien *
                                <select className="booking-patient-select" value={patientId} onChange={(event) => setPatientId(event.target.value)} required>
                                    <option value="" disabled>Pilih pasien</option>
                                    {patients.map((patient) => (
                                        <option key={patient.id} value={patient.id}>{patient.name} · {patient.species} · {patient.owner_name}</option>
                                    ))}
                                </select>
                            </label>
                            <div className="booking-field booking-owner-contact">
                                <span>Kontak Pemilik</span>
                                {phone
                                    ? <span className="booking-owner-contact-value" aria-live="polite">{phone}</span>
                                    : <span className="booking-owner-contact-value booking-placeholder" aria-live="polite">08xxxxxxxxxx</span>}
                            </div>
                        </div>
                        <div className="booking-form-grid booking-form-fields">
                            <label className="booking-field">Jenis Layanan *
                                <select value={service} onChange={(event) => ubahLayanan(event.target.value)} required>
                                    <option value="" disabled>Pilih layanan</option>
                                    {layananTersedia.map((item) => <option key={item} value={item}>{item}</option>)}
                                </select>
                            </label>
                            <label className="booking-field">Tanggal Kunjungan *
                                <LocalizedDateInput
                                    className="booking-form-date"
                                    min={tanggalLokal()}
                                    required
                                    value={date}
                                    onChange={ubahTanggal}
                                    ariaLabel="Tanggal kunjungan"
                                />
                            </label>
                        </div>
                        <div className="booking-form-grid booking-form-fields">
                            <label className="booking-field">Slot Jam *
                                <select value={time} onChange={(event) => { setTime(event.target.value); setAssignee('') }} required disabled={!service || !date || !slotTersedia.length}>
                                    <option value="" disabled>00:00</option>
                                    {slotTersedia.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                                </select>
                                {service && date && !slotTersedia.length && <small>Tidak ada slot tersedia untuk layanan dan tanggal ini.</small>}
                            </label>
                            <label className="booking-field">Dokter / Petugas *
                                <select value={assignee} onChange={(event) => setAssignee(event.target.value)} required disabled={!petugasTersedia.length}>
                                    <option value="" disabled>Pilih dokter/petugas</option>
                                    {petugasTersedia.map((person) => <option key={person.nama} value={person.nama}>{person.nama}</option>)}
                                </select>
                            </label>
                        </div>
                        <label className="booking-field">Keluhan / Catatan Reservasi
                            <textarea rows="2" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Catatan singkat dari pemilik atau chatbot" />
                        </label>
                    </section>
                    {error && <p className="booking-form-error" role="alert">{error}</p>}
                </div>
                <footer className="booking-form-footer">
                    <button type="button" className="booking-cancel" onClick={onClose} disabled={saving}>Batal</button>
                    <button type="submit" className="booking-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Booking'}</button>
                </footer>
            </form>
        </Drawer>
    )
}

function DetailDrawer({ booking, bookings, onClose, onChangeStatus, onReschedule, onTagihan }) {
    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
    const [service, setService] = useState('')
    const [assignee, setAssignee] = useState('')
    const [tab, setTab] = useState('jadwal')
    const [error, setError] = useState('')
    const isGrooming = booking.service === 'Grooming'
    const phone = booking.patient.owner_phone || ''
    const whatsapp = phone.replace(/\D/g, '').replace(/^0/, '62')
    const slotTersedia = daftarSlotTersedia(bookings, service, date, booking.id)
    const waktuTersedia = slotTersedia.includes(time)
    const layananTersedia = daftarLayananTersedia(bookings, date, waktuTersedia ? time : '', booking.id)
    const petugasTersedia = waktuTersedia
        ? daftarPetugasTersedia(bookings, service, date, time, booking.id)
        : []
    const tampilkanReschedule = !['sedang_diperiksa', 'selesai'].includes(booking.status)
    const bisaReschedule = tampilkanReschedule && booking.status !== 'dibatalkan'
    const tabReschedule = tab === 'reschedule' && bisaReschedule
    const nextStatus = {
        terjadwal: { status: 'sedang_diperiksa', label: 'Mulai Pemeriksaan' },
        sedang_diperiksa: { status: 'selesai', label: 'Tandai Selesai' },
        menunggu_konfirmasi: { status: 'terjadwal', label: 'Konfirmasi Booking' },
    }[booking.status]

    function ubahTanggal(value) {
        setDate(value)
        setTime('')
        setAssignee('')
        if (service && !daftarLayananTersedia(bookings, value, '', booking.id).includes(service)) {
            setService('')
        }
    }

    function ubahLayanan(value) {
        setService(value)
        setTime('')
        setAssignee('')
    }

    function reschedule() {
        if (!service || !date || !slotTersedia.includes(time) ||
            !petugasTersedia.some((person) => person.nama === assignee)) {
            setError('Pilih layanan, tanggal, slot yang tersedia, dan dokter / petugas.')
            return
        }
        setError('')
        onReschedule({ date, time, service, assignee })
        setTab('jadwal')
    }

    return (
        <Drawer title={booking.id} subtitle={`Dibuat ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(booking.createdAt))}`} onClose={onClose} className="booking-detail-drawer">
            <div className="booking-detail-layout">
                <div className="booking-detail-content">
                <div className="booking-detail-tabs" role="tablist" aria-label="Jadwal booking">
                    <button type="button" role="tab" aria-selected={!tabReschedule} className={!tabReschedule ? 'aktif' : ''} onClick={() => setTab('jadwal')}>Jadwal Saat Ini</button>
                    {tampilkanReschedule && (
                        <button type="button" role="tab" aria-selected={tabReschedule} className={tabReschedule ? 'aktif' : ''} onClick={() => setTab('reschedule')} disabled={!bisaReschedule}>Reschedule</button>
                    )}
                </div>

                {!tabReschedule ? (
                    <>
                        <section className="booking-detail-card">
                            <div className="booking-detail-pet">
                                <span className="booking-pet-avatar">{booking.patient.species === 'Kucing' ? '🐈' : booking.patient.species === 'Anjing' ? '🐕' : '🐾'}</span>
                                <div className="booking-detail-pet-info">
                                    <div className="booking-detail-pet-heading">
                                        <strong>{booking.patient.name}</strong>
                                        <StatusBadge status={booking.status} />
                                    </div>
                                    <span className="booking-detail-pet-subtitle">{booking.patient.species} · Pemilik {booking.patient.owner_name}</span>
                                </div>
                            </div>
                            <div className="booking-detail-grid">
                                <div><span>Layanan</span><strong>{booking.service}</strong></div>
                                <div>
                                    <span>Kontak Pemilik</span>
                                    {phone
                                        ? <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">{phone}</a>
                                        : <strong>Belum dicatat</strong>}
                                </div>
                                <div><span>Dokter / Petugas</span><strong>{booking.assignee}</strong></div>
                                <div><span>Sumber</span><strong>{sumberLengkap(booking.source)}</strong></div>
                                <div><span>Tanggal</span><strong>{formatTanggalInput(booking.date)}</strong></div>
                                <div><span>Jam</span><strong>{booking.time}</strong></div>
                            </div>
                        </section>

                        <section className="booking-complaint">
                            <h3>Keluhan / Catatan Reservasi</h3>
                            <p>{booking.notes || 'Tidak ada catatan dari pemilik.'}</p>
                        </section>
                    </>
                ) : (
                    <section className="booking-reschedule">
                        <div className="booking-detail-card booking-reschedule-summary">
                            <div className="booking-detail-pet">
                                <span className="booking-pet-avatar">{booking.patient.species === 'Kucing' ? '🐈' : booking.patient.species === 'Anjing' ? '🐕' : '🐾'}</span>
                                <div className="booking-detail-pet-info">
                                    <div className="booking-detail-pet-heading">
                                        <strong>{booking.patient.name}</strong>
                                        <StatusBadge status={booking.status} />
                                    </div>
                                    <span className="booking-detail-pet-subtitle">{booking.patient.species} · Pemilik {booking.patient.owner_name}</span>
                                </div>
                            </div>
                            <div className="booking-detail-grid booking-reschedule-meta">
                                <div>
                                    <span>Kontak Pemilik</span>
                                    {phone
                                        ? <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">{phone}</a>
                                        : <strong>Belum dicatat</strong>}
                                </div>
                                <div><span>Sumber</span><strong>{sumberLengkap(booking.source)}</strong></div>
                            </div>
                        </div>
                        <div className="booking-detail-card booking-reschedule-form-card">
                            <h3>Jadwal Baru</h3>
                            <div className="booking-form-grid booking-form-fields">
                                <label className="booking-field">Layanan *
                                    <select value={service} onChange={(event) => ubahLayanan(event.target.value)} required>
                                        <option value="" disabled>Pilih layanan</option>
                                        {layananTersedia.map((item) => <option key={item} value={item}>{item}</option>)}
                                    </select>
                                </label>
                                <label className="booking-field">Tanggal Kunjungan *
                                    <LocalizedDateInput
                                        className="booking-form-date"
                                        min={tanggalLokal()}
                                        required
                                        value={date}
                                        onChange={ubahTanggal}
                                        ariaLabel="Tanggal reschedule"
                                    />
                                </label>
                            </div>
                            <div className="booking-form-grid booking-form-fields">
                                <label className="booking-field">Slot Jam *
                                    <select value={waktuTersedia ? time : ''} onChange={(event) => { setTime(event.target.value); setAssignee('') }} required disabled={!service || !date || !slotTersedia.length}>
                                        <option value="" disabled>00:00</option>
                                        {slotTersedia.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                                    </select>
                                    {service && date && !slotTersedia.length && <small>Tidak ada slot tersedia untuk layanan dan tanggal ini.</small>}
                                </label>
                                <label className="booking-field">Dokter / Petugas *
                                    <select value={assignee} onChange={(event) => setAssignee(event.target.value)} required disabled={!petugasTersedia.length}>
                                        <option value="" disabled>Pilih dokter/petugas</option>
                                        {petugasTersedia.map((person) => <option key={person.nama} value={person.nama}>{person.nama}</option>)}
                                    </select>
                                </label>
                            </div>
                            {error && <p className="booking-form-error" role="alert">{error}</p>}
                        </div>
                    </section>
                )}

                </div>
                <footer className="booking-workflow">
                    {tab === 'reschedule' ? (
                        <>
                            <button type="button" className="booking-cancel" onClick={() => setTab('jadwal')}>Kembali</button>
                            <button type="button" className="booking-primary" onClick={reschedule}>Simpan Booking</button>
                        </>
                    ) : (
                        <>
                            {!['sedang_diperiksa', 'selesai', 'dibatalkan'].includes(booking.status) && (
                                <button className="booking-cancelled-action" onClick={() => onChangeStatus('dibatalkan')}>Batalkan Booking</button>
                            )}
                            {isGrooming && booking.status !== 'selesai' && (
                                <button className="booking-outline" onClick={onTagihan}>Buat Tagihan</button>
                            )}
                            {nextStatus && <button className="booking-primary" onClick={() => onChangeStatus(nextStatus.status)}>{nextStatus.label}</button>}
                        </>
                    )}
                </footer>
            </div>
        </Drawer>
    )
}

export default Booking
