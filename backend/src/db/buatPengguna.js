import 'dotenv/config';
import readline from 'node:readline/promises';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

const [namaPengguna, peran] = process.argv.slice(2);
if (!namaPengguna || !['admin', 'superadmin'].includes(peran)) {
  console.error('Pemakaian: npm run buat-pengguna -- <nama_pengguna> <admin|superadmin>');
  process.exit(1);
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const kataSandi = await rl.question('Kata sandi (minimal 8 karakter): ');
rl.close();
if (kataSandi.length < 8) {
  console.error('Kata sandi terlalu pendek');
  process.exit(1);
}

const hash = await bcrypt.hash(kataSandi, 10);
await pool.query(
  `INSERT INTO pengguna (nama_pengguna, kata_sandi_hash, peran) VALUES ($1, $2, $3)
   ON CONFLICT (nama_pengguna)
   DO UPDATE SET kata_sandi_hash = EXCLUDED.kata_sandi_hash, peran = EXCLUDED.peran, aktif = TRUE`,
  [namaPengguna, hash, peran],
);
console.log(`Pengguna "${namaPengguna}" (${peran}) tersimpan`);
await pool.end();