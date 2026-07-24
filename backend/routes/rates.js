// Rate lookup for the mobile app's dial-pad screen. Given a full number
// (or a prefix), return the country + per-minute charge so the user sees
// "Eritrea mobile · K7.00/min" before they hit call.
const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, (_req, res) => {
  const rows = db.prepare(`
    SELECT country, destination, prefix, rate_ngwee_min
    FROM rates WHERE active = 1
    ORDER BY country, destination
  `).all();
  res.json(rows.map(r => ({ ...r, rate_zmw_min: r.rate_ngwee_min / 100 })));
});

// Longest-prefix match against a number. Number can carry '+' or spaces —
// we normalise to digits.
router.get('/lookup', auth, (req, res) => {
  const digits = String(req.query.number || '').replace(/\D/g, '');
  if (!digits) return res.status(400).json({ error: 'number required' });
  const match = db.prepare(`
    SELECT * FROM rates
    WHERE active = 1 AND ? LIKE prefix || '%'
    ORDER BY LENGTH(prefix) DESC LIMIT 1
  `).get(digits);
  if (!match) return res.status(404).json({ error: 'No rate for this destination', digits });
  res.json({ ...match, rate_zmw_min: match.rate_ngwee_min / 100 });
});

module.exports = router;
