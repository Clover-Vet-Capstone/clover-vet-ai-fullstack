import { getAdminSession } from './mockAuth'

export function getPenggunaAktif() {
    const session = getAdminSession()
    if (!session) throw new Error('Tidak ada sesi staf yang aktif.')
    return {
        id: session.id,
        nama: session.nama,
        peran: session.peran,
        hak_akses: session.role,
    }
}