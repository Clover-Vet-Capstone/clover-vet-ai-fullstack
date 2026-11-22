import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
    FiActivity, FiCalendar, FiCheck, FiClock, FiMessageCircle, FiPlus, FiSearch,
    FiUsers, FiX,
} from 'react-icons/fi'
import { getPasienList, tambahPasien } from '../services/tagihanService'
import { noHpValid, normalisasiNoHp } from '../utils/format'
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
    { nama: 'DrH. Syaiful Islam Tzar M. Yahya', peran: 'dokter' },
    { nama: 'DrH. Indra Permana', peran: 'dokter' },
    { nama: 'Bagas Groomer', peran: 'groomer' },
]

const SLOT_JAM = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00']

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
            service: 'Konsultasi Umum', assignee: 'DrH. Syaiful Islam Tzar M. Yahya',
            notes: 'Mochi lebih sering ke litter box dan kesulitan buang air kecil.',
            status: 'menunggu_konfirmasi', source: 'WhatsApp AI', createdAt: `${hariIni}T07:45:00`,
        },
        {
            id: kodeBooking(hariIni, 3), date: hariIni, time: '10:00', patient: PASIEN_CONTOH[1],
            service: 'Konsultasi Umum', assignee: 'DrH. Indra Permana',
            notes: 'Bolu sering menggaruk area telinga.',
            status: 'terjadwal', source: 'Admin', createdAt: `${hariIni}T08:10:00`,
        },
        {
            id: kodeBooking(hariIni, 2), date: hariIni, time: '11:00', patient: PASIEN_CONTOH[2],
            service: 'Vaksinasi', assignee: 'DrH. Syaiful Islam Tzar M. Yahya',
            notes: 'Vaksinasi rutin F3.',
            status: 'sedang_diperiksa', source: 'WhatsApp AI', createdAt: `${hariIni}T08:40:00`,
        },
        {
            id: kodeBooking(hariIni, 1), date: hariIni, time: '13:00', patient: PASIEN_CONTOH[3],
            service: 'Grooming', assignee: 'Bagas Groomer',
            notes: 'Grooming ringan dan potong kuku.',
            status: 'selesai', source: 'Admin', createdAt: `${hariIni}T09:00:00`,
        },
        {
            id: kodeBooking(besok, 5), date: besok, time: '14:00', patient: PASIEN_CONTOH[0],
            service: 'Kontrol Ulang', assignee: 'DrH. Indra Permana',
            notes: 'Kontrol pasca perawatan.',
            status: 'dibatalkan', source: 'WhatsApp AI', createdAt: `${hariIni}T10:20:00`,
        },
    ]
}

function tanggalPanjang(tanggal) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric',
    }).format(new Date(`${tanggal}T00:00:00`))
}

