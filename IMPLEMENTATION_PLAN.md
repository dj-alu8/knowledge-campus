# 實作進度

最後更新：2026-12-20

## 階段

- [x] **1 基礎**：三層架構、Zod schema 與遷移、repository 介面、校園佈局、Building Registry、視覺基礎
- [x] **2 圖書館**：館藏／書架／書籍、三種檢視、閱讀器六層漸進式揭露、SVG 封面、全站搜尋
- [x] **3 內容工作室與書房**：五種建立方式、Markdown 編輯與即時預覽、自動儲存草稿、章節排序、標籤、回收桶、匯入匯出、備份還原、個人書房
- [x] **4 動畫引擎**：外掛、步驟記錄、播放控制、渲染器分離；Binary Search、Quick Sort、Dijkstra
- [x] **5 內容**：21 本書、關聯、AI 協作文件、內容驗證
- [x] **6 收尾**：日夜校園、手機版、減少動態、單元與端對端測試、GitHub Pages 流程
- [x] **7 中英切換**：整個介面、動畫說明、21 本書與 8 個館藏；缺少英文版時顯示中文並註明

## 驗收對照

| # | 條件 | 驗證方式 |
| --- | --- | --- |
| 1 | 校園點擊進入圖書館 | `acceptance.spec.ts` 1 |
| 2–5 | 建立館藏、新增書籍、上架與搜尋、重新整理後仍在 | `acceptance.spec.ts` 2–5 |
| 6 | 編輯 Markdown 並即時預覽 | `acceptance.spec.ts` 6 |
| 7–8 | 收藏、筆記、進度；備份與還原 | `acceptance.spec.ts` 7–8、`repository.test.ts` |
| 9 | 以內容檔擴充內建館藏 | 2026-12-20 以臨時書籍手動驗證後移除；無常駐測試 |
| 10 | 三個演算法動畫 | `acceptance.spec.ts` 10、`viz.test.ts` |
| 11 | 桌面與手機 | `mobile.spec.ts`（Chrome 模擬 Pixel 7，未在實機測試） |
| — | 中英切換、重新整理後保留、未儲存文字受保護 | `language.spec.ts`、`mobile.spec.ts` 11b、`i18n.test.ts` |
| 12 | 建置、型別、單元測試 | `npm run check` |

## 已知限制

- 資料只在單一瀏覽器，跨裝置需手動備份與還原。
- 只在 Chrome 測試過，Safari 與 Firefox 尚未驗證。
- 部署流程已在 GitHub 上成功執行，推送到 `main` 會自動發布到 GitHub Pages。
- 部分參考資料為「待確認」（Heapsort 原始論文、CLRS、TAOCP、Ford 1956、Jarník 1930），查證後再改為 `verified: true`。
- 演算法以外的七個館藏目前只有書架，沒有內建書籍。
- 使用者改寫內建書籍後，中英文介面都顯示同一份改寫版本。
- 英文版由 AI 翻譯，程式碼與結構已自動檢查，文意未經母語者校閱。

## 待辦

- [ ] 查證上述待確認的參考資料
- [ ] 演算法實驗室：沿用 `src/viz` 引擎，自由切換演算法與比較輸入
- [ ] 知識花園：以關聯資料呈現知識圖譜
- [ ] 挑戰競技場、演講廳、研究中心
- [ ] 更多書籍：Topological Sort、A*、Segment Tree、LIS
- [ ] 為 Merge Sort、BFS、DFS 加入動畫
