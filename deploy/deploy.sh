#!/bin/bash
# 建置並部署到自己的主機（Ubuntu）。在 Git Bash 執行：
#   bash deploy/deploy.sh root@<主機 IP> <網址主機名稱> [SSH 金鑰]
# 網址可以有多個，以逗號分隔、不加空白：example.com,www.example.com
set -euo pipefail
target=$1 host=$2 key=${3:-$HOME/.ssh/id_ed25519}
cd "$(dirname "$0")/.."
# 自架主機使用沒有 # 的網址；分享預覽以第一個主機名稱作為網站網址
CAMPUS_ROUTER=history CAMPUS_SITE_URL="https://${host%%,*}/" npx vite build
npx vite build --config server/vite.config.ts
ssh=(ssh -i "$key" -o IdentitiesOnly=yes -o BatchMode=yes)
dir=$("${ssh[@]}" "$target" mktemp -d)
tar -czf - dist -C dist-server campus.mjs -C ../deploy Caddyfile campus.service campus-backup.service campus-backup.timer campus-backup.sh install.sh | "${ssh[@]}" "$target" "tar -xzf - -C $dir"
"${ssh[@]}" "$target" "bash $dir/install.sh $host $dir"
echo "完成：https://${host%%,*}"
