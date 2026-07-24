// Phase-2 stub. Real SMS provider (Twilio Verify / Africa's Talking) wires in
// later. For now the OTP is echoed in the response so we can develop the app
// without paying for SMS. NEVER ship this stub — flip DEV_ECHO_OTP off in prod.
const express = require('express');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const DEV_ECHO_OTP = process.env.NODE_ENV !== 'production';

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many code requests. Wait 15 minutes.' },
});

const genCode = () => String(Math.floor(100000 + Math.random() * 900000));

router.post('/request-otp', otpLimiter, (req, res) => {
  const phone = String(req.body?.phone || '').replace(/[^\d+]/g, '');
  if (phone.length < 8) return res.status(400).json({ error: 'Invalid phone number' });
  const code = genCode();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  db.prepare(`INSERT INTO otp_codes (phone, code, expires_at, ip) VALUES (?, ?, ?, ?)`)
    .run(phone, code, expiresAt, req.ip);
  // TODO Phase 2: send via Twilio Verify or Africa's Talking here.
  const body = { ok: true, expires_at: expiresAt };
  if (DEV_ECHO_OTP) body.dev_code = code;
  res.json(body);
});

router.post('/verify-otp', (req, res) => {
  const phone = String(req.body?.phone || '').replace(/[^\d+]/g, '');
  const code = String(req.body?.code || '').trim();
  if (!phone || !code) return res.status(400).json({ error: 'phone and code required' });
  const row = db.prepare(`
    SELECT * FROM otp_codes
    WHERE phone = ? AND code = ? AND consumed_at IS NULL AND expires_at > datetime('now')
    ORDER BY id DESC LIMIT 1
  `).get(phone, code);
  if (!row) return res.status(400).json({ error: 'Invalid or expired code' });
  db.prepare(`UPDATE otp_codes SET consumed_at = datetime('now') WHERE id = ?`).run(row.id);
  // Auto-create user on first successful OTP so signup + login are one flow.
  let user = db.prepare(`SELECT * FROM users WHERE phone = ?`).get(phone);
  if (!user) {
    const r = db.prepare(`INSERT INTO users (phone) VALUES (?)`).run(phone);
    user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(r.lastInsertRowid);
  }
  db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(user.id);
  const token = jwt.sign({ id: user.id, phone: user.phone }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '30d' });
  res.json({
    token,
    user: {
      id: user.id, phone: user.phone, name: user.name,
      balance_ngwee: user.balance_ngwee, balance_zmw: user.balance_ngwee / 100,
      status: user.status,
    },
  });
});

module.exports = router;
