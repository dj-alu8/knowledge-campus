---
id: file-system
slug: file-system
title: "檔案系統"
englishTitle: "File Systems"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/file-system]
tags: ["inode","目錄","日誌","區塊"]
difficulty: intermediate
summary: "用 inode 記錄檔案在哪些區塊，用目錄把名字對應到 inode，並用日誌確保突然斷電後仍然一致。"
coreIdea: "磁碟只認得編號的區塊；檔案系統負責把它變成有名字、有層次的檔案。"
cover: { motif: structure, palette: mustard }
metadata:
  constraints: ["日誌通常只保證結構一致，不保證最後寫入的內容都在","大量小檔案會浪費空間並降低速度"]
  applications: ["個人電腦與手機儲存","資料庫與日誌的底層","網路檔案共享"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: system-call, note: "open、read、write 是使用它的方式" }
  - { type: related, targetId: b-tree, note: "許多檔案系統以 B 樹家族索引目錄與區塊" }
  - { type: related, targetId: page-replacement, note: "常用的區塊留在記憶體中快取" }
  - { type: related, targetId: virtual-memory, note: "檔案可以直接對應到記憶體" }
  - { type: used-by, targetId: linux-vfs, note: "Linux 讓所有檔案系統共用一套介面" }
  - { type: used-by, targetId: linux-page-cache, note: "讀過的檔案內容留在記憶體中" }
