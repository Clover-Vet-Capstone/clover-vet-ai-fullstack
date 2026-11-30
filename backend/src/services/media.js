// Penyimpanan foto dari pelanggan WhatsApp.
// Saat ini disimpan di folder lokal (MEDIA_DIR). Penyimpanan R2 ditambahkan di langkah berikutnya.
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { GalatAplikasi } from '../utils/galat.js';

const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

// Nama file buatan sendiri (32 hex acak + ekstensi): tidak bisa ditebak dan tidak bisa dipakai untuk keluar folder
const POLA_NAMA = /^[0-9a-f]{32}\.(jpg|png|webp)$/;

const folder = () => path.resolve(process.env.MEDIA_DIR || 'media-lokal');
const batasByte = () => (Number(process.env.MEDIA_MAKS_MB) || 8) * 1024 * 1024;

// Jenis file ditentukan dari isi file, bukan dari tipe yang diklaim pengirim
export function deteksiJenis(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// Mengembalikan path relatif yang disimpan di pesan.path_media, mis. "media/9f3a....jpg"
export async function simpanMedia(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    throw new GalatAplikasi(422, 'MEDIA_KOSONG', 'Isi media kosong');
  }
  if (buf.length > batasByte()) {
    throw new GalatAplikasi(413, 'MEDIA_TERLALU_BESAR', 'Ukuran media melebihi batas');
  }
  const jenis = deteksiJenis(buf);
  if (!jenis) {
    throw new GalatAplikasi(415, 'MEDIA_BUKAN_GAMBAR', 'Hanya gambar JPEG, PNG, atau WebP yang diterima');
  }

  const nama = `${randomUUID().replace(/-/g, '')}.${jenis}`;
  await mkdir(folder(), { recursive: true });
  await writeFile(path.join(folder(), nama), buf);
  return `media/${nama}`;
}

// Mengembalikan { buf, mime }, atau null kalau nama tidak valid atau file tidak ada
export async function bacaMedia(nama) {
  if (typeof nama !== 'string' || !POLA_NAMA.test(nama)) return null;
  try {
    const buf = await readFile(path.join(folder(), nama));
    return { buf, mime: MIME[nama.split('.')[1]] };
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}
