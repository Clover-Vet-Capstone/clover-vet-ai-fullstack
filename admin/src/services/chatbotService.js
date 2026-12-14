import { apiFetch } from './apiClient'

function ambilData(response) {
    if (response?.data !== undefined) {
        return response.data
    }

    return response
}

function petaPengirim(pengirim, peran) {
    const nilai = String(pengirim || '').toLowerCase()
    const role = String(peran || '').toLowerCase()

    if (nilai === 'pelanggan' || nilai === 'customer') {
        return 'pelanggan'
    }

    if (nilai === 'chatbot' || nilai === 'ai' || nilai === 'bot') {
        return 'ai'
    }

    if (nilai === 'sistem' || nilai === 'system') {
        return 'sistem'
    }

    if (
        nilai === 'admin' ||
        nilai === 'dokter' ||
        nilai === 'staff' ||
        nilai === 'staf'
    ) {
        return 'admin'
    }

    if (role === 'dokter') return 'admin'
    if (role === 'admin' || role === 'staff' || role === 'staf') return 'admin'

    return 'admin'
}

function bentukPesan(m) {
    const pengirim = petaPengirim(
        m.pengirim,
        m.dikirim_oleh?.peran
    )

    return {
        id: m.id,
        pengirim,
        jenis: m.jenis || 'teks',
        teks: m.isi || m.teks || '',
        waktu: m.dibuat_pada || m.waktu || null,
        url_gambar: m.url_media || m.path_media || m.url_gambar || null,
        booking_code: m.booking_code || null,
        nama_pengirim: m.dikirim_oleh?.nama || null,
        analisis_gambar: m.analisis_gambar || null,
        intent: m.intent || null,
        intent_skor: m.intent_skor ?? null,
        intent_diterima: m.intent_diterima ?? null,
    }
}

function bentukPesanTerakhir(pesan) {
    if (!pesan) return null

    return {
        pengirim: petaPengirim(
            pesan.pengirim,
            pesan.dikirim_oleh?.peran
        ),
        jenis: pesan.jenis || 'teks',
        teks: pesan.isi || pesan.teks || '',
        waktu: pesan.dibuat_pada || pesan.waktu || null,
    }
}

// room_id WhatsApp berbentuk 62812xxx@s.whatsapp.net (yang @lid bukan nomor HP)
function noHpDariRoom(roomId = '') {
    return /^\d+(@s\.whatsapp\.net)?$/.test(roomId) ? roomId.split('@')[0] : ''
}

function bentukPercakapanList(item) {
    const pesanTerakhir = bentukPesanTerakhir(item.pesan_terakhir)

    const chatbotAktif = item.chatbot_aktif ?? true
    const handover = !chatbotAktif

    return {
        id: item.room_id || item.id,
        nama: item.nama_kontak || item.nama || '',
        no_hp: item.no_hp || noHpDariRoom(item.room_id),
        saluran: item.saluran || 'WhatsApp',
        handover,
        reason: item.alasan_handover || null,
        ditangani_oleh: item.ditangani_oleh || null,
        pesan_terakhir: pesanTerakhir && {
            ...pesanTerakhir,
            waktu: item.pesan_terakhir_pada,
        },
        belum_dibaca: item.belum_dibaca || 0,
        darurat: Boolean(item.darurat),
    }
}

function bentukPercakapanDetail(data) {
    const chatbotAktif = data.chatbot_aktif ?? true

    return {
        id: data.room_id || data.id,
        nama: data.nama_kontak || data.nama || '',
        no_hp: data.no_hp || noHpDariRoom(data.room_id),
        saluran: data.saluran || 'WhatsApp',
        handover: !chatbotAktif,
        reason: data.alasan_handover || null,
        ditangani_oleh: data.ditangani_oleh || null,
        darurat: Boolean(data.darurat),
        draft_booking: data.draft_booking || null,
        pesan: Array.isArray(data.pesan)
            ? data.pesan.map(bentukPesan)
            : [],
        ada_lagi: Boolean(data.ada_lagi),
        sebelum_berikutnya: data.sebelum_berikutnya || null,
    }
}

export function labelPengirim(pesan) {
    if (pesan.pengirim === 'ai') return 'AI'
    if (pesan.pengirim === 'admin') return pesan.nama_pengirim || 'Admin'
    if (pesan.pengirim === 'sistem') return 'Sistem'
    return 'Pelanggan'
}

export function labelPengirimSingkat(pesan) {
    if (pesan.pengirim === 'ai') return 'AI'
    if (pesan.pengirim === 'admin') return 'Admin'
    if (pesan.pengirim === 'sistem') return 'Sistem'
    return 'Pelanggan'
}

export function labelAlasan(alasan) {
    const labels = {
        darurat: 'Darurat',
        minta_admin: 'Meminta admin',
        perlu_admin: 'Perlu bantuan admin',
        intent_tidak_dikenali: 'Pertanyaan tidak dikenali',
        gagal_diproses: 'Gagal diproses',
        tidak_dipahami: 'Pesan tidak dipahami',
        foto_diterima: 'Pelanggan kirim foto',
        foto_gagal_disimpan: 'Foto gagal disimpan',
        chatbot_tidak_tersedia: 'Chatbot tidak tersedia',
        gagal_kirim_whatsapp: 'Gagal kirim WhatsApp',
        server_restart: 'Belum dibalas (server restart)',
    }

    return labels[alasan] || alasan || 'Ditangani admin'
}

export function tampilNoHp(noHp) {
    if (!noHp) return 'Nomor tidak tersedia'

    return String(noHp)
}

export async function getPercakapanList() {
    const response = await apiFetch('/api/chat?per_halaman=100')
    const data = ambilData(response)

    const daftar = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
            ? data.data
            : []

    return daftar.map(bentukPercakapanList)
}

export async function getPercakapan(id) {
    const response = await apiFetch(
        `/api/chat/${encodeURIComponent(id)}/pesan?batas=100`
    )

    const data = ambilData(response)

    return bentukPercakapanDetail(data || {})
}

export async function kirimBalasanAdmin(id, teks) {
    const response = await apiFetch(
        `/api/chat/${encodeURIComponent(id)}/pesan`,
        {
            method: 'POST',
            body: { isi: teks },
        }
    )

    const data = ambilData(response)

    return getPercakapan(data?.room_id || id)
}

export async function ubahPenanganan(id, handover) {
    const response = await apiFetch(
        `/api/chat/${encodeURIComponent(id)}/chatbot`,
        {
            method: 'PATCH',
            body: { aktif: !handover },
        }
    )

    const data = ambilData(response)

    return getPercakapan(data?.room_id || id)
}