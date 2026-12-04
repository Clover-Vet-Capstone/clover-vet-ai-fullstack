import { useEffect, useRef, useState } from 'react'
import { FiSend, FiX, FiRefreshCw } from 'react-icons/fi'
import { getPercakapan, kirimPesanSimulasi, labelAlasan } from '../services/chatbotService'
import './SimulasiWA.css'

const JEDA_MUAT_MS = 1500

function nomorBaru() {
    return `62899${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`
}

function jam(waktu) {
    return new Date(waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

// Berpura-pura jadi pelanggan WhatsApp. Pesan masuk lewat jalur yang sama dengan webhook Evolution,
// jadi percakapannya juga muncul di daftar Chatbot dan bisa dibalas admin.
function SimulasiWA({ onTutup }) {
    const [nomor, setNomor] = useState(nomorBaru)
    const [room, setRoom] = useState(null)
    const [percakapan, setPercakapan] = useState(null)
    const [teks, setTeks] = useState('')
    const [mengirim, setMengirim] = useState(false)
    const [galat, setGalat] = useState('')
    const bawahRef = useRef(null)

    useEffect(() => {
        if (!room) return undefined
        let aktif = true
        let sedangMuat = false

        async function muat() {
            if (sedangMuat) return
            sedangMuat = true
            try {
                const data = await getPercakapan(room, { tandaiBaca: false })
                if (aktif) setPercakapan(data)
            } catch {
                // dicoba lagi pada putaran berikutnya
            } finally {
                sedangMuat = false
            }
        }

        muat()
        const timer = setInterval(muat, JEDA_MUAT_MS)
        return () => {
            aktif = false
            clearInterval(timer)
        }
    }, [room])

    const jumlahPesan = percakapan?.pesan.length ?? 0
    useEffect(() => {
        bawahRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [jumlahPesan])

    async function kirim(e) {
        e.preventDefault()
        const isi = teks.trim()
        if (!isi || mengirim) return
        setMengirim(true)
        setGalat('')
        try {
            const hasil = await kirimPesanSimulasi({ isi, nomor })
            setTeks('')
            if (hasil.room_id !== room) setRoom(hasil.room_id)
            else setPercakapan(await getPercakapan(hasil.room_id, { tandaiBaca: false }))
        } catch (error) {
            setGalat(error.message)
        } finally {
            setMengirim(false)
        }
    }

    function handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) kirim(e)
    }

    function mulaiBaru() {
        setNomor(nomorBaru())
        setRoom(null)
        setPercakapan(null)
        setTeks('')
        setGalat('')
    }

    const pesan = percakapan?.pesan ?? []
    const terakhir = pesan[pesan.length - 1]
    const menungguBalasan = Boolean(terakhir) && terakhir.pengirim === 'pelanggan' && !percakapan.handover

    return (
        <div className="sim-wa" role="dialog" aria-label="Simulasi WhatsApp">
            <div className="sim-wa-header">
                <div className="sim-wa-info">
                    <strong>Simulasi pelanggan</strong>
                    <small>+{nomor}</small>
                </div>
                <button type="button" onClick={mulaiBaru} title="Mulai percakapan baru (nomor baru)" aria-label="Percakapan baru">
                    <FiRefreshCw />
                </button>
                <button type="button" onClick={onTutup} aria-label="Tutup">
                    <FiX />
                </button>
            </div>

            {percakapan && (
                <div className={`sim-wa-status ${percakapan.handover ? 'handover' : ''}`}>
                    {percakapan.handover
                        ? `AI mati · ${labelAlasan(percakapan.reason)}`
                        : 'AI aktif · pesan beruntun digabung dulu sebelum dibalas'}
                </div>
            )}

            <div className="sim-wa-pesan">
                {pesan.length === 0 && (
                    <p className="sim-wa-kosong">
                        Ketik pesan seperti pelanggan, misalnya &ldquo;halo, mau booking grooming kucing&rdquo;.
                        Balasan chatbot muncul di sini dan di menu Chatbot.
                    </p>
                )}
                {pesan.map((m) => (
                    <div key={m.id} className={`sim-baris ${m.pengirim === 'pelanggan' ? 'keluar' : 'masuk'}`}>
                        <div className="sim-bubble">
                            {m.pengirim !== 'pelanggan' && (
                                <span className="sim-pengirim">
                                    {m.pengirim === 'ai' ? 'Clovie (AI)' : m.pengirim_nama || 'Admin'}
                                </span>
                            )}
                            {m.url_gambar && <img className="sim-gambar" src={m.url_gambar} alt="Foto" />}
                            {m.teks && <p>{m.teks}</p>}
                            <span className="sim-jam">{jam(m.waktu)}</span>
                        </div>
                    </div>
                ))}
                {menungguBalasan && (
                    <div className="sim-baris masuk">
                        <div className="sim-bubble sim-mengetik">sedang membalas...</div>
                    </div>
                )}
                <div ref={bawahRef} />
            </div>

            {galat && <p className="sim-wa-galat">{galat}</p>}

            <form className="sim-wa-input" onSubmit={kirim}>
                <textarea
                    rows={1}
                    placeholder="Ketik pesan sebagai pelanggan..."
                    value={teks}
                    onChange={(e) => setTeks(e.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={1000}
                />
                <button type="submit" disabled={!teks.trim() || mengirim} aria-label="Kirim">
                    <FiSend />
                </button>
            </form>
        </div>
    )
}

export default SimulasiWA
