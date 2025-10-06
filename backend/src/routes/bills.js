import { Router } from 'express';

const router = Router();

router.get('/', async (req, res) => {
  const db = req.db;
  const { userId } = req.query;
  try {
    const [rows] = await db.query(
      'SELECT * FROM v_user_bills WHERE user_id = ? ORDER BY bill_date DESC',
      [userId]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch bills' });
  }
});

router.post('/', async (req, res) => {
  const db = req.db;
  const { userId, categoryId, amount, billDate, vendorName, paymentMethod } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO bills (user_id, category_id, amount, bill_date, vendor_name, payment_method) VALUES (?,?,?,?,?,?)',
      [userId, categoryId, amount, billDate, vendorName, paymentMethod]
    );
    res.json({ billId: result.insertId });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create bill' });
  }
});

export default router;



