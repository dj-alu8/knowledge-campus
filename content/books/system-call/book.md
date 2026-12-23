---
id: system-call
slug: system-call
title: "系統呼叫與核心模式"
englishTitle: "System Calls and Kernel Mode"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/process]
tags: ["核心","使用者模式","權限"]
difficulty: beginner
summary: "處理器分成使用者模式與核心模式。系統呼叫是兩者之間受控制的入口，開檔、連線、產生行程都要經過它。"
coreIdea: "程式不能直接碰硬體，只能透過一道固定的門，請核心代勞。"
cover: { motif: gears, palette: dusk }
metadata:
  constraints: ["每次呼叫都有進出核心的成本","可用的呼叫由作業系統決定，不同系統不相容"]
  applications: ["讀寫檔案","網路連線","配置記憶體","沙箱以限制系統呼叫降低風險"]
  implementations: [python, javascript]
relationships:
  - { type: related, targetId: process-and-thread, note: "建立與結束行程都是系統呼叫" }
  - { type: used-by, targetId: file-system, note: "open、read、write 是檔案系統對外的介面" }
  - { type: related, targetId: virtual-memory, note: "記憶體保護讓程式無法直接改動核心" }
  - { type: used-by, targetId: linux-system-call, note: "在 Linux v7.4 中逐行追蹤一次呼叫" }
