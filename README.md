# 知識校園 Knowledge Campus

一座可以走進去的個人知識庫。從校園走進圖書館，翻開一本書，從一分鐘的核心直覺一路讀到證明與實作；也可以在網站上直接寫自己的書。

## 開始使用

需要 Node.js 24（開發時使用的版本）。

```bash
npm install
npm run dev
```

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發伺服器，修改 `content/` 會自動更新 |
| `npm run dev:https` | 同上，並以 HTTPS 開放給區域網路（見下方說明） |
| `npm run validate` | 檢查所有書籍與館藏 |
| `npm run check` | 內容檢查、型別檢查、單元測試與建置 |
| `npm run e2e` | 以 Chrome 執行驗收測試（先 `npm run build`） |
| `npm run schema` | 由 Zod schema 重新產生 `content/schema/` |

## 你的資料在哪裡

沒有登入時，在網站上建立的書籍、修改、筆記、收藏與進度，**只存在目前這個瀏覽器的 IndexedDB**，不會上傳，也不會自動同步到其他裝置。清除瀏覽器資料會一併刪除它們，請定期到「內容工作室 → 備份與匯出」下載備份。

- **提醒**：有修改超過 7 天沒有備份，或累積超過 5 筆時，工作室會顯示提醒。
- **還原**：在「匯入」選擇備份檔，會先列出新增、覆蓋與刪除的項目，再選擇「合併」（較新的為準）或「完整覆蓋」（先自動下載目前資料）。
- **匯出為 Repo 格式（ZIP）**：把自建與修改過的書打包成 `content/books/<id>/book.md`，在專案根目錄解壓、執行 `npm run validate` 後就能 commit。

### 在自己的電腦上使用帳號

用 `npm run dev`（或 `npm run build` 後 `npx vite preview`）在自己的電腦執行時，右上角會出現帳號按鈕，可以註冊與登入。登入後，閱讀進度、收藏、書籤、筆記，以及自建與修改的書存在這台電腦專案資料夾下的 `.campus-accounts/`，手機與電腦登入同一個帳號會看到同一份讀書紀錄。要讓手機連線，執行 `npm run dev:https`，再用手機開啟畫面上列出的區域網路網址。書籍可以離線編輯，連線後自動同步；兩台裝置都改過同一本書時，較新的保留，另一份存成衝突副本。尚未發布的草稿不會同步。

帳號頁列出目前登入的裝置，可以登出其中一台，或一次登出其他所有裝置。被登出的裝置要重新輸入密碼，但已經存在那個瀏覽器裡的資料不會被遠端刪除。只記錄瀏覽器與系統名稱、登入時間和大約的最近使用時間，不記錄 IP。

#### 在區域網路使用 HTTPS

`npx vite --host` 走 http，同一個網路上的人可能看得到密碼。要讓手機登入，請改用：

```bash
npm run dev:https        # 或 npm run build 後執行 npm run preview:https
```

