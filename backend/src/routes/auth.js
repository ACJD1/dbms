import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = Router();

router.post('/signup', async (req, res) => {
  const db = req.db;
  const { firstName, lastName, phone, email, username, password } = req.body;
  if (!email || !username || !password) return res.status(400).json({ error: 'Missing fields' });
  try {
    const [exists] = await db.query('SELECT user_id FROM users WHERE email = ? OR username = ?', [email, username]);
    if (exists.length) return res.status(409).json({ error: 'User exists' });
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (first_name, last_name, phone_number, email, username, password_hash) VALUES (?,?,?,?,?,?)',
      [firstName || null, lastName || null, phone || null, email, username, passwordHash]
    );
    res.json({ userId: result.insertId });
  } catch (e) {
    res.status(500).json({ error: 'Signup failed' });
  }
});

router.post('/login', async (req, res) => {
  const db = req.db;
  const { username, password } = req.body;
  try {
    const [rows] = await db.query('SELECT user_id, password_hash FROM users WHERE username = ?', [username]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ uid: rows[0].user_id }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '1d' });
    await db.query('UPDATE logins SET last_login = NOW() WHERE user_id = ?', [rows[0].user_id]);
    res.json({ token });
  } catch (e) {
    res.status(500).json({ error: 'Login failed' });
  }
});

export default router;