references:
  - { title: "A Fast File System for UNIX", authors: "Marshall K. McKusick, William N. Joy, Samuel J. Leffler, Robert S. Fabry", year: 1984, source: "ACM Transactions on Computer Systems 2(3), 181–197", url: "https://doi.org/10.1145/989.990", verified: true }
  - { title: "The Design and Implementation of a Log-Structured File System", authors: "Mendel Rosenblum, John K. Ousterhout", year: 1992, source: "ACM Transactions on Computer Systems 10(1), 26–52", url: "https://doi.org/10.1145/146941.146943", verified: true }
  - { title: "The UNIX Time-Sharing System", authors: "Dennis M. Ritchie, Ken Thompson", year: 1974, source: "Communications of the ACM 17(7), 365–375", url: "https://doi.org/10.1145/361011.361061", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

硬碟或 SSD 對外提供的只是一長排編號的**區塊**，例如每塊 4 KB。檔案系統在上面建立三件事：

- **檔案**：一串位元組，不管實際分散在哪些區塊。
- **目錄**：把名字對應到檔案，可以一層包一層。
- **屬性**：大小、擁有者、權限、時間。

## 關鍵：inode

UNIX 風格的檔案系統把一個檔案的所有資訊（**除了名字**）放在 **inode**，包含它使用的區塊編號。名字放在目錄裡：

```mermaid
flowchart LR
  D["目錄 /home<br/>a.txt → 27"] --> I["inode 27<br/>大小、權限、時間"]
  I --> B1["區塊 501"]
  I --> B2["區塊 88"]
  I --> B3["區塊 502"]
```

所以同一個 inode 可以有兩個名字，這就是**硬連結**。

# 建立直覺 {#intuition level=2}

## 生活化比喻

倉庫裡有一萬個編號的箱子。櫃台有兩種簿子：

- **名冊**（目錄）：「旅行照片」→ 卡片 27 號。
- **卡片**（inode）：27 號 → 放在箱子 501、88、502。

找東西時先查名冊，再看卡片，最後去開箱子。改名只要改名冊，箱子完全不用動。

## 刪除檔案時，資料真的不見了嗎？

通常只是把名冊上的那一行刪掉，並把箱子標記為「可以重複使用」。內容要等到有新東西放進去才會被蓋掉，這也是檔案有時能救回來的原因。

# 運作原理 {#how-it-works level=3}

## 讀取 /home/a.txt 的過程

1. 根目錄的 inode 編號是固定的。讀它，找到根目錄的資料區塊。
2. 讀該區塊，找到 `home` → inode 11。
3. 讀 inode 11，找到它的資料區塊。
4. 讀該區塊，找到 `a.txt` → inode 27。
5. 讀 inode 27，得知檔案的區塊。
6. 讀檔案內容。

第一次大約需要 6 次讀取。之後這些區塊會留在記憶體快取，幾乎不必再碰磁碟。

## 小檔案與大檔案兼顧

傳統的 inode 有 12 個直接指標，另有一個單層、一個雙層與一個三層的間接指標。區塊 4 KB、指標 4 位元組時，一個區塊放得下 1024 個指標：

| 方式 | 可定位的大小 |
| --- | --- |
| 12 個直接 | 48 KB |
| 單層間接 | 再加 4 MB |
| 雙層間接 | 再加 4 GB |
| 三層間接 | 再加 4 TB |

小檔案一步到位，大檔案才付出多查幾層的代價。較新的檔案系統多改用 **extent**，以「從第 500 塊起連續 200 塊」一筆記錄取代 200 個指標。

# 深入分析 {#deep-dive level=4}

## 斷電怎麼辦？

在檔案尾端加一塊資料，至少要寫三個地方：資料區塊、inode、空閒區塊的紀錄。磁碟一次只能完成一個，中途斷電就會不一致：

| 只完成 | 後果 |
| --- | --- |
| 資料 | 沒人知道它存在，等於沒寫 |
| inode | 指向含有舊垃圾內容的區塊 |
| 空閒紀錄 | 這塊永遠沒人用，空間洩漏 |

## 日誌

先把「打算做什麼」寫進一塊專用區域，加上完成標記，**之後**才修改真正的位置。重新開機時：

- 有完成標記：重做一次，結果相同。
- 沒有完成標記：當作沒發生過。

為了減少寫入量，許多系統預設只把 inode 與目錄等中繼資料寫進日誌，檔案內容本身不寫兩次。

## 位置很重要

傳統硬碟移動磁頭要好幾毫秒，連續讀取則快得多。1984 年的 Fast File System 把同一個目錄的檔案與它們的 inode 放在鄰近的磁柱群，並加大區塊，大幅提升了效能。

1992 年的日誌結構檔案系統走得更遠：所有寫入一律接在尾端，把隨機寫入變成連續寫入，代價是要定期清理舊資料留下的空洞。

# 程式實作 {#implementation level=5}

## 迷你檔案系統

以物件模擬 inode，並計算讀取一個路徑要碰幾次磁碟：

```python
def read_path(inodes, path):
    """inode 2 是根目錄。回傳 (內容, 讀取次數)，找不到則內容為 None"""
    number, reads = 2, 0
    for name in path.strip('/').split('/'):
        reads += 2                    # 目錄的 inode 與它的資料區塊
        entries = inodes[number]
        if not isinstance(entries, dict) or name not in entries:
            return None, reads
        number = entries[name]
    return inodes[number], reads + 2  # 檔案的 inode 與內容

def pointer_level(block, direct=12, per_block=1024):
    """第 block 個區塊要經過幾層間接指標"""
    if block < direct:
        return 0
    block -= direct
    for level in (1, 2, 3):
        if block < per_block ** level:
            return level
        block -= per_block ** level
    raise ValueError('檔案太大')
```

```javascript
// inode 2 是根目錄。回傳 [內容, 讀取次數]，找不到則內容為 null
function readPath(inodes, path) {
  let number = 2
  let reads = 0
  for (const name of path.split('/').filter(Boolean)) {
    reads += 2                        // 目錄的 inode 與它的資料區塊
    const entries = inodes[number]
    if (typeof entries !== 'object' || !Object.hasOwn(entries, name)) return [null, reads]
    number = entries[name]
  }
  return [inodes[number], reads + 2]  // 檔案的 inode 與內容
}

// 第 block 個區塊要經過幾層間接指標
function pointerLevel(block, direct = 12, perBlock = 1024) {
  if (block < direct) return 0
  block -= direct
  for (let level = 1; level <= 3; level++) {
    if (block < perBlock ** level) return level
    block -= perBlock ** level
  }
  throw new RangeError('檔案太大')
}
```

`pointer_level` 回傳第幾個區塊需要經過幾層間接指標。

## 常見錯誤

1. **以為 `write` 成功就代表已寫入磁碟。** 資料可能還在記憶體，需要 `fsync` 才能確保。
2. **直接覆寫重要檔案。** 寫到一半斷電就毀了。先寫到暫存檔、`fsync`，再改名取代，因為改名在同一檔案系統內是不可分割的。
3. **把百萬個小檔案放進同一個目錄。** 許多工具與系統會明顯變慢。

# 延伸學習 {#beyond level=6}

## 比較設計方向

| 設計 | 想法 | 代價 |
| --- | --- | --- |
| 就地更新加日誌 | 位置固定，先記錄再修改 | 中繼資料寫兩次 |
| 寫入時複製 | 永遠寫到新位置，最後切換指標 | 容易分散，需要整理 |
| 日誌結構 | 所有寫入接在尾端 | 需要清理舊區段 |

寫入時複製讓**快照**幾乎免費：保留舊的指標，就保留了整個過去的樣子。

## 接下來可以讀什麼？

- [[b-tree|B 樹]]：為區塊儲存設計的索引。
- [[system-call|系統呼叫]]：程式如何要求開啟檔案。
- [[page-replacement|頁面置換]]：快取滿了要丟掉哪一塊。
