import { Router } from 'express';

const router = Router();

router.get('/', async (req, res) => {
  const db = req.db;
  try {
    const [rows] = await db.query('SELECT category_id, category_name FROM categories ORDER BY category_name');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

export default router;



