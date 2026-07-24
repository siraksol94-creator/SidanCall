# Post-install security checklist

VoIP servers get hammered by attackers looking for a free trunk to place
fraudulent (and expensive) international calls. **Every unpatched hour costs
real money.** Go through this list after `install.sh` finishes.

## 1. Root SSH
- [ ] Disable password-only root login: `PermitRootLogin prohibit-password` in `/etc/ssh/sshd_config`
- [ ] Only ever SSH with a public key
- [ ] Consider moving SSH off port 22 (add `ufw allow NEW_PORT/tcp` first)

## 2. Voxbeam side
- [ ] In Voxbeam dashboard → **Firewall / IP whitelist**: only accept SIP from
      YOUR VPS IP. Attackers who steal your username+password can't use them
      from another IP.
- [ ] Set a **daily spend cap** on Voxbeam (usually under Billing → Limits).
      Even $50/day cap saves you from a runaway attack.

## 3. Asterisk
- [ ] Strong per-user SIP passwords — never dictionary words. 20+ random chars.
- [ ] Set `allowguest=no` — never accept unauthenticated calls
- [ ] Rate-limit calls per user (`Set(CDR(limit)=x)` in dialplan) so a stolen
      account can't blast 500 calls in a minute
- [ ] Blacklist premium-rate country codes you'll never legitimately dial
      (Cook Islands +682, São Tomé +239, Somalia satellite, etc.) — most
      fraud calls target these. Add a deny rule in extensions.conf's
      `from-user` context BEFORE the Dial().

## 4. Ops
- [ ] `apt install unattended-upgrades` for auto security patches
- [ ] Uptime monitor (uptimerobot.com, free) hitting `/api/health` on the
      backend + a canary call check every 15 min
- [ ] Log-shipping to somewhere off the VPS (Papertrail, Grafana Cloud, etc.)
      so if attackers wipe logs you still have them
- [ ] Daily backup of `/etc/asterisk/` + backend SQLite DB to somewhere off-box

## 5. Money guardrails (belt-and-braces beyond Voxbeam caps)
- [ ] In the Node backend: hard limit each user to N minutes/day or K per day
      until KYC done. Attackers create fake accounts, top up with stolen cards,
      then dial premium numbers.
- [ ] Fraud rule: refuse to place a call if the user was created < 1 hour ago
      AND the destination is a premium-rate prefix.
- [ ] Alert (email/SMS/Telegram) if daily Voxbeam spend crosses a threshold —
      Voxbeam's API can be polled for usage.

## 6. When something bad happens
- Kill fraud in progress: `asterisk -rx "channel request hangup all"`
- Yank the Voxbeam trunk: comment out the `[voxbeam-registration]` block
  and `asterisk -rx "core reload"` — Asterisk stops sending anything outbound
- Rotate Voxbeam password (dashboard → Reset Password) — old creds die instantly
