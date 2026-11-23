import { PERAN, KOMISI_DOKTER_PERSEN } from '../services/gajiService'
import { formatRupiah, formatTanggal } from './format'

const KLINIK = {
    nama: 'Clover Vet',
    sub: 'Klinik Hewan',
    alamat: 'Alamat klinik (placeholder)',
}

const HIJAU = [56, 92, 73]
const ABU = [107, 107, 107]

export function nomorSlip(slip, bulan, tahun) {
    return `SG-${tahun}${String(bulan).padStart(2, '0')}-${slip.id}`
}

export async function downloadSlipGajiPdf(slip, bulan, tahun, periode) {
    const { jsPDF } = await import('jspdf')
    const { autoTable } = await import('jspdf-autotable')

    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    const kiri = 15
    const kanan = 195
    let y = 18

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.setTextColor(...HIJAU)
    doc.text(KLINIK.nama, kiri, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...ABU)
    doc.text([KLINIK.sub, KLINIK.alamat], kiri, y + 6)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    doc.setTextColor(...HIJAU)
    doc.text('SLIP GAJI', kanan, y, { align: 'right' })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(60, 60, 60)
    doc.text(nomorSlip(slip, bulan, tahun), kanan, y + 6, { align: 'right' })
    doc.text(`Periode: ${periode}`, kanan, y + 11, { align: 'right' })

    y += 20
    doc.setDrawColor(220, 220, 220)
    doc.line(kiri, y, kanan, y)
    y += 7

    const info = [
        ['Nama', slip.nama],
        ['Jabatan', PERAN[slip.peran] || slip.peran],
        ['Email', slip.email || '-'],
        ['Tgl. Masuk', slip.tanggal_masuk ? formatTanggal(slip.tanggal_masuk) : '-'],
    ]
    doc.setFontSize(10)
    info.forEach(([label, nilai], i) => {
        const x = i % 2 === 0 ? kiri : 110
        const baris = y + Math.floor(i / 2) * 6
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(...ABU)
        doc.text(label, x, baris)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(40, 40, 40)
        doc.text(String(nilai), x + 24, baris)
    })
    y += 16

    const isDokter = slip.peran === 'dokter'
    const pendapatan = [['Gaji Pokok', formatRupiah(slip.gaji_pokok)]]
    if (isDokter) {
        pendapatan.push([
            `Komisi ${KOMISI_DOKTER_PERSEN}% (${slip.kasus || 0} kasus, omzet ${formatRupiah(slip.omzet || 0)})`,
            formatRupiah(slip.komisi),
        ])
    }
    pendapatan.push(['Bonus', formatRupiah(slip.bonus)])
    const totalPendapatan = slip.gaji_pokok + slip.komisi + slip.bonus

    autoTable(doc, {
        startY: y,
        margin: { left: kiri, right: 210 - kanan },
        head: [['Pendapatan', { content: 'Jumlah', styles: { halign: 'right' } }]],
        body: [
            ...pendapatan,
            [
                { content: 'Total Pendapatan', styles: { fontStyle: 'bold' } },
                { content: formatRupiah(totalPendapatan), styles: { fontStyle: 'bold' } },
            ],
        ],
        styles: { fontSize: 10, cellPadding: 2.5, textColor: [50, 50, 50] },
        headStyles: { fillColor: HIJAU, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 1: { halign: 'right', cellWidth: 50 } },
    })

    y = doc.lastAutoTable.finalY + 6

    autoTable(doc, {
        startY: y,
        margin: { left: kiri, right: 210 - kanan },
        head: [['Potongan', { content: 'Jumlah', styles: { halign: 'right' } }]],
        body: [
            ['Potongan', formatRupiah(slip.potongan)],
            [
                { content: 'Total Potongan', styles: { fontStyle: 'bold' } },
                { content: formatRupiah(slip.potongan), styles: { fontStyle: 'bold' } },
            ],
        ],
        styles: { fontSize: 10, cellPadding: 2.5, textColor: [50, 50, 50] },
        headStyles: { fillColor: [192, 57, 43], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 1: { halign: 'right', cellWidth: 50 } },
    })

    y = doc.lastAutoTable.finalY + 10

    doc.setFillColor(233, 241, 231)
    doc.roundedRect(kiri, y - 6, kanan - kiri, 12, 2, 2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(...HIJAU)
    doc.text('GAJI BERSIH DITERIMA', kiri + 4, y + 1.5)
    doc.text(formatRupiah(slip.total), kanan - 4, y + 1.5, { align: 'right' })
    y += 14

    if (slip.catatan) {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9)
        doc.setTextColor(...ABU)
        doc.text(doc.splitTextToSize(`Catatan: ${slip.catatan}`, kanan - kiri), kiri, y)
        y += 8
    }

    doc.setFont('helvetica', 'italic')
    doc.setFontSize(8)
    doc.setTextColor(...ABU)
    doc.text('Status: belum difinalisasi Super Admin (angka bisa berubah).', kiri, y)

    doc.setFont('helvetica', 'normal')
    doc.text(`Dicetak ${formatTanggal(new Date())}`, 105, 285, { align: 'center' })

    doc.save(`${nomorSlip(slip, bulan, tahun)}.pdf`)
}