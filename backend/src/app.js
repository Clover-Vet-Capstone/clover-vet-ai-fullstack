import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool } from './db/pool.js';

const app = express();
app.use(helmet());
app.use(cors()); // nanti dibatasi hanya untuk website kita
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS waktu');
    res.json({ status: 'ok', database: 'terhubung', waktu: result.rows[0].waktu });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', database: 'tidak terhubung' });
  }
});

export default app;