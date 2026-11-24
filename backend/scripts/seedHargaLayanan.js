import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { pool } from '../src/db/pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE_JSON = path.join(__dirname, '..', 'data', 'layanan_harga.json');

function gabung(...teks) {
  const hasil = teks.filter(Boolean).join(' ');
  return hasil || null;
}

function ratakan(json) {
  const baris = [];

  for (const s of json.services) {
    const catatanKategori = gabung(s.benefit, s.notes);

    if (Array.isArray(s.items)) {
      for (const it of s.items) {
        const adaPromo = it.promo_price != null;
        const harga = it.price ?? it.promo_price ?? it.price_per_km ?? null;

        let nama = it.name || s.name;
        if (it.distance) nama = `${s.name} (${it.distance})`;

        baris.push({
          kategori: s.category,
          nama,
          spesies: s.species,
          harga,
          harga_normal: adaPromo ? it.regular_price ?? null : null,
          satuan: it.price_per_km != null ? 'per km' : s.price_unit || null,
          keterangan_promo: adaPromo ? s.promotion_condition || null : null,
          catatan: gabung(
            it.price_label,
            it.price_as_printed ? `Tertulis di katalog: ${it.price_as_printed}.` : null,
            it.notes,
            catatanKategori
          ),
          status: harga == null ? 'perlu_konfirmasi' : 'aktif',
        });
      }
    } else {
      // layanan tanpa items (harga langsung di level layanan)
      baris.push({
        kategori: s.category,
        nama: s.name,
        spesies: s.species,
        harga: s.price ?? null,
        harga_normal: s.website_regular_price ?? null,
        satuan: s.price_unit || null,
        keterangan_promo: s.promotion?.condition || null,
        catatan: gabung(s.description, catatanKategori),
        status: s.price == null ? 'perlu_konfirmasi' : 'aktif',
      });
    }
  }

  // Layanan tanpa harga publik: hanya "Operasi umum"
  // ("Dokter ke rumah" sudah tercakup di kategori home_visit).
  for (const s of json.services_without_public_price || []) {
    if (s.name !== 'Operasi umum') continue;
    baris.push({
      kategori: 'operasi_umum',
      nama: s.name,
      spesies: s.species,
      harga: null,
      harga_normal: null,
      satuan: null,
      keterangan_promo: null,
      catatan: s.response_guidance || null,
      status: 'perlu_konfirmasi',
    });
  }

  // Buang duplikat: harga steril "katalog normal" sudah ada sebagai harga_normal
  // pada kategori sterilisasi, dan kateter kucing (barang) sudah ada di kategori sendiri.
  return baris.filter(
    (b) =>
      !b.nama.includes('(harga katalog normal)') &&
      !(b.kategori === 'tindakan_bedah' && b.nama === 'Kateter urin kucing')
  );
}

async function jalankan() {
  const teks = fs.readFileSync(FILE_JSON, 'utf8').replace(/^\uFEFF/, '').trim();
  if (!teks) {
    console.error('data/layanan_harga.json masih kosong. Isi dengan JSON dari DS, lalu jalankan lagi.');
    process.exitCode = 1;
    await pool.end();
    return;
  }
  const json = JSON.parse(teks);
  const baris = ratakan(json);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE harga_layanan RESTART IDENTITY');
    for (const b of baris) {
      await client.query(
        `INSERT INTO harga_layanan
           (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [b.kategori, b.nama, b.spesies, b.harga, b.harga_normal, b.satuan, b.keterangan_promo, b.catatan, b.status]
      );
    }
    await client.query('COMMIT');
    const perluKonfirmasi = baris.filter((b) => b.status === 'perlu_konfirmasi').length;
    console.log(`Selesai: ${baris.length} baris masuk (${perluKonfirmasi} perlu konfirmasi).`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Gagal seed, dibatalkan:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

jalankan();