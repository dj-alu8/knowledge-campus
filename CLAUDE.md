# Knowledge Campus 開發指引

純前端的個人知識庫：React 19、TypeScript、Vite、Tailwind 4、Dexie、Zod。介面與內建書籍有繁體中文（預設）與英文兩種語言。

開始前先讀 `IMPLEMENTATION_PLAN.md` 了解進度；完成一個階段後更新它。專案用語見 `GLOSSARY.md`。

## 新增一本書（例如「新增 Tarjan's Algorithm」）

1. 讀 `CONTENT_GUIDE.md`，並參考 `content/books/binary-search/book.md`。
2. 建立 `content/books/<id>/book.md`；資料夾名稱必須等於 `id`。不需要修改任何程式碼或註冊清單。
3. 補上與既有書籍的關聯；若既有書籍用 `label` 提到這個主題，改成 `targetId`。
4. 建立 `content/books/<id>/book.en.md`（格式見 `CONTENT_GUIDE.md`「英文版」）。
5. 實際執行書中的程式碼，再執行 `npm run validate`。

**禁止捏造論文、引用來源或演算法性質。** 沒有親自查證的參考資料一律 `verified: false`，介面會標示「待確認」；不確定的內文直接寫明待確認。

## 三層架構

| 層 | 位置 | 責任 |
| --- | --- | --- |
| 校園 | `src/campus/` | 場景、鏡頭、`buildings.ts` 建築登記處。只認識路由，不碰內容格式 |
| 應用 | `src/library`、`reader`、`studio`、`study`、`search`、`cats`、`viz`、`history`、`atlas`、`quiz` | 透過 `useStore()` 與 repository 介面存取資料 |
| 資料 | `src/core`、`src/data`、`content/`、`build/` | schema、遷移、內建內容、IndexedDB |

`src/data/repository.ts` 是資料層的契約。換成後端時只需提供新的實作，UI 不應直接 import Dexie。

本機帳號：`build/vite-plugin-accounts.ts` 讓 `vite` 與 `vite preview` 提供 `/api/*`，資料由 `build/account-store.ts` 寫入 `.campus-accounts/`（可用 `CAMPUS_ACCOUNTS_DIR` 指定，e2e 用暫存資料夾）。`src/data/index.ts` 在啟動時查詢登入狀態：已登入時個人資料改用 `RemoteUserDataRepository`，否則用 Dexie。靜態網站沒有 API，自動維持訪客模式。登入、登出會重新載入頁面。

帳號與書籍同步的檔案一律用 `build/atomic-write.ts` 的 `readText()`、`writeAtomic()` 讀寫：同一個檔案依序處理。Windows 上直接 `rename` 蓋過正在讀取的檔案會失敗，註冊時會偶發 500。

書籍同步：登入時每個帳號使用自己的 IndexedDB（`accountDb()`），訪客沿用原本的資料庫，兩者不混用。`src/data/library-sync.ts` 把自建書、覆寫、館藏設定與刪除紀錄同步到 `build/library-store.ts`（`library/<帳號>/`，每筆一個檔案）；單筆格式與上限在 `src/core/library-item.ts`，瀏覽器與伺服器共用。衝突以伺服器版本號判斷，較新的保留原 ID、另一份存成衝突副本，不可改成直接覆蓋。草稿不同步。只有登入時才動態載入同步程式，靜態網站不可多送任何 API 請求。

個人資料的操作：格式與套用方式在 `src/core/user-ops.ts`，伺服器與瀏覽器共用。登入時 `RemoteUserDataRepository` 先把操作寫進帳號資料庫的 `outbox` 再送出，離線時留著補傳；每筆有 `opId`，伺服器據此去除重複。新增操作時要能重複套用，並用 `at` 避免舊操作蓋掉之後的修改。連不上伺服器時，`loadAccount()` 沿用上次登入的帳號。

離線（PWA）：`src/pwa/worker.ts` 是 Service Worker 的規則，`build/vite-plugin-pwa.ts` 在建置時列出所有檔案並產生 `sw.js`，頁面這一側在 `src/pwa/client.ts`。只處理清單裡的檔案與頁面網址（history 模式交給 `index.html`），`api/*` 永遠不可快取。路徑一律相對，快取名稱要帶網站路徑。只在正式建置註冊，開發模式沒有。

登入裝置：session 的裝置資訊由 `src/core/device.ts` 從 User-Agent 推得，只存推得的名稱，不存原文與 IP；登入憑證與雜湊不可傳給瀏覽器。session 新增欄位時一律選填，既有登入必須繼續有效。區域網路 HTTPS 在 `build/local-https.ts`（`--mode https`），連線是 HTTPS 時 cookie 自動加上 `Secure`。