references:
  - { title: "The UNIX Time-Sharing System", authors: "Dennis M. Ritchie, Ken Thompson", year: 1974, source: "Communications of the ACM 17(7), 365–375", url: "https://doi.org/10.1145/361011.361061", verified: true }
  - { title: "syscalls(2) — Linux manual page", authors: "Linux man-pages project", year: 2026, source: "man7.org", url: "https://man7.org/linux/man-pages/man2/syscalls.2.html", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

處理器至少有兩種工作模式：

- **使用者模式**：一般程式在這裡執行，不能直接操作硬體，也不能讀寫別人的記憶體。
- **核心模式**：作業系統核心在這裡執行，沒有這些限制。

程式需要開檔案或傳送網路資料時，必須發出**系統呼叫**，由核心檢查之後代為完成。

```mermaid
sequenceDiagram
  participant P as 程式（使用者模式）
  participant K as 核心（核心模式）
  participant D as 磁碟
  P->>K: read(fd, buf, 100)
  K->>K: 檢查權限與參數
  K->>D: 讀取區塊
  D-->>K: 資料
  K-->>P: 複製到 buf，回傳 100
```

## 為什麼需要它？

如果每個程式都能直接寫磁碟，任何一個錯誤都可能毀掉所有檔案。把危險的能力集中在核心，再開一道有檢查的門，錯誤與惡意就被限制住了。

## 常見的系統呼叫（Linux）

| 用途 | 呼叫 |
| --- | --- |
| 檔案 | `open`、`read`、`write`、`close` |
| 行程 | `fork`、`execve`、`wait4`、`exit` |
| 記憶體 | `mmap`、`brk` |
| 網路 | `socket`、`connect`、`accept` |

# 建立直覺 {#intuition level=2}

## 生活化比喻

銀行的金庫不讓客人進去。你在櫃台填單，行員核對身分與餘額，再替你進金庫拿錢。櫃台就是系統呼叫：客人能要求的項目是固定的，每次都會檢查，而且拿不到清單以外的東西。

## 只靠「約定」不行嗎？

如果只是規定程式「不可以直接寫磁碟」，有錯誤或惡意的程式仍會這麼做。所以限制必須由**硬體**執行：在使用者模式下執行特權指令，處理器會立刻中斷它，把控制權交給核心。

# 運作原理 {#how-it-works level=3}

## 一次 read 的過程

1. 程式呼叫函式庫的 `read(fd, buf, n)`。
2. 函式庫把呼叫編號與參數放進約定的暫存器，執行一個特殊指令。
3. 處理器切換到核心模式，並跳到**核心事先設定的固定位置**。程式不能自己選擇要跳到哪裡。
4. 核心保存程式的暫存器，依編號找到對應的處理函式。
5. 核心檢查：`fd` 有效嗎？有讀取權限嗎？`buf` 真的是這個程式自己的記憶體嗎？
6. 若資料不在記憶體，就讓這個行程等待，先執行別人。
7. 資料備妥後複製到 `buf`，恢復暫存器，回到使用者模式。

## 不是只有系統呼叫會進入核心

| 原因 | 例子 | 由誰引起 |
| --- | --- | --- |
| 系統呼叫 | 開啟檔案 | 程式主動要求 |
| 例外 | 除以零、存取無效記憶體 | 程式的指令 |
| 中斷 | 計時器到期、網路封包到達 | 外部硬體 |

計時器中斷特別重要：即使程式寫成無窮迴圈，核心仍能定期拿回控制權。

# 深入分析 {#deep-dive level=4}

## 為什麼要檢查每一個參數？

核心擁有全部權限。若程式把 `buf` 指向核心自己的記憶體，而核心沒有檢查就寫入，等於程式借核心的手改掉了核心。因此參數一律視為不可信。

檢查之後還有另一個陷阱：參數若放在使用者記憶體，另一條執行緒可能在「檢查」與「使用」之間把它改掉。安全的做法是先複製到核心，再檢查那份複本。

## 代價與減少次數

一次呼叫本身通常不到一微秒，但比一般函式呼叫貴得多，因為要切換模式、保存狀態並檢查。因此：

- **緩衝**：標準函式庫的 `printf` 先累積資料，再一次 `write`。
- **一次多做一點**：讀 4096 位元組，而不是讀 4096 次、每次 1 個。
- **不進核心**：有些系統把目前時間放在唯讀的共用頁面，讀取時不需要真的呼叫。

## 微核心與單核心

單核心把檔案系統、驅動程式都放在核心模式，速度快，但任何一個驅動出錯都可能拖垮整個系統。微核心只留最少的功能，其他放在使用者模式，隔離較好，代價是元件之間要多次傳遞訊息。

# 程式實作 {#implementation level=5}

## 直接使用檔案的系統呼叫

`os.open`、`os.read` 與 Node.js 的 `openSync`、`readSync` 很接近底層的呼叫。下面以不同大小的緩衝區讀同一個檔案，計算需要呼叫幾次 `read`：

```python
import os
import tempfile

def count_reads(path, chunk):
    """回傳 (總位元組數, 呼叫 read 的次數)"""
    fd = os.open(path, os.O_RDONLY)
    total = calls = 0
    try:
        while True:
            data = os.read(fd, chunk)
            calls += 1
            if not data:             # 讀到 0 位元組代表檔案結尾
                return total, calls
            total += len(data)
    finally:
        os.close(fd)

def demo(size, chunk):
    fd, path = tempfile.mkstemp()
    os.write(fd, b'x' * size)
    os.close(fd)
    try:
        return count_reads(path, chunk)
    finally:
        os.unlink(path)
```

```javascript
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

// 回傳 [總位元組數, 呼叫 read 的次數]
function countReads(file, chunk) {
  const fd = fs.openSync(file, 'r')
  const buffer = Buffer.alloc(chunk)
  let total = 0
  let calls = 0
  try {
    for (;;) {
      const n = fs.readSync(fd, buffer, 0, chunk, null)
      calls++
      if (n === 0) return [total, calls]   // 讀到 0 位元組代表檔案結尾
      total += n
    }
  } finally {
    fs.closeSync(fd)
  }
}

function demo(size, chunk) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'read-'))
  const file = path.join(dir, 'x')
  fs.writeFileSync(file, 'x'.repeat(size))
  try {
    return countReads(file, chunk)
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
}
```

1000 位元組的檔案，每次讀 1 個要 1001 次（最後一次讀到 0 代表結束），每次讀 4096 個只要 2 次。

## 常見錯誤

1. **假設 `read` 一定會讀滿。** 它可以回傳較少的資料，必須以迴圈處理。
2. **忽略錯誤。** 呼叫可能因為權限、磁碟已滿或被訊號打斷而失敗。
3. **沒有關閉檔案描述子。** 數量有上限，用完後就開不了新檔案。

# 延伸學習 {#beyond level=6}

## 觀察真實的系統呼叫

在 Linux 上執行 `strace ls`，就能看到列出目錄這個簡單動作背後的每一次呼叫。遇到「程式卡住了」的問題，這通常是最快的線索：它在等哪一個呼叫？

## 用在安全上

既然程式與外界的一切互動都要經過系統呼叫，只要限制能用哪些呼叫，就能縮小被入侵後的損害。瀏覽器與容器都運用了這個想法。

## 接下來可以讀什麼？

- 核心如何安排誰執行：[[cpu-scheduling|CPU 排程]]。
- 記憶體保護如何做到：[[virtual-memory|虛擬記憶體]]。
- `open` 之後發生什麼事：[[file-system|檔案系統]]。
