import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { simpanMedia, bacaMedia, deteksiJenis } from './media.js';

const folder = await mkdtemp(path.join(os.tmpdir(), 'media-uji-'));
process.env.MEDIA_DIR = folder;
after(() => rm(folder, { recursive: true, force: true }));

// PNG 1x1 piksel
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBPVP8 ')]);

test('deteksiJenis: dari isi file, bukan dari nama', () => {
  assert.equal(deteksiJenis(PNG), 'png');
  assert.equal(deteksiJenis(JPEG), 'jpg');
  assert.equal(deteksiJenis(WEBP), 'webp');
  assert.equal(deteksiJenis(Buffer.from('bukan gambar sama sekali')), null);
  assert.equal(deteksiJenis(Buffer.alloc(0)), null);
});

test('simpanMedia lalu bacaMedia: path relatif, nama acak, isi sama', async () => {
  const lokasi = await simpanMedia(PNG);
  assert.match(lokasi, /^media\/[0-9a-f]{32}\.png$/);
  const hasil = await bacaMedia(lokasi.replace('media/', ''));
  assert.equal(hasil.mime, 'image/png');
  assert.ok(hasil.buf.equals(PNG));
  assert.notEqual(await simpanMedia(PNG), lokasi, 'dua file sama tetap mendapat nama berbeda');
});

test('simpanMedia: menolak kosong, bukan gambar, dan terlalu besar', async () => {
  await assert.rejects(() => simpanMedia(Buffer.alloc(0)), { kode: 'MEDIA_KOSONG' });
  await assert.rejects(() => simpanMedia(Buffer.from('<script>alert(1)</script>')), { kode: 'MEDIA_BUKAN_GAMBAR' });
  const asli = process.env.MEDIA_MAKS_MB;
  process.env.MEDIA_MAKS_MB = '1';
  try {
    await assert.rejects(() => simpanMedia(Buffer.concat([JPEG, Buffer.alloc(1024 * 1024)])), { kode: 'MEDIA_TERLALU_BESAR' });
  } finally {
    if (asli === undefined) delete process.env.MEDIA_MAKS_MB;
    else process.env.MEDIA_MAKS_MB = asli;
  }
  // Yang ditolak tidak boleh meninggalkan file
  const berkas = await readdir(folder);
  assert.equal(berkas.length, 2);
});

test('bacaMedia: nama tidak valid atau tidak ada menghasilkan null', async () => {
  for (const nama of ['../.env', '..%2f.env', 'a.png', '0'.repeat(32), `${'0'.repeat(32)}.gif`, `${'0'.repeat(32)}.png/../x`, '', null, undefined]) {
    assert.equal(await bacaMedia(nama), null, `${nama} harusnya ditolak`);
  }
  assert.equal(await bacaMedia(`${'a'.repeat(32)}.png`), null);
});