路由模式：`build/site.ts` 讀取 `CAMPUS_ROUTER`（`hash` 預設、`history`）與 `CAMPUS_SITE_URL`。程式一律經過 `src/app/route.ts`，不要直接讀 `location.hash` 或 `pathname`；網站內的檔案與 API 以 `import.meta.env.BASE_URL` 開頭，不可用相對於頁面的路徑。兩種模式都要能用，history 模式由 `history-mode.spec.ts` 測試。分享預覽由 `build/vite-plugin-share.ts` 產生 `book/<slug>.html`，寫入的文字一律跳脫，不列入離線清單。

自架主機：`server/main.ts` 是正式環境的帳號伺服器與管理指令，與本機共用 `accountMiddleware`，差別只在選項（不開放註冊、`Secure` cookie、信任 Caddy 的 `X-Forwarded-For`）；登入次數限制在 `build/login-limit.ts`。`deploy/deploy.sh` 建置並部署。主機 IP、網址與金鑰一律由參數提供，不寫進 repo。

## 不可破壞的規則

- Knowledge ID 永久且唯一。改名只改 `title` 或 `slug`，收藏、筆記與關聯都以 `id` 參照。
- 一本書只存一份。放進多個書架＝多個 `categoryIds`。
- 使用者資料優先：內建內容更新不得覆蓋自建書籍、覆寫版本、筆記或進度。
- 只有 `prerequisite` 關聯做循環檢查。
- 書籍可以不完整。缺章節、缺複雜度、沒有動畫都必須能正常閱讀。
- 匯入與 Markdown 皆視為不可信：先經 `parseBook`，渲染時先 sanitize 再交給 KaTeX，不允許原始 HTML。
- 校園的變化只來自真實資料；不加入打卡、體力或解鎖機制。

## 歷史紀年

內部一律用天文紀年（西元前 1 年 = 0），介面與內容檔用傳統紀年（沒有 0 年）。只用 `parseHistoryDate`、`formatYear`、`stepYear` 等 `src/core/history.ts` 的函式換算，不要自己加減。

## 中英切換

- 介面文字一律就地寫成 `tr('中文', 'English')`（`src/core/i18n.ts`），包含 `aria-label`、錯誤訊息、動畫說明與物件鍵名；數量用 `plural()`。
- 語言在載入時決定，切換會重新載入頁面。含有未儲存文字的表單要加 `data-unsaved`，需要先寫入的草稿用 `onBeforeReload()` 登記。
- 英文版只是同一筆書籍資料的文字覆蓋（`src/core/translation.ts`），收藏、筆記與進度共用同一個 ID。使用者自建或改寫的書在兩種語言下都顯示其原本內容。

## 修改 schema

改 `src/core/schema.ts` → 需要時遞增 `schemaVersion` 並在 `src/core/migrate.ts` 加入遷移 → `npm run schema` → 補測試。單元測試會檢查 `content/schema/` 是否同步。

## 擴充點