第一次執行時，[vite-plugin-mkcert](https://github.com/liuweiGL/vite-plugin-mkcert) 會從 GitHub 下載 mkcert，並在這台電腦安裝一個本機憑證授權單位（CA），系統可能會要求確認。這台電腦的瀏覽器之後就會信任這個網址。

手機要另外信任同一個 CA：把使用者資料夾下 `.vite-plugin-mkcert/rootCA.pem` 傳到手機並安裝成 CA 憑證（iPhone 還要在「設定 → 一般 → 關於本機 → 憑證信任設定」開啟）。沒有安裝時瀏覽器會顯示警告，連線雖然加密，但無法確認對方是不是你的電腦，離線功能也不能用。**同一個資料夾裡的 `rootCA-key.pem` 不可以傳給任何人**，拿到它的人可以偽造你的裝置會信任的網站。

已經有自己的憑證時，設定 `CAMPUS_HTTPS_CERT` 與 `CAMPUS_HTTPS_KEY` 為檔案路徑，就不會下載或安裝任何東西。

這是簡易的帳號系統，沒有找回密碼的方式；使用 http 時請只在信任的網路上登入。GitHub Pages 上的公開網站沒有伺服器，不會出現登入功能。

### 架在自己的主機上

`deploy/` 可以把網站和帳號功能架到自己的 Ubuntu 主機，由 Caddy 提供靜態檔案與自動更新的 HTTPS 憑證。在 Git Bash 執行：

```bash
bash deploy/deploy.sh root@<主機 IP> <網址主機名稱> <SSH 金鑰路徑>
```

網址主機名稱必須已經指向這台主機，可以有多個，以逗號分隔（`example.com,www.example.com`，`www` 會自動轉到沒有 `www` 的網址）；對外要開放 80 與 443 連接埠。之後更新網站也是執行同一個指令，帳號資料不受影響。

部署腳本會以 `CAMPUS_ROUTER=history` 建置，網址是 `/book/binary-search`，沒有 `#`；以前的 `/#/book/…` 連結會自動轉到新網址。`deploy/Caddyfile` 的 `try_files` 負責把頁面網址交給網站，改用其他伺服器時需要相同的規則。

公開的網站不開放註冊，同一個來源 15 分鐘內登入失敗 10 次就會暫停受理。帳號由管理者在主機上建立，密碼至少 10 個字元：

```bash
campus add <名稱>        # 建立帳號
campus password <名稱>   # 更換密碼，並登出所有裝置
campus list              # 列出帳號
```

帳號資料在主機的 `/var/lib/campus`。主機每天自動備份一次到 `/var/backups/campus`，保留最近 14 份；執行 `campus-backup` 可以立即備份。備份和資料在同一台主機上，請偶爾用 `scp` 下載一份到自己的電腦。

還原某一份備份（會取代目前的帳號資料）：

```bash
systemctl stop campus
mv /var/lib/campus /var/lib/campus.old
install -d -o campus -g campus -m 700 /var/lib/campus
tar -xzpf /var/backups/campus/<檔名> -C /var/lib/campus
systemctl start campus
```

網站更新只會更換內建內容。你對內建書籍的修改以覆寫方式另外保存，不會被更新蓋掉，也隨時可以還原成原始版本。

## 安裝與離線使用

以 https 網址或本機的 `localhost` 開啟正式建置的網站後，可以從瀏覽器選單，或「工作室 → 備份與匯出」安裝到手機與桌面。讀過的書、看過的照片與地圖年代會自動保存，離線時可以直接打開。登入後離線所做的紀錄會在連線後補傳。有新版本時會先在背景下載，再提示更新。

`npm run dev` 不會啟用離線功能；要測試請用 `npm run build` 後執行 `npx vite preview`。

## 新增內容

- 在網站上：內容工作室 → 新增書籍，或匯入 Markdown／JSON／GeoJSON。
- 在專案裡：新增 `content/books/<id>/book.md`（英文版為同資料夾的 `book.en.md`），不必修改任何程式碼。格式見 [CONTENT_GUIDE.md](CONTENT_GUIDE.md)。

- 交通資料：在內容工作室新增交通類型，或匯出、修改後再匯入 JSON；內建資料在 `content/traffic/`。
- 景觀景點：在內容工作室新增「景觀景點」類型並填入座標，就會出現在世界景觀地圖；內建資料在 `content/landmarks/`。
- 歷史資料：在世界歷史博物館的地圖上點選位置後新增，或匯入疆界、路線、地點的 GeoJSON；內建資料在 `content/history/`。

## 歷史地圖的資料來源

- 歷史疆界：[Cliopatria](https://doi.org/10.1038/s41597-025-04516-9) v0.2.2（Seshat: Global History Databank），CC BY 4.0。已移除關係類資料、化簡座標、依年代切塊並補上中文名稱。
- 底圖與地形：[Natural Earth](https://www.naturalearthdata.com/)，公有領域。
- 中文名稱與年代核對：[Wikidata](https://www.wikidata.org/)，CC0。景觀的座標也取自 Wikidata，世界遺產編號與 [UNESCO 名錄](https://whc.unesco.org/en/list/) 核對。

疆界是年份快照，不代表任何領土主張。完整的限制說明在網站的「世界歷史博物館 → 資料來源」。

## 交通圖鑑的資料來源

- 法規：各國官方條文，每筆資料都附來源、條文與查證日期；沒有對照過的標示「待查證」。
- 行駛方向：[Wikidata](https://www.wikidata.org/)，CC0。維也納公約締約狀態：聯合國條約集。
- 鐵道：各國鐵路法規、營運規章與路網說明。海上浮標分區：IALA 建議書 R1001，不可用於航行。
- 景點照片：[Wikimedia Commons](https://commons.wikimedia.org/)，已縮小並轉成 WebP。每張照片下方有作者、授權與原始檔案連結，完整清單在 `content/landmarks/photos.json`；採用 CC BY-SA 的照片，縮小後的版本沿用同一授權。
- 標誌與國旗圖檔：[Wikimedia Commons](https://commons.wikimedia.org/)，每張圖的作者與授權列在網站的「世界知識地圖 → 來源」與 `public/traffic/assets.json`。標示「示意圖」的是本專案自繪，不是官方圖樣。

內容只供學習，實際駕駛請遵守當地最新法規與現場標誌。

## 分享連結與網址模式

建置時會為每本內建書產生 `book/<slug>.html`，裡面有書名、說明與圖片的 Open Graph 標籤，貼到通訊軟體或社群網站時會出現預覽卡片。請用閱讀器右上角的「分享這本書」取得連結：GitHub Pages 上網址列的 `#/book/…` 沒有預覽，因為 `#` 後面的內容不會送到伺服器；分享用的 `book/<slug>` 開啟後會轉到同一本書。預覽以中文顯示，自建的書沒有分享連結。

| 環境變數 | 說明 |
| --- | --- |
| `CAMPUS_ROUTER` | `hash`（預設）適用任何靜態主機與子路徑；`history` 使用沒有 `#` 的網址，網站須在網域根目錄，伺服器要有 `try_files` 規則 |
| `CAMPUS_SITE_URL` | 網站對外的完整網址，用於預覽卡片的圖片與網址。沒有設定時，預覽只有標題與說明 |

`deploy/deploy.sh` 與 GitHub Actions 會自動設定這兩項。

## 部署到 GitHub Pages

將專案推送到 GitHub 的 `main` 分支，並在 Settings → Pages 將 Source 設為 **GitHub Actions**。`.github/workflows/deploy.yml` 會在檢查全部通過後部署。網站使用相對路徑與 hash 路由，放在任何子路徑都能運作。使用自訂網域時，請修改流程中的 `CAMPUS_SITE_URL`。

## 文件

- [CLAUDE.md](CLAUDE.md)：架構、不變條件與開發慣例
- [CONTENT_GUIDE.md](CONTENT_GUIDE.md)：寫書規範
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)：進度與待辦
