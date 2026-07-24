// SidanCall backend entrypoint.
// Phase 2 boot: express + auth + me + rates. Asterisk AMI + Lenco top-ups
// wire in during Phase 2 / Phase 4.
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '512kb' }));

// Ensure JWT secret is set; refuse to start without it in prod so we don't
// accidentally sign tokens with an empty key.
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: JWT_SECRET is not set. Refusing to start in production.');
    process.exit(1);
  }
  console.warn('[warn] JWT_SECRET missing — using an ephemeral dev secret. Do NOT run this in production.');
  process.env.JWT_SECRET = 'dev-secret-do-not-ship-' + Date.now();
}

// Health first (unauth). Load balancer / uptime pinger uses this.
app.get('/api/health', (_req, res) => {
  res.json({ status: 'online', service: 'sidancall-backend', ts: new Date().toISOString() });
});

app.use('/api/auth',  require('./routes/auth'));
app.use('/api/me',    require('./routes/me'));
app.use('/api/rates', require('./routes/rates'));

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  res.status(500).json({ error: err.message || 'Internal error' });
});

// Touch db.js so the SQLite file gets created + schema initialised on boot.
require('./db');

const PORT = process.env.PORT || 5400;
app.listen(PORT, () => {
  console.log(`SidanCall backend running on port ${PORT}`);
});
