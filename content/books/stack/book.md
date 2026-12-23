---
id: stack
slug: stack
title: "堆疊"
englishTitle: "Stack"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/linear]
tags: ["後進先出","呼叫堆疊","括號配對"]
difficulty: beginner
summary: "只能從同一端放入與取出的容器。函式呼叫、復原功能與括號檢查都靠它記住還沒完成的事。"
coreIdea: "最後放進去的最先拿出來，因此適合處理「做到一半，先去做別的，再回來」。"
cover: { motif: structure, palette: terracotta }
metadata:
  timeComplexity: { best: "O(1)", average: "O(1)", worst: "O(1)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "指 push、pop 與 peek；以動態陣列實作時 push 為均攤 O(1)。"
  constraints: ["只能存取最上面的元素","搜尋其他元素需要逐一取出"]
  applications: ["函式呼叫與返回","編輯器的復原","運算式求值","深度優先搜尋"]
  implementations: [python, javascript]
relationships:
  - { type: related, targetId: recursion, note: "遞迴就是由系統替你維護的堆疊" }
  - { type: used-by, targetId: dfs, note: "用堆疊取代遞迴呼叫" }
  - { type: alternative, targetId: queue, note: "先進先出，處理順序相反" }
  - { type: derived-from, targetId: dynamic-array, note: "只使用尾端的動態陣列" }
references:
  - { title: "Recursive Programming", authors: "Edsger W. Dijkstra", year: 1960, source: "Numerische Mathematik 2(1), 312–318", url: "https://doi.org/10.1007/BF01386232", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

堆疊只有一個開口。放入（push）與取出（pop）都在最上面，所以**後進先出**（LIFO）。

## 簡單範例

依序 push 1、2、3，再 pop 一次：

```diagram-array
1 2 *3* | 右邊是頂端，剛放入 3
1 2 ~3~ | pop 取出最後放入的 3
1 *2* | 現在頂端是 2
```

## 解決什麼問題？

凡是「還沒做完，先處理裡面那一層」的工作都有同樣的形狀。檢查 `{[()]}` 時，最後打開的括號必須最先關上，正好就是堆疊的順序。

## 複雜度摘要

push、pop、peek 都是 $O(1)$，空間 $O(n)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

一疊盤子，洗好的放最上面，要用時也從最上面拿。你讀書時查一個詞，解釋裡又有不懂的詞，於是再查一次。看懂最裡面的之後，才一層一層回到原本的句子。

## 為什麼限制反而有用？

堆疊能做的事比陣列少，但這項限制帶來一個保證：取出來的永遠是**最近一件未完成的事**。程式不必自己記錄「剛才做到哪裡」，順序由結構保證。

# 運作原理 {#how-it-works level=3}

## 括號配對

由左到右讀取：

1. 遇到左括號就 push。
2. 遇到右括號時，若堆疊為空或頂端不是對應的左括號，就不合法。
3. 讀完後堆疊必須是空的。

檢查 `{[()]}`：

| 讀到 | 動作 | 堆疊（右邊是頂端） |
| :-: | --- | --- |
| `{` | push | `{` |
| `[` | push | `{ [` |
| `(` | push | `{ [ (` |
| `)` | 與 `(` 配對，pop | `{ [` |
| `]` | 與 `[` 配對，pop | `{` |
| `}` | 與 `{` 配對，pop | （空）→ 合法 |

## 後序運算式

`3 4 + 2 *` 表示 $(3 + 4) \times 2$。遇到數字就 push，遇到運算子就 pop 兩個、計算後再 push，最後剩下的就是答案 14。這種寫法完全不需要括號。

# 深入分析 {#deep-dive level=4}

## 括號檢查為什麼正確？

**不變量**：讀完任一前綴後，堆疊由下到上正好是「已打開但尚未關閉」的括號，依打開順序排列。

- 左括號加入一個未關閉的括號，不變量成立。
- 右括號只能關閉最近打開的那一個，也就是頂端；若種類不符，不可能有合法的配對。
- 讀完時堆疊為空，等於沒有未關閉的括號。

每個字元最多 push 一次、pop 一次，時間 $O(n)$。

## 呼叫堆疊

每次呼叫函式，系統會放上一個**堆疊框**，記錄參數、區域變數與返回位置，函式結束時移除。[[recursion|遞迴]]太深會用完這塊空間，稱為堆疊溢位。改用自己的堆疊，資料就移到通常大得多的堆積記憶體。

## 單調堆疊

若規定堆疊內的值必須遞減，新元素進來前先 pop 掉較小的，就能在總時間 $O(n)$ 內替每個元素找到「右邊第一個更大的值」。看似有兩層迴圈，但每個元素只會被 pop 一次。

# 程式實作 {#implementation level=5}

## 括號檢查與右側第一個更大值

```python
def is_balanced(text):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in text:
        if ch in '([{':
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack                 # 還有沒關上的括號就不合法

def next_greater(a):
    """每個元素右邊第一個更大的值；沒有則為 None"""
    out = [None] * len(a)
    stack = []                       # 還在等待答案的索引，對應的值遞減
    for i, x in enumerate(a):
        while stack and a[stack[-1]] < x:
            out[stack.pop()] = x
        stack.append(i)
    return out
```

```javascript
function isBalanced(text) {
  const pairs = { ')': '(', ']': '[', '}': '{' }
  const stack = []
  for (const ch of text) {
    if ('([{'.includes(ch)) stack.push(ch)
    else if (ch in pairs && stack.pop() !== pairs[ch]) return false   // 空堆疊 pop 得到 undefined，也會不相等
  }
  return stack.length === 0          // 還有沒關上的括號就不合法
}

// 每個元素右邊第一個更大的值；沒有則為 null
function nextGreater(a) {
  const out = new Array(a.length).fill(null)
  const stack = []                   // 還在等待答案的索引，對應的值遞減
  a.forEach((x, i) => {
    while (stack.length && a[stack[stack.length - 1]] < x) out[stack.pop()] = x
    stack.push(i)
  })
  return out
}
```

## 常見錯誤

1. **對空堆疊 pop。** 遇到右括號時要先檢查。
2. **讀完忘了檢查堆疊是否為空。** `((` 會被誤判為合法。
3. **後序運算式的運算元順序顛倒。** 先 pop 出來的是右邊的運算元。

# 延伸學習 {#beyond level=6}

## 實務應用

- 編輯器的復原與重做：兩個堆疊互相搬移。
- 瀏覽器的上一頁。
- 編譯器解析巢狀結構。
- [[dfs|深度優先搜尋]]與回溯法。

## 堆疊與佇列

| | 堆疊 | 佇列 |
| --- | --- | --- |
| 順序 | 後進先出 | 先進先出 |
| 圖的走訪 | 深度優先 | 廣度優先 |
| 適合 | 巢狀、可返回的工作 | 依序公平處理 |
