export function formatRupiah(angka) {
    return 'Rp ' + Number(angka || 0).toLocaleString('id-ID')
}

export function formatTanggal(tanggal) {
    return new Date(tanggal).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

export function formatTanggalJam(waktu) {
    return new Date(waktu).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })
}

export function normalisasiNoHp(noHp) {
    let hp = noHp.replace(/[\s-]/g, '')
    if (hp.startsWith('+62')) hp = '0' + hp.slice(3)
    else if (hp.startsWith('62')) hp = '0' + hp.slice(2)
    return hp
}

export function noHpValid(noHp) {
    return /^08[0-9]{9,11}$/.test(noHp)
}
