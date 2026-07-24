// Authenticated read of the current user's own state — balance, name, recent
// transactions, recent calls. What the app's home screen loads on open.
const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, (req, res) => {
  const user = db.prepare(`SELECT id, phone, name, balance_ngwee, status, created_at, last_login_at FROM users WHERE id = ?`).get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const txns = db.prepare(`
    SELECT id, kind, amount_ngwee, balance_after, reference, note, created_at
    FROM transactions WHERE user_id = ?
    ORDER BY id DESC LIMIT 20
  `).all(req.user.id);
  const calls = db.prepare(`
    SELECT id, dest_number, dest_country, status, duration_sec, cost_ngwee, started_at, ended_at
    FROM calls WHERE user_id = ?
    ORDER BY id DESC LIMIT 20
  `).all(req.user.id);
  res.json({
    user: { ...user, balance_zmw: user.balance_ngwee / 100 },
    transactions: txns,
    calls,
  });
});

router.put('/name', auth, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (!name) return res.status(400).json({ error: 'Name required' });
  db.prepare(`UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?`).run(name, req.user.id);
  res.json({ ok: true, name });
});

module.exports = router;
