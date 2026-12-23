---
id: linux-vfs
slug: linux-vfs
title: "Linux：虛擬檔案系統與路徑查找"
englishTitle: "Linux: The Virtual File System and Path Lookup"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-io]
tags: ["Linux","VFS","dentry","inode","路徑查找"]
difficulty: intermediate
summary: "讀 v7.4 的 fs/：open 如何把路徑變成檔案，read 又如何走到真正的檔案系統，以及目錄項快取為什麼能讓大部分查找不碰磁碟。"
coreIdea: "所有檔案系統填同一組函式指標；路徑則一段一段查，先試不上鎖的快速走法。"
cover: { motif: structure, palette: plum }
metadata:
  constraints: ["快速走法失敗時必須重來","單一路徑中的符號連結總數有上限（40）"]
  applications: ["理解 open 與 read 的路徑","procfs、sysfs 等虛擬檔案系統","排查權限與掛載問題"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: file-system, note: "目錄、inode 與區塊的概念" }
  - { type: prerequisite, targetId: linux-system-call, note: "read 與 open 如何進入核心" }
  - { type: used-by, targetId: linux-page-cache, note: "一般檔案的 read_iter 由分頁快取完成" }
  - { type: related, targetId: linux-rcu, note: "快速走法全程以 RCU 保護" }
  - { type: related, targetId: linux-namespaces, note: "每個行程看到的掛載點可以不同" }
  - { type: related, targetId: hash-table, note: "目錄項快取是一個大型雜湊表" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Overview of the Linux Virtual File System", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/filesystems/vfs.html", verified: true }
  - { title: "Pathname lookup", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/filesystems/path-lookup.html", verified: true }
  - { title: "The UNIX Time-Sharing System", authors: "Dennis M. Ritchie, Ken Thompson", year: 1974, source: "Communications of the ACM 17(7), 365–375", url: "https://doi.org/10.1145/361011.361061", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

`read(fd, …)` 可以讀 ext4 上的檔案、管線、網路連線，或 `/proc` 中憑空產生的內容。讓它們看起來都一樣的，就是**虛擬檔案系統**（VFS）。

## 四個主角

| 結構 | 代表 | 例子 |
| --- | --- | --- |
| [`super_block`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs/super_types.h#L142) | 一個已掛載的檔案系統 | 掛在 `/` 的 ext4 |
| [`inode`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L765) | 一個檔案本身：大小、權限、資料位置 | 第 131 號 inode |
| [`dentry`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/dcache.h#L93) | 目錄中的一個名字，指向 inode | `etc` |
| [`file`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L1260) | 一次開啟：目前位置、模式 | 檔案描述子 3 |

同一個檔案可以有多個名字（硬連結），也可以被開啟很多次，每次有自己的讀寫位置。所以名字、檔案、開啟狀態必須分開。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像不同國家的插座。VFS 是統一規格的插孔，每種檔案系統是轉接頭：裡面的接線各不相同，外面看起來都一樣。

找路徑則像照地址找人：先到「中華民國」，問「台北市在哪裡」，到了再問「中正區在哪裡」。每一步都要確認你有權進入。

## 目錄項快取

如果每一步都要讀磁碟，開一個檔案就得等好幾次。核心把查過的名字放進**目錄項快取**（dcache）。它是一個大型雜湊表，用「上層目錄 + 名字」當作鍵。

找不到的名字也會記住，稱為**負向目錄項**。編譯器常在十幾個目錄中尋找同一個標頭檔，有了它，第二次就不必再問磁碟。

# 運作原理 {#how-it-works level=3}

## 開啟：路徑變成檔案

[`do_file_open`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L5046) 的三次嘗試是整個設計的縮影：

```c
/* fs/namei.c:5046 · Linux v7.4 · GPL-2.0 */
	filp = path_openat(&nd, op, flags | LOOKUP_RCU);
	if (unlikely(filp == ERR_PTR(-ECHILD)))
		filp = path_openat(&nd, op, flags);
	if (unlikely(filp == ERR_PTR(-ESTALE)))
		filp = path_openat(&nd, op, flags | LOOKUP_REVAL);
```

1. **RCU 走法**：全程不上鎖、不改任何計數。
2. 途中發現有人改了東西，回傳 `-ECHILD` → 改用**參考計數走法**重來。
3. 網路檔案系統的資料過期，回傳 `-ESTALE` → 強制重新驗證，再來一次。

每次嘗試都由 [`link_path_walk`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L2589) 逐段處理：檢查目錄的權限、計算名字的雜湊值、再交給 [`walk_component`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L2276)：

- 先問快取（[`lookup_fast`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L1854)）。
- 沒有才呼叫檔案系統的 `lookup`（[`lookup_slow`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L1940)）。
- 遇到掛載點就跨過去；遇到符號連結就把它的內容接著走。

## 讀取：找到對的函式

[`vfs_read`](https://elixir.bootlin.com/linux/v7.4/source/fs/read_write.c#L534) 檢查權限與範圍後，由函式指標決定去向：

```c
/* fs/read_write.c:534 · Linux v7.4 · GPL-2.0 */
	if (file->f_op->read)
		ret = file->f_op->read(file, buf, count, pos);
	else if (file->f_op->read_iter)
		ret = new_sync_read(file, buf, count, pos);
	else
		ret = -EINVAL;
```

ext4 在 [`ext4_file_operations`](https://elixir.bootlin.com/linux/v7.4/source/fs/ext4/file.c#L1060) 填入自己的函式。一般檔案多半最後進入[[linux-page-cache|分頁快取]]。

# 深入分析 {#deep-dive level=4}

## 為什麼要有不上鎖的走法？

每個行程開檔案都會經過 `/`。若每次都把它的參考計數加一再減一，所有處理器就會搶同一條快取線，核心越多越慢。

RCU 走法完全不寫入共用資料。它如何確認讀到的內容沒有中途改變？每個 dentry 有一個**序號** `d_seq`：

1. 讀之前記下序號。
2. 讀取名字、上層與 inode。
3. 再看一次序號；不同就代表有人改過，放棄並重來。

`lookup_fast` 中的 `read_seqcount_retry` 就是第 3 步。改名與刪除會改變序號，但這類操作遠少於查找，所以幾乎總是一次成功。

## 正確性：不會走到不存在的路徑

若在走訪途中有人把目錄搬走，序號檢查會讓整次查找作廢，而不是回傳「一半舊、一半新」的結果。走到終點時，[`try_to_unlazy`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L946) 會取得真正的參考計數，並再驗證一次，之後才能離開 RCU 區段。

## 成本

設路徑有 $k$ 段。全部在快取中時需要 $k$ 次期望 $O(1)$ 的雜湊查詢，另加讀過路徑字元的時間；沒有快取時，每段可能要讀一次以上的磁碟。

## 執行檔、裝置與虛擬檔案

- `/proc` 沒有磁碟內容，讀取時才由函式產生。
- 開啟裝置節點時，核心依裝置編號換成驅動程式的 `file_operations`。
- overlayfs 把多個目錄疊成一個，容器映像檔就靠它。

# 程式實作 {#implementation level=5}

## 模擬路徑查找

目錄是字典，字串代表符號連結。回傳結果與實際問磁碟的次數；`cache` 可以跨次使用：

```python
MAXSYMLINKS = 40

def lookup(root, path, cache):
    """回傳 [結果, 問磁碟的次數]"""
    here, todo, links, disk = ("",), path.split("/")[::-1], 0, 0
    node = {(): None}
    def get(full):
        nonlocal disk
        if full not in cache:                    # lookup_slow
            disk += 1
            d = root
            for name in full[1:]:
                d = d.get(name) if isinstance(d, dict) else None
            cache[full] = d                      # 找不到也記住：負向目錄項
        return cache[full]
    cache.setdefault(("",), root)
    while todo:
        name = todo.pop()
        if name in ("", "."):
            continue
        if name == "..":
            here = here[:-1] or ("",)
            continue
        if not isinstance(cache[here], dict):
            return ["ENOTDIR", disk]
        found = get(here + (name,))
        if found is None:
            return ["ENOENT", disk]
        if isinstance(found, str):               # 符號連結：接著走它的內容
            links += 1
            if links > MAXSYMLINKS:
                return ["ELOOP", disk]
            if found.startswith("/"):
                here = ("",)
            todo += found.split("/")[::-1]
        else:
            here += (name,)
    return ["/".join(here) or "/", disk]
```

```javascript
const MAXSYMLINKS = 40

// 回傳 [結果, 問磁碟的次數]
function lookup(root, path, cache) {
  let here = [], links = 0, disk = 0
  const todo = path.split('/').reverse()
  const key = (parts) => '/' + parts.join('/')
  const get = (full) => {
    if (!cache.has(key(full))) {                 // lookup_slow
      disk++
      let d = root
      for (const name of full) d = d && typeof d === 'object' && Object.hasOwn(d, name) ? d[name] : null
      cache.set(key(full), d)                    // 找不到也記住：負向目錄項
    }
    return cache.get(key(full))
  }
  cache.set('/', root)
  while (todo.length) {
    const name = todo.pop()
    if (name === '' || name === '.') continue
    if (name === '..') { here = here.slice(0, -1); continue }
    if (typeof cache.get(key(here)) !== 'object') return ['ENOTDIR', disk]
    const found = get([...here, name])
    if (found === null) return ['ENOENT', disk]
    if (typeof found === 'string') {             // 符號連結：接著走它的內容
      if (++links > MAXSYMLINKS) return ['ELOOP', disk]
      if (found.startsWith('/')) here = []
      todo.push(...found.split('/').reverse())
    } else {
      here = [...here, name]
    }
  }
  return [key(here), disk]
}
```

第二次查同一條路徑時，磁碟查詢為 0 次。

## 常見錯誤

1. **先用 `access()` 檢查再 `open()`。** 兩次查找之間路徑可能被換掉。應該直接開啟並處理錯誤。
2. **以為刪除檔案就會立刻釋放空間。** 只要還有人開著，inode 就繼續存在。
3. **忽略 `close()` 與 `fsync()` 的錯誤。** 寫入錯誤可能到這時才回報。

# 延伸學習 {#beyond level=6}

## 觀察

- `/proc/<pid>/fd`：一個行程開啟的所有檔案。
- `strace -e trace=file 程式`：每一次路徑查找。
- `/proc/sys/fs/dentry-state`：目錄項快取的數量。

## 接下來可以讀什麼？

- `read_iter` 之後：[[linux-page-cache|分頁快取與預讀]]。
- 讓每個容器看到不同的 `/`：[[linux-namespaces|命名空間]]。
