import { cariKaryawan } from "./karyawanService"; 

const ID_PENGGUNA_SEMENTARA = 'K5'

export function getPenggunaAktif() {
    const k = cariKaryawan(ID_PENGGUNA_SEMENTARA)
    return {
        id: k.id,
        nama: k.nama,
        peran: k.peran,
        hak_akses: k.hak_akses,
    }
}