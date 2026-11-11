import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool } from './db/pool.js';
import { kunciLayanan } from './middleware/kunciLayanan.js';
import { rutTidakAda, penangananGalat } from './middleware/penangananGalat.js';

const app = express();
app.use(helmet());
app.use(cors()); // nanti dibatasi hanya untuk website kita
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS waktu');
    res.json({ status: 'ok', database: 'terhubung', waktu: result.rows[0].waktu });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ status: 'error', database: 'tidak terhubung' });
  }
});

// Untuk AE mengecek bahwa kunci layanan mereka benar
app.get('/api/chatbot/ping', kunciLayanan, (req, res) => {
  res.json({ status: 'ok', pesan: 'Kunci layanan benar' });
});

// Harus paling bawah
app.use(rutTidakAda);
app.use(penangananGalat);

export default app;