---
id: trie
summary: "A tree whose edges stand for characters. Lookup time depends only on the length of the string, not on how many words are stored, and prefix queries come for free."
coreIdea: "Store shared beginnings only once; walking down the tree spells out the word."
tags: ["prefixes","strings","autocomplete"]
metadata:
  complexityAssumptions: "L is the length of the string and N the total number of characters stored. Finding the child for a given character is assumed to be O(1)."
  constraints: ["Many nodes and pointers, so short, unrelated strings waste space","Scattered nodes are unfriendly to the cache"]
  applications: ["Autocomplete in input methods and search boxes","Longest-prefix matching in routers","Spell checking"]
relationships:
  hash-table: { note: "Nodes often keep their children in a hash table" }
  binary-search-tree: { note: "Compares whole keys instead of one character at a time" }
  kmp: { note: "Add failure links to the same idea and you can match many patterns at once" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A trie is a tree with characters as signposts. Walking down from the root, the characters along the way form a prefix, and a mark shows where a word ends.

Storing `to`, `tea` and `ten`:

```mermaid
flowchart TD
  R(( )) -->|t| T((t))
  T -->|o| O(["to ✓"])
  T -->|e| E((te))
  E -->|a| A(["tea ✓"])
  E -->|n| N(["ten ✓"])
```

The `t` is stored once, and so is `te`.

## Why do we need it?

To list every word starting with `te`:

- A [[hash-table|hash table]] must check every word, because hashing scatters similar keys.
- A trie takes two steps to reach `te`, and the whole subtree below is the answer.

## Complexity at a glance

For a word of length $L$, insertion and lookup are both $O(L)$, whether a hundred or a million words are stored.

# Intuition {#intuition level=2}

## An everyday analogy

In a paper dictionary you open T, then find TE, then TEA. Every extra letter narrows the range. You never compare TEA with the other words one by one.

## The key turn

Most structures compare a key as a whole. But strings have internal structure: many share a beginning. Instead of storing and comparing the same beginnings repeatedly, **merge them into one path**.

# How It Works {#how-it-works level=3}

## Insertion

Start at the root. For each character, create the matching child if it does not exist, then move to it. At the end, mark the last node as the end of a word.

## Lookup

Walk down the same way. If there is no path, the word is absent. At the end, also check the mark: with only `tea` stored, `te` is a prefix but not a word.

## Autocomplete

1. Walk to the node of the prefix.
2. Traverse the subtree below it and collect every marked path.

If children are visited in alphabetical order, the results come out in dictionary order.

## Deletion

Remove the end mark, then go upward and delete nodes that have neither children nor a mark.

# Deep Dive {#deep-dive level=4}

## How it differs from a hash table

Both need $O(L)$ for a word of length $L$, because computing a hash also reads the whole string. The differences:

| | Hash table | Trie |
| --- | --- | --- |
| Looking up an absent word | Still reads the whole word | Stops at the first mismatch |
| Prefix queries | Must scan everything | Built in |
| Listing in order | Needs a separate sort | Built in |
| Memory | Smaller | Many pointers, possibly far larger |

## Space and compression

In the worst case there is one node per character, and a node is much larger than a character. Where every node on a stretch has a single child, the whole stretch can be squeezed into one edge labelled with a string. This is a **compressed trie** (radix tree). It has fewer than twice as many nodes as words, however long the words are.

## Bits as characters

Treat an IP address as a string of 0s and 1s, and a routing table becomes a binary trie. Walk down while remembering the last marked node, and you get the **longest prefix match**.

# Implementation {#implementation level=5}

## Insertion, lookup and autocomplete

```python
class Trie:
    def __init__(self):
        self._root = {}
        self._END = object()         # end mark that can never equal a character

    def add(self, word):
        node = self._root
        for ch in word:
            node = node.setdefault(ch, {})
        node[self._END] = True

    def _walk(self, text):
        node = self._root
        for ch in text:
            if ch not in node:
                return None
            node = node[ch]
        return node

    def has(self, word):
        node = self._walk(word)
        return node is not None and self._END in node

    def starting_with(self, prefix):
        out = []
        def visit(node, text):
            if self._END in node:
                out.append(text)
            for ch in sorted(k for k in node if k is not self._END):
                visit(node[ch], text + ch)
        start = self._walk(prefix)
        if start is not None:
            visit(start, prefix)
        return out
```

```javascript
class Trie {
  constructor() {
    this.root = { next: new Map(), end: false }
  }
  add(word) {
    let node = this.root
    for (const ch of word) {
      if (!node.next.has(ch)) node.next.set(ch, { next: new Map(), end: false })
      node = node.next.get(ch)
    }
    node.end = true
  }
  walk(text) {
    let node = this.root
    for (const ch of text) {
      node = node.next.get(ch)
      if (!node) return null
    }
    return node
  }
  has(word) {
    return Boolean(this.walk(word)?.end)
  }
  startingWith(prefix) {
    const out = []
    const visit = (node, text) => {
      if (node.end) out.push(text)
      for (const ch of [...node.next.keys()].sort()) visit(node.next.get(ch), text + ch)
    }
    const start = this.walk(prefix)
    if (start) visit(start, prefix)
    return out
  }
}
```

## Common mistakes

1. **Not distinguishing a prefix from a word.** An end mark is required.
2. **Allocating a fixed 26 slots per node.** This breaks for other scripts, letter case or symbols, and wastes space; a map is safer.
3. **Deleting nodes that other words still use.**

# Beyond {#beyond level=6}

## In practice

- Autocomplete in search boxes, code editors and phone keyboards.
- Routers choosing where to send a packet by longest prefix.
- Searching for many keywords at once: a trie with failure links is the Aho–Corasick algorithm, which generalizes [[kmp|KMP]].

## When not to use it

If you only need to know whether a word exists, without prefixes or order, a hash table is simpler and smaller.
