#!/bin/bash
# 備份帳號與讀書紀錄，保留最近 14 份。由 campus-backup.timer 每天執行，也可以手動執行 campus-backup
set -euo pipefail
umask 077
from=/var/lib/campus to=/var/backups/campus keep=14
[ -f "$from/accounts.json" ] || { echo '還沒有帳號資料，略過'; exit 0; }
mkdir -p "$to"
file=$to/campus-$(date +%Y%m%d-%H%M%S).tar.gz
trap 'rm -f "$file.part"' EXIT
# 伺服器以「寫入暫存檔再改名」更新資料，因此每個檔案都是完整的
# 書庫會刪除更早的版本；備份途中有檔案消失時 tar 回傳 1，索引指向的檔案仍在，可以接受
tar -czf "$file.part" --exclude='*.tmp' -C "$from" . || [ $? -eq 1 ]
tar -xzOf "$file.part" ./accounts.json | node -e 'JSON.parse(require("fs").readFileSync(0, "utf8"))'
mv "$file.part" "$file"
# 新的備份確認可讀之後，才刪除舊的
ls -1 "$to"/campus-*.tar.gz | head -n -"$keep" | xargs -r rm -f
echo "已備份：$file"