function Booking() {
    const navigate = useNavigate()
    const location = useLocation()
    const [bookings, setBookings] = useState(buatBookingContoh)
    const [pasienTersimpan, setPasienTersimpan] = useState([])
    const [tanggalAktif, setTanggalAktif] = useState(tanggalLokal())
    const [filterTanggal, setFilterTanggal] = useState('hari_ini')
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
        hariIni: bookingTanggal.length,
        menunggu: bookingTanggal.filter((item) => item.status === 'menunggu_konfirmasi').length,
        proses: bookingTanggal.filter((item) => ['terjadwal', 'sedang_diperiksa'].includes(item.status)).length,
        selesai: bookingTanggal.filter((item) => item.status === 'selesai').length,
    }

    function pilihTanggal(preset) {
        setFilterTanggal(preset)
        if (preset === 'semua') setTanggalAktif('')
        if (preset === 'hari_ini') setTanggalAktif(tanggalLokal())
        if (preset === 'besok') setTanggalAktif(tanggalLokal(1))
    }

    function ubahBooking(id, perubahan) {
        setBookings((sebelumnya) => sebelumnya.map((item) => item.id === id ? { ...item, ...perubahan } : item))
        setDetail((sebelumnya) => sebelumnya?.id === id ? { ...sebelumnya, ...perubahan } : sebelumnya)
    }

    async function simpanBooking(data) {
        let pasien = data.patient
        if (data.quickRegister) {
            pasien = await tambahPasien({
                name: data.quickRegister.name.trim(),
                species: data.quickRegister.species,
                owner_name: data.quickRegister.owner_name.trim(),
                owner_phone: normalisasiNoHp(data.quickRegister.owner_phone.trim()),
            })
            setPasienTersimpan((sebelumnya) => [...sebelumnya, pasien])
        }

        const bulanTanggal = data.date
        const awalanKode = `BKG-${bulanTanggal.slice(0, 4)}${bulanTanggal.slice(5, 7)}-`
        const urutan = bookings.filter((item) => item.id.startsWith(awalanKode)).length + 1
        const booking = {
            id: kodeBooking(bulanTanggal, urutan),
            date: data.date,
            time: data.time,
            patient: pasien,
            service: data.service,
            assignee: data.assignee,
            notes: data.notes.trim(),
            status: data.status,
            source: 'Admin',
            createdAt: new Date().toISOString(),
        }
        setBookings((sebelumnya) => [booking, ...sebelumnya])
        setFormTerbuka(false)
        setPesan(`Booking ${booking.id} berhasil dibuat`)
        setTanggalAktif(booking.date)
        setFilterTanggal('custom')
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
                    <div className="booking-date-controls">
                        <div className="booking-date-presets" aria-label="Filter tanggal booking">
                            {[
                                { key: 'semua', label: 'Semua Tanggal' },
                                { key: 'hari_ini', label: 'Hari Ini' },
                                { key: 'besok', label: 'Besok' },
                            ].map((preset) => (
                                <button
                                    key={preset.key}
                                    className={filterTanggal === preset.key ? 'aktif' : ''}
                                    onClick={() => pilihTanggal(preset.key)}
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                        <label className="booking-date-input">
                            <FiCalendar />
                            <input
                                type="date"
                                value={tanggalAktif}
                                onChange={(event) => {
                                    setTanggalAktif(event.target.value)
                                    setFilterTanggal('custom')
                                }}
                                aria-label="Pilih tanggal booking"
                            />
                        </label>
                    </div>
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
                <Summary icon={<FiCalendar />} label="Booking Hari Ini" value={`${ringkasan.hariIni} jadwal`} />
                <Summary icon={<FiClock />} label="Menunggu Konfirmasi" value={`${ringkasan.menunggu} jadwal`} />
                <Summary icon={<FiUsers />} label="Terjadwal & Proses" value={`${ringkasan.proses} jadwal`} />
                <Summary icon={<FiCheck />} label="Selesai Hari Ini" value={`${ringkasan.selesai} jadwal`} />
            </section>

            <section className="booking-directory">
                <div className="booking-toolbar">
                    <label className="booking-search">
                        <FiSearch aria-hidden="true" />
                        <input
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                            placeholder="Cari kode booking, nama hewan, pemilik, atau dokter..."
                            aria-label="Cari booking"
                        />
                    </label>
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
                                            {booking.status === 'menunggu_konfirmasi' && (
                                                <button className="booking-outline booking-confirm" onClick={() => {
                                                    ubahBooking(booking.id, { status: 'terjadwal' })
                                                    setPesan(`Booking ${booking.id} berhasil dikonfirmasi`)
                                                }}>
                                                    Konfirmasi
                                                </button>
                                            )}
                                            <button className="booking-outline" onClick={() => tampilkanDetail(booking)}>Detail</button>
                                            {['terjadwal', 'sedang_diperiksa'].includes(booking.status) && (
                                                <button
                                                    className="booking-icon-action"
                                                    onClick={() => navigate('/rekam-medis', { state: { pasienId: booking.patient.id, bookingId: booking.id } })}
                                                    title="Buka Rekam Medis"
                                                    aria-label={`Buka Rekam Medis untuk ${booking.patient.name}`}
                                                >
                                                    <FiActivity />
                                                </button>
                                            )}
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
                    initialPatientId={pasienIdAwal}
                    onClose={() => setFormTerbuka(false)}
                    onSave={simpanBooking}
                />
            )}
            {detail && (
                <DetailDrawer
                    booking={detail}
                    onClose={() => setDetail(null)}
                    onChangeStatus={(status) => {
                        ubahBooking(detail.id, { status })
                        setPesan(`Status booking ${detail.id} diperbarui menjadi ${STATUS[status]}`)
                    }}
                    onReschedule={(date, time) => {
                        ubahBooking(detail.id, { date, time })
                        setPesan(`Jadwal booking ${detail.id} berhasil diubah`)
                    }}
                    onRekamMedis={() => navigate('/rekam-medis', {
                        state: { pasienId: detail.patient.id, bookingId: detail.id, bookingDraft: detail },
                    })}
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
            <span className="booking-summary-icon">{icon}</span>
            <span>{label}</span>
            <strong>{value}</strong>
        </article>
    )
}

function StatusBadge({ status }) {
    return <span className={`booking-status ${status}`}>{STATUS[status] || status}</span>
}

function SourceBadge({ source }) {
    const dariWhatsApp = source === 'WhatsApp AI'
    return (
        <span className={`booking-source ${dariWhatsApp ? 'whatsapp' : 'admin'}`}>
            {dariWhatsApp && <FiMessageCircle />}
            {source}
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

function FormDrawer({ patients, initialPatientId, onClose, onSave }) {
    const [modePasien, setModePasien] = useState('terdaftar')
    const [patientId, setPatientId] = useState(initialPatientId)
    const [searchPasien, setSearchPasien] = useState('')
    const [dataBaru, setDataBaru] = useState({ owner_name: '', owner_phone: '', name: '', species: 'Kucing' })
    const [service, setService] = useState('Konsultasi Umum')
    const [assignee, setAssignee] = useState(DOKTER[0].nama)
    const [date, setDate] = useState(tanggalLokal())
    const [time, setTime] = useState('10:00')
    const [notes, setNotes] = useState('')
    const [status, setStatus] = useState('terjadwal')
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)

    const daftarPasien = patients.filter((patient) => {
        const q = searchPasien.trim().toLowerCase()
        return !q || [patient.name, patient.owner_name, patient.owner_phone].some((value) => value?.toLowerCase().includes(q))
    })
    const petugasTersedia = DOKTER.filter((person) => service === 'Grooming' ? person.peran === 'groomer' : person.peran === 'dokter')
    const pasienDipilih = patients.find((patient) => patient.id === patientId)

    function ubahDataBaru(field, value) {
        setDataBaru((sebelumnya) => ({ ...sebelumnya, [field]: value }))
    }

    function ubahLayanan(value) {
        setService(value)
        const daftar = DOKTER.filter((person) => value === 'Grooming' ? person.peran === 'groomer' : person.peran === 'dokter')
        if (!daftar.some((person) => person.nama === assignee)) setAssignee(daftar[0]?.nama || '')
    }

    async function submit(event) {
        event.preventDefault()
        setError('')
        let patient = patients.find((item) => item.id === patientId)
        let quickRegister

        if (modePasien === 'baru') {
            const phone = normalisasiNoHp(dataBaru.owner_phone.trim())
            if (!dataBaru.owner_name.trim() || !dataBaru.name.trim() || !phone) {
                setError('Nama pemilik, nomor WhatsApp, dan nama hewan wajib diisi.')
                return
            }
            if (!noHpValid(phone)) {
                setError('Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx.')
                return
            }
            quickRegister = { ...dataBaru, owner_phone: phone }
        } else if (!patient) {
            setError('Pilih pasien yang terdaftar terlebih dahulu.')
            return
        }

        if (!date || !time || !assignee) {
            setError('Lengkapi tanggal, slot jam, dan dokter / petugas.')
            return
        }

        setSaving(true)
        try {
            await onSave({
                patient,
                quickRegister,
                service,
                assignee,
                date,
                time,
                notes,
                status,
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
                        <div className="booking-section-heading">
                            <span>01</span><div><h3>Pasien & Pemilik</h3><p>Pilih pasien terdaftar atau daftarkan pasien baru</p></div>
                        </div>
                        <div className="booking-mode-toggle" role="group" aria-label="Mode pasien">
                            <button type="button" className={modePasien === 'terdaftar' ? 'aktif' : ''} onClick={() => setModePasien('terdaftar')}>Pasien Terdaftar</button>
                            <button type="button" className={modePasien === 'baru' ? 'aktif' : ''} onClick={() => setModePasien('baru')}>Pasien Baru</button>
                        </div>
                        {modePasien === 'terdaftar' ? (
                            <>
                                <label className="booking-field">
                                    Cari Pasien
                                    <input value={searchPasien} onChange={(event) => setSearchPasien(event.target.value)} placeholder="Cari nama hewan atau pemilik" />
                                </label>
                                <label className="booking-field">
                                    Pilih Pasien *
                                    <select value={patientId} onChange={(event) => setPatientId(event.target.value)} required>
                                        <option value="">Pilih pasien</option>
                                        {daftarPasien.map((patient) => (
                                            <option key={patient.id} value={patient.id}>{patient.name} · {patient.species} · {patient.owner_name}</option>
                                        ))}
                                    </select>
                                    {pasienDipilih && <small>{pasienDipilih.owner_name} · {pasienDipilih.owner_phone}</small>}
                                </label>
                            </>
                        ) : (
                            <>
                                <div className="booking-form-grid">
                                    <label className="booking-field">Nama Pemilik *
                                        <input value={dataBaru.owner_name} onChange={(event) => ubahDataBaru('owner_name', event.target.value)} placeholder="Nama lengkap" required />
                                    </label>
                                    <label className="booking-field">Nomor WhatsApp *
                                        <input type="tel" value={dataBaru.owner_phone} onChange={(event) => ubahDataBaru('owner_phone', event.target.value)} placeholder="08xxxxxxxxxx" required />
                                    </label>
                                </div>
                                <div className="booking-form-grid">
                                    <label className="booking-field">Nama Hewan *
                                        <input value={dataBaru.name} onChange={(event) => ubahDataBaru('name', event.target.value)} placeholder="Nama hewan" required />
                                    </label>
                                    <label className="booking-field">Spesies
                                        <select value={dataBaru.species} onChange={(event) => ubahDataBaru('species', event.target.value)}>
                                            <option>Kucing</option><option>Anjing</option><option>Kelinci</option><option>Hamster</option><option>Burung</option><option>Lainnya</option>
                                        </select>
                                    </label>
                                </div>
                            </>
                        )}
                    </section>

                    <section className="booking-form-section">
                        <div className="booking-section-heading">
                            <span>02</span><div><h3>Layanan & Jadwal</h3><p>Pilih layanan dan waktu yang tersedia</p></div>
                        </div>
                        <label className="booking-field">Jenis Layanan *
                            <select value={service} onChange={(event) => ubahLayanan(event.target.value)}>
                                {LAYANAN.map((item) => <option key={item}>{item}</option>)}
                            </select>
                        </label>
                        <label className="booking-field">Dokter / Petugas *
                            <select value={assignee} onChange={(event) => setAssignee(event.target.value)} required>
                                {petugasTersedia.map((person) => <option key={person.nama}>{person.nama}</option>)}
                            </select>
                        </label>
                        <div className="booking-form-grid">
                            <label className="booking-field">Tanggal Kunjungan *
                                <input type="date" min={tanggalLokal()} value={date} onChange={(event) => setDate(event.target.value)} required />
                            </label>
                            <label className="booking-field">Slot Jam *
                                <select value={time} onChange={(event) => setTime(event.target.value)}>
                                    {SLOT_JAM.map((slot) => <option key={slot}>{slot}</option>)}
                                </select>
                            </label>
                        </div>
                        <label className="booking-field">Keluhan / Catatan Reservasi
                            <textarea rows="2" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Catatan singkat dari pemilik atau chatbot" />
                        </label>
                        <label className="booking-field">Status Awal
                            <select value={status} onChange={(event) => setStatus(event.target.value)}>
                                <option value="terjadwal">Terjadwal</option>
                                <option value="menunggu_konfirmasi">Menunggu Konfirmasi</option>
                            </select>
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

function DetailDrawer({ booking, onClose, onChangeStatus, onReschedule, onRekamMedis, onTagihan }) {
    const [date, setDate] = useState(booking.date)
    const [time, setTime] = useState(booking.time)
    const [error, setError] = useState('')
    const isGrooming = booking.service === 'Grooming'
    const nextStatus = {
        menunggu_konfirmasi: { status: 'terjadwal', label: 'Konfirmasi Jadwal' },
        terjadwal: { status: 'sedang_diperiksa', label: 'Mulai Pemeriksaan' },
        sedang_diperiksa: { status: 'selesai', label: 'Tandai Selesai' },
    }[booking.status]

    function reschedule() {
        if (!date || !time) {
            setError('Pilih tanggal dan jam untuk menjadwalkan ulang.')
            return
        }
        setError('')
        onReschedule(date, time)
    }

    return (
        <Drawer title={booking.id} subtitle={`Dibuat ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(booking.createdAt))}`} onClose={onClose} className="booking-detail-drawer">
            <div className="booking-detail-content">
                <div className="booking-detail-tags">
                    <StatusBadge status={booking.status} />
                    <SourceBadge source={booking.source} />
                </div>

                <section className="booking-detail-card">
                    <div className="booking-detail-pet">
                        <span className="booking-pet-avatar">{booking.patient.species === 'Kucing' ? '🐈' : booking.patient.species === 'Anjing' ? '🐕' : '🐾'}</span>
                        <div><strong>{booking.patient.name}</strong><span>{booking.patient.species} · Pemilik {booking.patient.owner_name}</span></div>
                    </div>
                    <a className="booking-whatsapp" href={`https://wa.me/${(booking.patient.owner_phone || '').replace(/\D/g, '').replace(/^0/, '62')}`} target="_blank" rel="noreferrer">
                        <FiMessageCircle /> Chat pemilik · {booking.patient.owner_phone}
                    </a>
                    <div className="booking-detail-grid">
                        <div><span>Layanan</span><strong>{booking.service}</strong></div>
                        <div><span>Dokter / Petugas</span><strong>{booking.assignee}</strong></div>
                        <div><span>Tanggal</span><strong>{tanggalPanjang(booking.date)}</strong></div>
                        <div><span>Jam</span><strong>{booking.time}</strong></div>
                    </div>
                </section>

                <section className="booking-complaint">
                    <h3>Keluhan / Catatan Reservasi</h3>
                    <p>{booking.notes || 'Tidak ada catatan dari pemilik.'}</p>
                </section>

                <section className="booking-reschedule">
                    <h3>Reschedule</h3>
                    <div className="booking-form-grid">
                        <label className="booking-field">Tanggal
                            <input type="date" min={tanggalLokal()} value={date} onChange={(event) => setDate(event.target.value)} />
                        </label>
                        <label className="booking-field">Slot Jam
                            <select value={time} onChange={(event) => setTime(event.target.value)}>
                                {SLOT_JAM.map((slot) => <option key={slot}>{slot}</option>)}
                            </select>
                        </label>
                    </div>
                    <button className="booking-outline" onClick={reschedule}>Simpan Jadwal Baru</button>
                    {error && <p className="booking-form-error" role="alert">{error}</p>}
                </section>

                <footer className="booking-workflow">
                    {nextStatus && <button className="booking-primary" onClick={() => onChangeStatus(nextStatus.status)}>{nextStatus.label}</button>}
                    {booking.status !== 'selesai' && booking.status !== 'dibatalkan' && (
                        <button className="booking-cancelled-action" onClick={() => onChangeStatus('dibatalkan')}>Batalkan Booking</button>
                    )}
                    {isGrooming
                        ? <button className="booking-outline" onClick={onTagihan}>Buat Tagihan</button>
                        : <button className="booking-outline" onClick={onRekamMedis}>Buat Rekam Medis</button>}
                </footer>
            </div>
        </Drawer>
    )
}

export default Booking
