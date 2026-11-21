import { pool } from '../db/pool.js';
import { galat } from '../utils/galat.js';
import { escapeLike } from './bookingAdmin.js';

// ---------- Dashboard ----------
function bangunFilter(f) {
  const kondisi = [];
  const nilai = [];
  if (f.chatbot_aktif !== undefined) {
    nilai.push(f.chatbot_aktif);
    kondisi.push(`p.chatbot_aktif = $${nilai.length}`);
  }
  if (f.q) {
    nilai.push(`%${escapeLike(f.q)}%`);
    kondisi.push(`(p.nama_kontak ILIKE $${nilai.length} OR p.room_id ILIKE $${nilai.length})`);
  }
  return { where: kondisi.length > 0 ? `WHERE ${kondisi.join(' AND ')}` : '', nilai };
}

// f = keluaran validasiQueryDaftarChat
export async function daftarChat(f) {
  const { where, nilai } = bangunFilter(f);
  const offset = (f.halaman - 1) * f.per_halaman;

  const [hitung, daftar] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total FROM percakapan p ${where}`, nilai),
    pool.query(
      `SELECT p.room_id, p.nama_kontak, p.saluran, p.chatbot_aktif, p.pesan_terakhir_pada,
              m.pengirim AS pesan_pengirim, m.jenis AS pesan_jenis, m.isi AS pesan_isi
         FROM percakapan p
         LEFT JOIN LATERAL (
           SELECT pengirim, jenis, isi FROM pesan WHERE room_id = p.room_id ORDER BY id DESC LIMIT 1
         ) m ON TRUE
         ${where}
        ORDER BY p.pesan_terakhir_pada DESC, p.room_id
        LIMIT $${nilai.length + 1} OFFSET $${nilai.length + 2}`,
      [...nilai, f.per_halaman, offset],
    ),
  ]);

  return {
    data: daftar.rows.map((r) => ({
      room_id: r.room_id,
      nama_kontak: r.nama_kontak,
      saluran: r.saluran,
      chatbot_aktif: r.chatbot_aktif,
      pesan_terakhir_pada: r.pesan_terakhir_pada,
      pesan_terakhir: r.pesan_pengirim
        ? { pengirim: r.pesan_pengirim, jenis: r.pesan_jenis, isi: r.pesan_isi }
        : null,
    })),
    halaman: f.halaman,
    per_halaman: f.per_halaman,
    total: hitung.rows[0].total,
  };
}

// Pesan diurutkan dari lama ke baru. Untuk memuat yang lebih lama, kirim
// sebelum = sebelum_berikutnya dari respons sebelumnya.
export async function riwayatPesan(roomId, { sebelum, batas }) {
  const room = await pool.query(
    'SELECT room_id, nama_kontak, saluran, chatbot_aktif FROM percakapan WHERE room_id = $1',
    [roomId],
  );
  if (room.rows.length === 0) throw galat.tidakDitemukan('Percakapan tidak ditemukan');

  const { rows } = await pool.query(
    `SELECT id::int AS id, pengirim, jenis, isi, path_media, dibuat_pada
       FROM pesan
      WHERE room_id = $1 AND ($2::int IS NULL OR id < $2::int)
      ORDER BY id DESC
      LIMIT $3`,
    [roomId, sebelum ?? null, batas + 1],
  );
  const adaLagi = rows.length > batas;
  const pesan = rows.slice(0, batas).reverse();

  return {
    ...room.rows[0],
    pesan,
    ada_lagi: adaLagi,
    sebelum_berikutnya: adaLagi ? pesan[0].id : null,
  };
}

export async function ubahChatbot(roomId, aktif) {
  const { rows } = await pool.query(
    'UPDATE percakapan SET chatbot_aktif = $2 WHERE room_id = $1 RETURNING room_id, chatbot_aktif',
    [roomId, aktif],
  );
  if (rows.length === 0) throw galat.tidakDitemukan('Percakapan tidak ditemukan');
  return rows[0];
}

// ---------- Chatbot (AE) ----------
// Room yang belum pernah tercatat dianggap chatbot aktif (bawaan)
export async function statusChatbot(roomId) {
  const { rows } = await pool.query(
    'SELECT room_id, chatbot_aktif FROM percakapan WHERE room_id = $1',
    [roomId],
  );
  return rows.length > 0 ? rows[0] : { room_id: roomId, chatbot_aktif: true };
}

// Mencatat satu pesan; room dibuat otomatis kalau belum ada. Jawabannya memuat
// chatbot_aktif, jadi AE tahu langsung perlu membalas atau tidak.
export async function catatPesan(d) {
  const { rows } = await pool.query(
    `WITH ruang AS (
       INSERT INTO percakapan (room_id, nama_kontak, saluran)
       VALUES ($1, $2, $3)
       ON CONFLICT (room_id) DO UPDATE SET
         nama_kontak = COALESCE(EXCLUDED.nama_kontak, percakapan.nama_kontak),
         pesan_terakhir_pada = now()
       RETURNING chatbot_aktif
     )
     INSERT INTO pesan (room_id, pengirim, jenis, isi, path_media)
     VALUES ($1, $4, $5, $6, $7)
     RETURNING id::int AS id, room_id, (SELECT chatbot_aktif FROM ruang) AS chatbot_aktif`,
    [d.room_id, d.nama_kontak ?? null, d.saluran, d.pengirim, d.jenis, d.isi ?? null, d.path_media ?? null],
  );
  return rows[0];
}