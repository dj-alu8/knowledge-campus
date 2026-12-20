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
| `npm run validate` | 檢查所有書籍與館藏 |
| `npm run check` | 內容檢查、型別檢查、單元測試與建置 |
| `npm run e2e` | 以 Chrome 執行驗收測試（先 `npm run build`） |
| `npm run schema` | 由 Zod schema 重新產生 `content/schema/` |

## 你的資料在哪裡

在網站上建立的書籍、修改、筆記、收藏與進度，**只存在目前這個瀏覽器的 IndexedDB**，不會上傳，也不會自動同步到其他裝置。清除瀏覽器資料會一併刪除它們，請定期到「內容工作室 → 備份與匯出」下載備份。

網站更新只會更換內建內容。你對內建書籍的修改以覆寫方式另外保存，不會被更新蓋掉，也隨時可以還原成原始版本。

## 新增內容

- 在網站上：內容工作室 → 新增書籍，或匯入 Markdown／JSON。
- 在專案裡：新增 `content/books/<id>/book.md`（英文版為同資料夾的 `book.en.md`），不必修改任何程式碼。格式見 [CONTENT_GUIDE.md](CONTENT_GUIDE.md)。

## 部署到 GitHub Pages

將專案推送到 GitHub 的 `main` 分支，並在 Settings → Pages 將 Source 設為 **GitHub Actions**。`.github/workflows/deploy.yml` 會在檢查全部通過後部署。網站使用相對路徑與 hash 路由，放在任何子路徑都能運作。

## 文件

- [CLAUDE.md](CLAUDE.md)：架構、不變條件與開發慣例
- [CONTENT_GUIDE.md](CONTENT_GUIDE.md)：寫書規範
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)：進度與待辦
