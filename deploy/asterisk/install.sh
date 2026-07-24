#!/usr/bin/env bash
# SidanCall — Asterisk PBX install on a fresh Ubuntu 24.04 LTS VPS.
# Idempotent enough: safe to re-run. Prints "next steps" at the end.
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Please run as root:  sudo bash install.sh"
  exit 1
fi

SIP_PORT="${SIP_PORT:-6060}"   # non-default, harder to scan than 5060
AMI_PORT="${AMI_PORT:-5038}"   # localhost only
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "==> Updating apt & installing base packages"
apt update
apt install -y asterisk fail2ban ufw curl jq

echo "==> Stopping Asterisk for config swap"
systemctl stop asterisk

echo "==> Backing up stock config to /etc/asterisk.stock (once)"
if [[ ! -d /etc/asterisk.stock ]]; then
  cp -r /etc/asterisk /etc/asterisk.stock
  echo "    Original config saved to /etc/asterisk.stock"
fi

echo "==> Writing SidanCall config templates"
install -m 640 -o root -g asterisk "$HERE/pjsip.conf.template"      /etc/asterisk/pjsip.conf
install -m 640 -o root -g asterisk "$HERE/extensions.conf.template" /etc/asterisk/extensions.conf
install -m 640 -o root -g asterisk "$HERE/manager.conf.template"    /etc/asterisk/manager.conf

# Ensure asterisk.conf enables AMI + reasonable defaults.
if ! grep -q "^enabled = yes" /etc/asterisk/manager.conf; then
  echo "!! manager.conf template did not include 'enabled = yes' — check the template"
fi

echo "==> Substituting non-default SIP port ($SIP_PORT) into pjsip.conf"
sed -i "s/__SIP_PORT__/${SIP_PORT}/g" /etc/asterisk/pjsip.conf

echo "==> Configuring fail2ban jail for Asterisk brute-force"
install -m 644 "$HERE/fail2ban/asterisk.local" /etc/fail2ban/jail.d/asterisk.local
systemctl restart fail2ban

echo "==> Configuring ufw (firewall)"
ufw --force reset >/dev/null
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp                     comment 'ssh'
ufw allow ${SIP_PORT}/udp            comment 'sidancall sip'
ufw allow ${SIP_PORT}/tcp            comment 'sidancall sip tcp'
ufw allow 10000:10500/udp            comment 'rtp media'
# AMI port intentionally NOT opened — it binds to 127.0.0.1 only.
ufw --force enable
ufw status verbose

echo "==> Starting Asterisk"
systemctl enable asterisk
systemctl restart asterisk
sleep 2
if systemctl is-active --quiet asterisk; then
  echo "    Asterisk is up."
else
  echo "!! Asterisk failed to start. Check: journalctl -u asterisk -n 100"
  exit 1
fi

echo ""
echo "======================================================================"
echo "  SidanCall Asterisk install complete."
echo "======================================================================"
echo ""
echo "Now edit these three files to plug in your details:"
echo ""
echo "  1) /etc/asterisk/pjsip.conf"
echo "     - Fill in Voxbeam host / username / password under [voxbeam-auth]"
echo "       and [voxbeam-registration]"
echo "     - Add your first test user under the ;; USERS section"
echo ""
echo "  2) /etc/asterisk/extensions.conf"
echo "     - Nothing to fill in for the MVP. Read it to understand the flow."
echo ""
echo "  3) /etc/asterisk/manager.conf"
echo "     - Change the secret under [sidancall-backend] to a strong random"
echo "       string. This is how the Node backend will talk to Asterisk."
echo ""
echo "Then reload:"
echo "    asterisk -rx \"core reload\""
echo ""
echo "Verify the Voxbeam trunk is registered:"
echo "    asterisk -rx \"pjsip show registrations\""
echo "You want status = Registered."
echo ""
echo "Then test with Linphone / Zoiper before wiring the mobile app."
echo ""
echo "SIP port:  ${SIP_PORT} (UDP+TCP)"
echo "AMI port:  ${AMI_PORT} (localhost only)"
echo "RTP:       10000-10500/UDP"
echo ""
echo "See HARDENING.md for the post-install security checklist."
