import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool } from './db/pool.js';
import rutChatbot from './routes/chatbot.js';
import { rutTidakAda, penangananGalat } from './middleware/penangananGalat.js';
import rutAuth from './routes/auth.js';
import rutBooking from './routes/booking.js';
import rutReferensi from './routes/referensi.js';
import rutTagihan from './routes/tagihan.js';
import rutGaji from './routes/gaji.js';
import rutChat from './routes/chat.js';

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

app.use('/api', rutChatbot);
app.use('/api', rutAuth);
app.use('/api', rutBooking);
app.use('/api', rutReferensi);
app.use('/api', rutTagihan);
app.use('/api', rutGaji);
app.use('/api', rutChat);

// Harus paling bawah
app.use(rutTidakAda);
app.use(penangananGalat);

export default app;