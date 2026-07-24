# SidanCall

Cheap international calling app — Zambia to Eritrea (and beyond). Caller uses internet,
recipient's phone rings normally with no app or data needed.

## Architecture

```
[Android app]  ──SIP over TLS──▶  [Asterisk PBX on VPS]  ──SIP trunk──▶  [Voxbeam]  ──PSTN──▶  [Recipient's phone]
       │
       └── HTTPS ──▶  [Node.js backend]  ──▶  [SQLite]
                             │
                             └── Lenco (Airtel + MTN Money top-up)
```

- **Backend** — `backend/` — Node.js + Express + SQLite. Handles auth, balance, top-ups,
  Asterisk credentials, call rating, CDR ingestion.
- **Mobile** — `mobile/` — React Native + Expo. Dial pad, balance, top-up UI, SIP client.
- **PBX** — provisioned on a separate VPS. Asterisk config lives in `deploy/asterisk/`
  (added in Phase 1).
- **Carrier** — Voxbeam wholesale SIP trunk. ~$0.21/min to Eritrea mobile.

## Repo layout

```
SidanCall/
├── backend/          # Node.js API + SQLite
├── mobile/           # React Native + Expo (Android first)
├── deploy/           # Asterisk configs, VPS provisioning notes
└── README.md
```

## Ports

- Backend dev: `5400`
- Asterisk SIP: `5060/UDP` on VPS (moved to non-default in prod)

## Local dev

Backend:
```bash
cd backend
cp .env.example .env       # fill in JWT_SECRET
npm install
npm run dev                # http://localhost:5400/api/health
```

Mobile (once Phase 3 scaffolds Expo):
```bash
cd mobile
npm install
npx expo start             # scan QR with Expo Go on Android
```

## Roadmap

- **Phase 0** — Voxbeam signup + VPS provisioning (1 wk)
- **Phase 1** — Asterisk install + SIP trunk to Voxbeam + hardening (2 wks)
- **Phase 2** — Backend: users, balance, SMS OTP, Lenco top-up, rating, CDR (3 wks)
- **Phase 3** — Android app: onboarding, dial pad, top-up UI, history (4 wks)
- **Phase 4** — Wire app SIP client to Asterisk, real-time balance guard (2 wks)
- **Phase 5** — Alpha (5 users) → beta (50) → public (2-4 wks)

## Pricing (target)

| Route | Voxbeam cost | User price | Margin |
|---|---|---|---|
| Eritrea mobile | $0.2111/min | $0.28/min | $0.07 |
| Eritrea fixed | $0.2241/min | $0.30/min | $0.08 |
