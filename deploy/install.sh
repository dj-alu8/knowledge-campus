#!/bin/bash
# 在主機上執行，由 deploy.sh 呼叫；可以重複執行。用法：install.sh <網址主機名稱，多個以逗號分隔> <上傳的資料夾>
set -euo pipefail
host=${1//,/, } from=$2
if ! command -v node >/dev/null || ! command -v caddy >/dev/null; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -q
  apt-get install -yq --no-install-recommends nodejs caddy
fi
id campus &>/dev/null || useradd --system --home-dir /var/lib/campus --shell /usr/sbin/nologin campus

# 網站：先放到新的資料夾再切換，更新途中不會看到一半的內容；保留前一版
mkdir -p /srv/campus/releases
release=/srv/campus/releases/$(date +%Y%m%d%H%M%S)
mv "$from/dist" "$release"
chown -R root:root "$release"; chmod -R u=rwX,go=rX "$release"
# 仍開著舊頁面的人會繼續載入舊的檔案，因此把上一版的檔案補進來
[ -d /srv/campus/current/assets ] && cp -rn --preserve=timestamps /srv/campus/current/assets/. "$release/assets/" 2>/dev/null || true
find "$release/assets" -type f -mtime +30 -delete
ln -sfn "$release" /srv/campus/next && mv -T /srv/campus/next /srv/campus/current
ls -1d /srv/campus/releases/* | head -n -2 | xargs -r rm -rf

install -m 644 "$from/campus.mjs" /srv/campus/campus.mjs
install -m 644 "$from"/campus.service "$from"/campus-backup.service "$from"/campus-backup.timer /etc/systemd/system/
install -m 755 "$from/campus-backup.sh" /usr/local/bin/campus-backup
cat > /usr/local/bin/campus <<'W'
#!/bin/sh
# 以伺服器的身分執行，資料檔案的擁有者才會正確
cd / && exec runuser -u campus -- env CAMPUS_ACCOUNTS_DIR=/var/lib/campus sh -c 'umask 077; exec node /srv/campus/campus.mjs "$@"' campus "$@"
W
chmod 755 /usr/local/bin/campus

install -m 644 "$from/Caddyfile" /etc/caddy/Caddyfile
echo "CAMPUS_HOST=\"$host\"" > /etc/caddy/campus.env
mkdir -p /etc/systemd/system/caddy.service.d
printf '[Service]\nEnvironmentFile=/etc/caddy/campus.env\n' > /etc/systemd/system/caddy.service.d/campus.conf
CAMPUS_HOST="$host" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

systemctl daemon-reload
systemctl enable -q campus caddy
systemctl restart campus caddy
systemctl enable -q --now campus-backup.timer
sleep 2
systemctl is-active campus caddy
curl -fsS http://127.0.0.1:4320/api/session; echo
rm -rf "$from"
