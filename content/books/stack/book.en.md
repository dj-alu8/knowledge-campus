---
id: stack
summary: "A container that adds and removes at one end only. Function calls, undo and bracket checking use it to remember unfinished work."
coreIdea: "The last thing in is the first thing out, which suits \"pause this, do something else, then come back\"."
tags: ["last in first out","call stack","bracket matching"]
metadata:
  complexityAssumptions: "For push, pop and peek. When built on a dynamic array, push is amortized O(1)."
  constraints: ["Only the top element is accessible","Reaching other elements means removing the ones above"]
  applications: ["Function calls and returns","Undo in editors","Expression evaluation","Depth-first search"]
relationships:
  recursion: { note: "Recursion is a stack the system maintains for you" }
  dfs: { note: "Replaces recursive calls with an explicit stack" }
  queue: { note: "First in, first out: the opposite order" }
  dynamic-array: { note: "A dynamic array used only at its end" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A stack has a single opening. Adding (push) and removing (pop) both happen at the top, so it is **last in, first out** (LIFO).

## A simple example

Push 1, 2 and 3, then pop once:

```diagram-array
1 2 *3* | The right end is the top; 3 was just pushed
1 2 ~3~ | pop removes 3, the last one in
1 *2* | Now the top is 2
```

## What problem does it solve?

Any job of the form "not finished yet, deal with the inner layer first" has the same shape. When checking `{[()]}`, the bracket opened last must close first, which is exactly the order of a stack.

## Complexity at a glance

push, pop and peek are all $O(1)$; space is $O(n)$.

# Intuition {#intuition level=2}

## An everyday analogy

In a pile of plates, clean ones go on top and you also take from the top. While reading you look up a word, and the definition contains another unknown word, so you look that up too. After understanding the innermost one, you return layer by layer to the original sentence.

## Why is the restriction useful?

A stack can do less than an array, but the restriction buys a guarantee: what you take out is always **the most recent unfinished thing**. The program does not have to track where it was; the structure ensures the order.

# How It Works {#how-it-works level=3}

## Matching brackets

Read from left to right:

1. On an opening bracket, push it.
2. On a closing bracket, the string is invalid if the stack is empty or the top is not the matching opener.
3. At the end the stack must be empty.

Checking `{[()]}`:

| Read | Action | Stack (top on the right) |
| :-: | --- | --- |
| `{` | push | `{` |
| `[` | push | `{ [` |
| `(` | push | `{ [ (` |
| `)` | matches `(`, pop | `{ [` |
| `]` | matches `[`, pop | `{` |
| `}` | matches `{`, pop | (empty) → valid |

## Postfix expressions

`3 4 + 2 *` means $(3 + 4) \times 2$. Push numbers; on an operator, pop two values, compute, and push the result. What remains is the answer, 14. This notation needs no brackets at all.

# Deep Dive {#deep-dive level=4}

## Why is the bracket check correct?

**Invariant**: after reading any prefix, the stack from bottom to top holds exactly the brackets that are open but not yet closed, in the order they were opened.

- An opener adds one unclosed bracket, so the invariant holds.
- A closer can only close the most recently opened bracket, the top. If the kinds differ, no valid matching exists.
- An empty stack at the end means nothing is left unclosed.

Each character is pushed at most once and popped at most once, so the time is $O(n)$.

## The call stack

Every function call adds a **stack frame** holding parameters, local variables and the return address; it is removed when the function ends. [[recursion|Recursion]] that goes too deep exhausts this space, which is a stack overflow. Using your own stack moves the data to the heap, which is usually far larger.

## Monotonic stacks

Require the values in the stack to decrease, popping smaller ones before a new element enters. This finds the "next greater value to the right" for every element in $O(n)$ total. It looks like two nested loops, but each element is popped only once.

# Implementation {#implementation level=5}

## Bracket check and next greater value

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
    return not stack                 # anything left open makes it invalid

def next_greater(a):
    """The first greater value to the right of each element, or None"""
    out = [None] * len(a)
    stack = []                       # indices still waiting; their values decrease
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
    else if (ch in pairs && stack.pop() !== pairs[ch]) return false   // pop on an empty stack gives undefined, which also differs
  }
  return stack.length === 0          // anything left open makes it invalid
}

// The first greater value to the right of each element, or null
function nextGreater(a) {
  const out = new Array(a.length).fill(null)
  const stack = []                   // indices still waiting; their values decrease
  a.forEach((x, i) => {
    while (stack.length && a[stack[stack.length - 1]] < x) out[stack.pop()] = x
    stack.push(i)
  })
  return out
}
```

## Common mistakes

1. **Popping an empty stack.** Check first when you meet a closing bracket.
2. **Forgetting to check that the stack is empty at the end.** `((` would be accepted.
3. **Swapping operands in postfix evaluation.** The first value popped is the right operand.

# Beyond {#beyond level=6}

## In practice

- Undo and redo in editors: two stacks pass items back and forth.
- The back button of a browser.
- Compilers parsing nested structures.
- [[dfs|Depth-first search]] and backtracking.

## Stack versus queue

| | Stack | Queue |
| --- | --- | --- |
| Order | Last in, first out | First in, first out |
| Graph traversal | Depth-first | Breadth-first |
| Suits | Nested work you return to | Fair, in-order processing |