- **知識家族**：`src/core/families.ts` 是閱讀層次、預設書架、不翻譯欄位與是否有結構化欄位的唯一來源；`structured: true` 的家族要在 `src/studio/FamilyFields.tsx` 補表單、在 `src/reader/FamilyCard.tsx` 補資料卡，缺少時型別檢查會失敗。不要在頁面裡用 `isHistory`、`isTraffic`、`isLandmark` 判斷共通行為。表單用 `src/studio/metadata.tsx` 的 `metaFields`。
- **備份與匯出**：還原的差異只由 `src/data/restore-plan.ts` 的 `planRestore` 計算，預覽與寫入共用，不要另外判斷；個人資料的合併規則在 `src/core/merge-user-data.ts`，伺服器共用。未備份提醒的條件在 `src/data/backup-reminder.ts`。匯出成專案目錄在 `src/data/repo-export.ts`。
- **館與跨館連結**：`src/links/halls.ts` 是每個家族屬於哪一館、點選後到哪個網址的唯一來源，搜尋與跨館連結共用。國家與地點的對應只由 `src/links/engine.ts` 的 `CrossIndex` 計算（館藏改變時才重建、查詢有快取），面板放 `<CrossLinks>` 即可，不要在頁面裡自行掃描書籍。歷史條目依座標與三國以內的小地區歸類，不把大地區的條目掛到每一國。內文提及由 `knowledge.mentions()` 查詢，容易誤判的詞加在 `src/search/mentions.ts`。
- **全站搜尋**：排序在 `src/search/engine.ts`，分組在 `src/search/groups.ts`。新的 metadata 名稱欄位要能被搜尋時，加進 `NAME_FIELDS`。
- **前往地圖上的目標**：連結附上 `LOCATE` 狀態，地圖頁用 `useLocate()`（`src/app/url.ts`）定位；頁面自己改寫網址時不附，避免使用者正在看的位置跳走。
- **內建資料產生器**：讀檔、錯誤回報與書籍外殼共用 `build/generator.ts`（`openSource`、`toEntry`）。內容有錯時記錄並略過，不可丟出例外。
- **網址狀態**：查詢參數一律用 `useUrlState()`（`src/app/url.ts`），不要直接呼叫 `setParams`；內容存在網址的文字框用 `UrlInput`（`src/app/UrlInput.tsx`），直接以網址當值會讓注音輸入重複；新值取決於舊值時傳入函式。博物館與平行歷史是把本機狀態延後寫入網址，另外處理。
- **地圖頁**：用 `src/history/MapFrame.tsx` 的 `MapFrame`、`MapPanel`、`PanelBelow`，載入、縮放按鈕與面板都在裡面。移動地圖直接呼叫 `fit`，不需要等待或計時。博物館選到什麼由 `src/history/selection.ts` 決定。
- **建築**：`models.tsx` 加模型，`buildings.ts` 加一筆。footprint 不可重疊，深度排序依賴它。
- **地圖插圖**：書中的 `map-figure` 區塊（`src/markdown/MapFigures.tsx`），投影公式在 `src/markdown/projections.ts`；底圖與博物館共用 `fetchBase()`，不另存一份。
- **折線圖**：書中的 `line-chart` 區塊，格式在 `src/markdown/line-chart.ts`。線的顏色只用 `--series-1` 到 `--series-3`，已通過色覺辨識檢查，不要換成其他主題色。
- **館藏**：`content/collections/<id>.json`。`domain`（英文版在 `<id>.en.json`）相同的館藏會自動收成一大類，例如「電腦科學」；分組邏輯在 `src/library/domains.ts`。
- **動畫**：`src/viz/plugins/<id>.ts` 以 `definePlugin` 匯出，會自動載入；書籍以 `visualization: {pluginId, chapterId}` 引用。演算法必須真的執行並用 recorder 留下步驟，不可寫死。新的畫面型態才需要動 `renderers/`。外掛共用的工具放 `src/viz/shared.ts`（不可放在 `plugins/`，否則會被當成外掛），新外掛要加進 `tests/unit/viz-plugins.test.ts` 並對照參考實作。
- **貓咪學院**：`src/cats/`。知識只來自館藏書籍，不另存一份；每日推薦與冷知識由 `facts.ts` 從 `evidence` 取得。
- **導覽貓**：改 `src/cats/mascots.ts` 的名字、個性、台詞與 `look`，學院與校園共用同一份設定。
- **遺傳規則**：`src/cats/genetics.ts` 是唯一來源，模擬器、外觀產生器與示範外掛都由它推得；修改後補 `cat-genetics.test.ts`。
- **貓咪插圖**：書中的 `cat-figure` 區塊（`src/markdown/CatFigures.tsx`），外觀只能用 `FIGURE_LOOKS` 白名單；新增外觀加在 `src/cats/look.ts`，不要改 `LOOKS`（會改變既有封面）。
- **世界歷史博物館**：`src/history/`。歷史資料就是書，時間與空間放在 `metadata`（`src/core/history.ts` 定義格式）；內建資料寫在 `content/history/*.yaml`，由 `build/history-content.ts` 產生中英文書籍，格式見 `CONTENT_GUIDE.md`「歷史資料」。時間查詢一律經過 `engine.ts` 的 `HistoryIndex`。較長的內文寫在 `details.yaml`，用 `src` 引用 `sources.yaml` 登記的文獻；只登記實際讀過的，只讀摘要要標 `read: abstract`。
- **歷史路線**：主線在 `metadata.path`、支線在 `branches`。線段一律用 `routeLines()`（`src/core/history.ts`）取得，它會在換日線切開；投影、點選與標籤位置在 `src/history/routes.ts`，每條路線只算一次，不要在重畫時重算。改預設圖層時遞增 `MuseumPage.tsx` 偏好設定的 `v`。
- **歷史疆界**：`scripts/history/` 離線產生 `public/history/`（流程：`download` → `build-boundaries` → `build-names` → `build-base` → `relief.py`；下載快取在 `.geo-cache/`）。疆界只能是有來源的年份版本，不得內插，也不得用現代國界代替。載入策略在 `src/history/boundaries.ts`，解碼在 Worker（`boundary-worker.ts`，不支援時由 `decoder.ts` 在主執行緒執行同一段）；Worker 會用到的程式只能依賴 `shape.ts` 這類不碰頁面環境的模組，檔名以 `-worker.ts` 結尾才會列入離線外殼。
- **知識地圖圖層**：`src/atlas/layers.ts` 的 `ATLAS_LAYERS`。主題式圖層提供主題、圖例、面板與比較設定，地圖本身（`src/history/MapCanvas.tsx`）共用，歷史專用的內容放在 `history` 屬性。
- **交通資料**：也是書，欄位在 `metadata`（`src/core/traffic.ts`）；內建資料寫在 `content/traffic/`，由 `build/traffic-content.ts` 產生中英文書籍，格式見 `CONTENT_GUIDE.md`「交通資料」。查詢一律經過 `src/atlas/engine.ts` 的 `TrafficIndex`。沒有官方來源的一律 `pending`，不得猜測；各州或省不同的規則不寫成全國規則。鐵道與海運放在國家檔案的 `rail`、`maritime`，查證狀態逐項以 `isVerified()` 判斷，不沿用整份檔案的狀態；火車與汽車方向是否相反只由 `TrafficIndex.railOpposite()` 比對，不另存。沒有官方來源的主題值以 `pending` 回傳，地圖會畫成淡色。
- **世界景觀**：也是書（類型 `landmark`），欄位在 `metadata`（`src/core/landmark.ts`）；內建資料寫在 `content/landmarks/`，由 `build/landmark-content.ts` 產生中英文書籍，格式見 `CONTENT_GUIDE.md`「景觀景點」。修改後執行 `node scripts/landmarks/verify.mjs`。類型的顏色與圖示只在 `KIND_INFO`，頁面一律用 `KindMark`（`src/atlas/KindMark.tsx`）畫。新增類型時一併補書架（`content/collections/world-landmarks*.json`）、封面圖樣與 `KIND_TAG`。照片在 `scripts/landmarks/photo-picks.json` 選，由 `photos.mjs` 下載並記錄授權；只用確認過地點的自由授權照片。地圖在 `src/atlas/LandmarksPage.tsx`；其他圖層要在地圖上放標記時，提供符合 `MapItem`（`src/history/markers.ts`）的資料與 `pin`（`glyph` 選填，會畫成帶圖示的方塊）。
- **Commons 下載**：腳本共用 `scripts/lib/commons.ts`（重試、檔案資訊、授權判斷）；下載間隔由各腳本決定，不要調快。
- **標誌圖檔**：只能由 `scripts/traffic/download.mjs` 下載到 `public/traffic/signs/`，並在 `assets.json` 留下作者與授權；自繪的圖一律標示「示意圖」。不要調快下載間隔。
- **測驗題**：`src/atlas/quiz.ts` 由已查證的資料自動出題；作答紀錄存在使用者資料的 `quiz`。
- **知識小測驗**：`src/quiz/`。題庫與抽題在 `decks.ts`，新題型加進 `DECKS` 並使用新的代碼前綴；代碼一旦使用就不可更改，錯題集靠它找回題目。配對題以 `groups` 避免同一組出現兩個合理答案。疆界題只用資料集原有的年份版本。
- **離線可讀的內容**：書籍新增圖片欄位或延後載入的元件時，在 `src/reader/keep-book.ts` 一併保存。
- **應用程式圖示**：由 `public/favicon.svg` 產生，修改後執行 `node scripts/pwa/icons.mjs`。
- **Linux 核心書籍**：`linux-*` 固定在 v7.4（`linux-cfs` 為 v6.5），連結與摘錄必須能以 `scripts/linux/verify-source.mjs` 對照原始碼，格式見 `CONTENT_GUIDE.md`「Linux 核心原始碼」。
- **互動實驗室**：`/laboratory` 自動列出所有動畫外掛，依使用它的書所在的館藏與書架分類（`src/viz/catalog.ts`，以書的第一個 `categoryIds` 為準），不另外維護分類。
- **封面圖樣**：`src/covers/generate.ts` 的 `MOTIFS`，只能使用傳入的亂數，結果必須固定。

## 完成前

`npm run check`，再執行 `npm run e2e`。同一專案已有 `vite preview` 在執行時，e2e 的伺服器無法啟動，請先關閉。`tests/e2e` 中檔名含 `mobile` 的測試以手機環境執行。e2e 預設封鎖 Service Worker（否則 `page.route` 攔不到請求），離線功能在 `pwa.spec.ts` 測試。
