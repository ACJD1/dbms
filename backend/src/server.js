import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createPool } from 'mysql2/promise';
import authRouter from './routes/auth.js';
import billsRouter from './routes/bills.js';
import categoriesRouter from './routes/categories.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'payment_tracker',
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 10,
});

app.set('db', pool);

app.get('/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 as ok');
    res.json({ ok: rows[0].ok === 1 });
  } catch (err) {
    res.status(500).json({ error: 'DB connection failed' });
  }
});

app.use('/api/auth', (req, res, next) => {
  req.db = pool; next();
}, authRouter);

app.use('/api/bills', (req, res, next) => { req.db = pool; next(); }, billsRouter);
app.use('/api/categories', (req, res, next) => { req.db = pool; next(); }, categoriesRouter);

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});



