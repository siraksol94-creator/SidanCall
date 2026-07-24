# Phase 1 — Asterisk PBX on a VPS

The voice-plumbing layer. Sits between the mobile app (SIP over TLS) and
Voxbeam (SIP trunk out to the real phone network).

## Prerequisites (you do these first)

### 1. Buy a VPS
Cheapest sensible choice for MVP:
- **Hetzner CX22** — €4.51/month, 2 vCPU, 4 GB RAM, 40 GB disk, Ubuntu 24.04
- **Contabo VPS S** — $5.99/month, similar specs
- **DigitalOcean Basic** — $6/month

Pick Ubuntu 24.04 LTS. Note the public IP address.

### 2. Sign up with Voxbeam
- https://voxbeam.com → sign up as a business
- Submit business docs (they'll ask for company registration or personal ID)
- Once approved, log in → **My Numbers → SIP Trunks** — you'll see:
  - SIP server host (e.g. `sip.voxbeam.com` or a per-account host)
  - Username
  - Password
- Top up **$50** (minimum). Enable Eritrea termination if it isn't on by default.

You will need those 3 credentials plus the VPS IP for the install script below.

## Install (on the VPS)

SSH into the VPS as root:
```bash
ssh root@YOUR_VPS_IP
```

Then:
```bash
apt update && apt install -y git
git clone https://github.com/siraksol94-creator/SidanCall.git /opt/sidancall
cd /opt/sidancall/deploy/asterisk
bash install.sh
```

The script will:
1. Install Asterisk + fail2ban + ufw
2. Move SIP off port 5060 (default) → 6060 (harder to scan)
3. Write config templates (you fill in the Voxbeam credentials + your first
   test user afterwards — the script prints exactly what to edit)
4. Configure fail2ban to ban brute-force SIP attempts
5. Configure ufw to allow only SSH + the SIP port + AMI (localhost only)

## After install

Edit these three config files to plug in your Voxbeam creds and first test
user (the script tells you exactly which lines):
- `/etc/asterisk/pjsip.conf` — SIP trunk to Voxbeam + SIP endpoints for users
- `/etc/asterisk/extensions.conf` — dialplan (route app calls to Voxbeam)
- `/etc/asterisk/manager.conf` — AMI creds so the Node backend can talk

Reload Asterisk:
```bash
asterisk -rx "core reload"
```

## Test the trunk (before touching the app)

From your laptop, install **Linphone** or **Zoiper** (both free softphones).
Register with the credentials for the test user you created. Dial an
Eritrean mobile — a real call should place through Voxbeam.

If that works, we're ready for Phase 4 (wire the mobile app's SIP client
to this Asterisk).

## Files in this folder

- `install.sh` — one-shot installer
- `pjsip.conf.template` — SIP trunk + endpoints template
- `extensions.conf.template` — dialplan template
- `manager.conf.template` — AMI for the backend
- `fail2ban/asterisk.local` — fail2ban jail
- `HARDENING.md` — post-install security checklist
