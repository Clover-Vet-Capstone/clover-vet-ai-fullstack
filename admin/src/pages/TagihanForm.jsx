import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiArrowLeft, FiPlus, FiTrash2 } from 'react-icons/fi'
import {
    getPasienList, getLayananList, getDokterList, tambahPasien, createTagihan,
    hitungSubtotal, hitungTotal, STATUS, JENIS_HEWAN,
} from '../services/tagihanService'
import { formatRupiah, normalisasiNoHp, noHpValid } from '../utils/format'
import './Tagihan.css'

const PASIEN_KOSONG = { name: '', species: 'Kucing', owner_name: '', owner_phone: '' }

function TagihanForm() {
    const navigate = useNavigate()

    const [pasienList, setPasienList] = useState([])
    const [layananList, setLayananList] = useState([])
    const [dokterList, setDokterList] = useState([])

    const [pasienId, setPasienId] = useState('')
    const [dokterId, setDokterId] = useState('')
    const [modePasienBaru, setModePasienBaru] = useState(false)
    const [pasienBaru, setPasienBaru] = useState(PASIEN_KOSONG)
    const [errorPasien, setErrorPasien] = useState('')

    const [items, setItems] = useState([])
    const [status, setStatus] = useState('menunggu_pembayaran')

    const [error, setError] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)

    useEffect(() => {
        Promise.all([getPasienList(), getLayananList(), getDokterList()]).then(([pasien, layanan, dokter]) => {
            setPasienList(pasien)
            setLayananList(layanan)
            setDokterList(dokter)
        })
    }, [])

    const total = hitungTotal(items)

    function tambahItem(layananId) {
        const layanan = layananList.find((l) => l.id === layananId)
        if (!layanan) return

        const sudahAda = items.find((i) => i.layananId === layananId)
        if (sudahAda) {
            setItems(items.map((i) => (i.layananId === layananId ? { ...i, qty: Number(i.qty) + 1 } : i)))
            return
        }
        setItems([...items, {
            layananId: layanan.id,
            nama: layanan.nama,
            kategori: layanan.kategori,
            harga: layanan.harga,
            qty: 1,
            diskon: 0,
            diskonTipe: 'Rp',
        }])
    }

    function ubahItem(index, field, value) {
        setItems(items.map((item, i) => (i === index ? { ...item, [field]: value } : item)))
    }

    function hapusItem(index) {
        setItems(items.filter((_, i) => i !== index))
    }

    function ubahPasienBaru(field, value) {
        setPasienBaru({ ...pasienBaru, [field]: value })
    }

    async function simpanPasienBaru() {
        const { name, owner_name, owner_phone } = pasienBaru
        if (!name.trim() || !owner_name.trim() || !owner_phone.trim()) {
            setErrorPasien('Lengkapi nama hewan, nama pemilik, dan no. HP')
            return
        }
        const hp = normalisasiNoHp(owner_phone)
        if (!noHpValid(hp)) {
            setErrorPasien('No. HP tidak valid. Harus diawali 08 (atau +62) dan berisi 11-13 digit')
            return
        }
        const baru = await tambahPasien({
            ...pasienBaru,
            name: name.trim(),
            owner_name: owner_name.trim(),
            owner_phone: hp,
        })
        setPasienList([...pasienList, baru])
        setPasienId(baru.id)
        setPasienBaru(PASIEN_KOSONG)
        setModePasienBaru(false)
        setErrorPasien('')
    }

    function batalPasienBaru() {
        setPasienBaru(PASIEN_KOSONG)
        setErrorPasien('')
        setModePasienBaru(false)
    }

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')

        if (!pasienId) return setError('Pilih pasien terlebih dahulu')
        if (!dokterId) return setError('Pilih dokter yang menangani')
        if (items.length === 0) return setError('Tambahkan minimal 1 item tagihan')
        if (items.some((i) => Number(i.qty) < 1)) return setError('Qty setiap item minimal 1')

        setMenyimpan(true)
        const hasil = await createTagihan({
            patient_id: pasienId,
            dokter_id: Number(dokterId),
            items: items.map((i) => ({
                nama: i.nama,
                kategori: i.kategori,
                harga: Number(i.harga),
                qty: Number(i.qty),
                diskon: Number(i.diskon || 0),
                diskonTipe: i.diskonTipe,
            })),
            status,
        })
        navigate('/tagihan', {
            state: { pesan: `Tagihan ${hasil.invoice_no} berhasil disimpan (${STATUS[hasil.status]})` },
        })
    }

    const kategoriList = [...new Set(layananList.map((l) => l.kategori))]

    return (
        <div className="tagihan-page">
            <Link to="/tagihan" className="link-kembali"><FiArrowLeft /> Kembali ke daftar tagihan</Link>
            <div className="page-header">
                <div>
                    <h1>Buat Tagihan Baru</h1>
                    <p>Pilih pasien dan dokter, tambahkan item layanan, lalu simpan</p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="form-grid">
                    {/* ===== Informasi Pasien ===== */}
                    <div className="card">
                        <h2 className="card-title">Informasi Pasien</h2>

                        <label className="field">
                            Pilih Pasien *
                            <select value={pasienId} onChange={(e) => setPasienId(e.target.value)}>
                                <option value="">
                                    {pasienList.length === 0 ? '-- Belum ada pasien, tambah dulu --' : '-- Pilih pasien --'}
                                </option>
                                {pasienList.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} ({p.species}) · {p.owner_name}, {p.owner_phone}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {!modePasienBaru ? (
                            <button type="button" className="btn-outline btn-icon" onClick={() => setModePasienBaru(true)}>
                                <FiPlus /> Tambah Pasien Baru
                            </button>
                        ) : (
                            <div className="pasien-baru">
                                <div className="form-row">
                                    <label>
                                        Nama Hewan
                                        <input
                                            maxLength={50}
                                            value={pasienBaru.name}
                                            onChange={(e) => ubahPasienBaru('name', e.target.value)}
                                        />
                                    </label>
                                    <label>
                                        Jenis
                                        <select
                                            value={pasienBaru.species}
                                            onChange={(e) => ubahPasienBaru('species', e.target.value)}
                                        >
                                            {JENIS_HEWAN.map((j) => <option key={j}>{j}</option>)}
                                        </select>
                                    </label>
                                </div>
                                <div className="form-row">
                                    <label>
                                        Nama Pemilik
                                        <input
                                            maxLength={100}
                                            value={pasienBaru.owner_name}
                                            onChange={(e) => ubahPasienBaru('owner_name', e.target.value)}
                                        />
                                    </label>
                                    <label>
                                        No. HP Pemilik
                                        <input
                                            placeholder="08xxxxxxxxxx"
                                            value={pasienBaru.owner_phone}
                                            onChange={(e) => ubahPasienBaru('owner_phone', e.target.value)}
                                        />
                                    </label>
                                </div>
                                {errorPasien && <p className="teks-error">{errorPasien}</p>}
                                <div className="aksi-kanan">
                                    <button type="button" className="btn-outline" onClick={batalPasienBaru}>Batal</button>
                                    <button type="button" className="btn-primary btn-kecil" onClick={simpanPasienBaru}>Simpan Pasien</button>
                                </div>
                            </div>
                        )}

                        <label className="field field-dokter">
                            Dokter yang Menangani *
                            <select value={dokterId} onChange={(e) => setDokterId(e.target.value)}>
                                <option value="">-- Pilih dokter --</option>
                                {dokterList.map((d) => (
                                    <option key={d.id} value={d.id}>{d.nama}</option>
                                ))}
                            </select>
                            <small>Dipakai untuk rekap omzet per dokter di Laporan Gaji</small>
                        </label>
                    </div>

                    {/* ===== Status Pembayaran ===== */}
                    <div className="card">
                        <h2 className="card-title">Status Pembayaran</h2>
                        <label className="field">
                            Status
                            <select value={status} onChange={(e) => setStatus(e.target.value)}>
                                <option value="menunggu_pembayaran">{STATUS.menunggu_pembayaran}</option>
                                <option value="dibayar">{STATUS.dibayar}</option>
                            </select>
                            <small>
                                Pilih "Sudah Dibayar" kalau pasien langsung bayar.
                                Status bisa diubah nanti dari halaman detail tagihan.
                            </small>
                        </label>
                    </div>
                </div>

                {/* ===== Item Tagihan ===== */}
                <div className="card">
                    <div className="card-title-row">
                        <h2 className="card-title">Item Tagihan</h2>
                        <select
                            className="select-tambah"
                            value=""
                            onChange={(e) => tambahItem(e.target.value)}
                        >
                            <option value="">+ Tambah layanan / obat</option>
                            {kategoriList.map((kat) => (
                                <optgroup key={kat} label={kat}>
                                    {layananList.filter((l) => l.kategori === kat).map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.nama} ({formatRupiah(l.harga)})
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                    </div>

                    <div className="table-wrap">
                        <table className="tabel tabel-item">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Harga (Rp)</th>
                                    <th>Qty</th>
                                    <th>Diskon</th>
                                    <th className="kanan">Subtotal</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 && (
                                    <tr><td colSpan="6" className="kosong">Belum ada item. Pilih dari menu "Tambah layanan / obat".</td></tr>
                                )}
                                {items.map((item, i) => (
                                    <tr key={item.layananId}>
                                        <td>
                                            <div className="tebal">{item.nama}</div>
                                            <small>{item.kategori}</small>
                                        </td>
                                        <td>
                                            <input
                                                type="number" min="0" className="input-angka"
                                                value={item.harga}
                                                onChange={(e) => ubahItem(i, 'harga', e.target.value)}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number" min="1" className="input-qty"
                                                value={item.qty}
                                                onChange={(e) => ubahItem(i, 'qty', e.target.value)}
                                            />
                                        </td>
                                        <td>
                                            <div className="diskon-group">
                                                <input
                                                    type="number" min="0" className="input-angka"
                                                    value={item.diskon}
                                                    onChange={(e) => ubahItem(i, 'diskon', e.target.value)}
                                                />
                                                <select
                                                    value={item.diskonTipe}
                                                    onChange={(e) => ubahItem(i, 'diskonTipe', e.target.value)}
                                                >
                                                    <option>Rp</option>
                                                    <option>%</option>
                                                </select>
                                            </div>
                                        </td>
                                        <td className="kanan tebal">{formatRupiah(hitungSubtotal(item))}</td>
                                        <td className="kanan">
                                            <button type="button" className="btn-hapus" onClick={() => hapusItem(i)} aria-label="Hapus item">
                                                <FiTrash2 />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="total-akhir">
                        <span>Total</span>
                        <strong>{formatRupiah(total)}</strong>
                    </div>
                </div>

                {error && <p className="teks-error">{error}</p>}

                <div className="aksi-form">
                    <button type="submit" className="btn-primary" disabled={menyimpan}>
                        {menyimpan ? 'Menyimpan...' : 'Simpan Tagihan'}
                    </button>
                    <Link to="/tagihan" className="btn-outline">Batal</Link>
                </div>
            </form>
        </div>
    )
}

export default TagihanForm