---
id: system-call
summary: "Processors distinguish user mode from kernel mode. System calls are the controlled entrance between them, used to open files, connect to networks and create processes."
coreIdea: "Programs cannot touch hardware directly; they ask the kernel through one fixed door."
tags: ["kernel","user mode","privileges"]
metadata:
  constraints: ["Every call pays the cost of entering and leaving the kernel","Available calls are defined by the operating system and differ between systems"]
  applications: ["Reading and writing files","Network connections","Allocating memory","Sandboxes that limit system calls to reduce risk"]
relationships:
  process-and-thread: { note: "Creating and ending processes are system calls" }
  file-system: { note: "open, read and write are the interface of a file system" }
  virtual-memory: { note: "Memory protection keeps programs from modifying the kernel" }
  linux-system-call: { note: "Follows one call line by line through Linux v7.4" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A processor has at least two modes:

- **User mode**: ordinary programs run here. They cannot operate hardware directly or read and write other programs' memory.
- **Kernel mode**: the operating system kernel runs here without those limits.

When a program needs to open a file or send network data, it issues a **system call**, and the kernel checks the request and does the work.

```mermaid
sequenceDiagram
  participant P as Program (user mode)
  participant K as Kernel (kernel mode)
  participant D as Disk
  P->>K: read(fd, buf, 100)
  K->>K: Check permissions and arguments
  K->>D: Read block
  D-->>K: Data
  K-->>P: Copy into buf, return 100
```

## Why do we need it?

If every program could write to the disk directly, any bug could destroy all files. Keeping dangerous abilities inside the kernel, behind one door with checks, contains both mistakes and malice.

## Common system calls (Linux)

| Purpose | Calls |
| --- | --- |
| Files | `open`, `read`, `write`, `close` |
| Processes | `fork`, `execve`, `wait4`, `exit` |
| Memory | `mmap`, `brk` |
| Networking | `socket`, `connect`, `accept` |

# Intuition {#intuition level=2}

## An everyday analogy

A bank does not let customers into the vault. You fill in a form at the counter, a clerk checks your identity and balance, and then fetches the money for you. The counter is the system call: the possible requests are fixed, each is checked, and nothing outside the list is available.

## Wouldn't a convention be enough?

If the rule were merely "programs must not write to the disk directly", buggy or malicious programs would do it anyway. The limit must be enforced by **hardware**: when a privileged instruction runs in user mode, the processor stops it at once and hands control to the kernel.

# How It Works {#how-it-works level=3}

## What happens in one read

1. The program calls the library function `read(fd, buf, n)`.
2. The library puts the call number and arguments into agreed registers and executes a special instruction.
3. The processor switches to kernel mode and jumps to a **fixed location set up by the kernel in advance**. A program cannot choose where to jump.
4. The kernel saves the program's registers and looks up the handler by number.
5. The kernel checks: is `fd` valid? Is reading allowed? Does `buf` really belong to this program?
6. If the data is not in memory, the process waits and others run meanwhile.
7. When the data is ready it is copied into `buf`, registers are restored, and the processor returns to user mode.

## System calls are not the only way in

| Cause | Example | Triggered by |
| --- | --- | --- |
| System call | Opening a file | A request from the program |
| Exception | Division by zero, invalid memory access | An instruction of the program |
| Interrupt | A timer expires, a packet arrives | External hardware |

The timer interrupt matters most: even if a program loops forever, the kernel regularly regains control.

# Deep Dive {#deep-dive level=4}

## Why check every argument?

The kernel has full privileges. If a program points `buf` at the kernel's own memory and the kernel writes without checking, the program has used the kernel's hand to modify the kernel. So all arguments are treated as untrusted.

There is another trap after the check: if an argument lives in user memory, another thread may change it between the check and the use. The safe approach is to copy it into the kernel first and check the copy.

## The cost, and calling less often

One call usually takes less than a microsecond, but that is far more than an ordinary function call, because it switches modes, saves state and performs checks. Therefore:

- **Buffering**: `printf` in the standard library collects data and issues one `write`.
- **Do more per call**: read 4096 bytes at once rather than 1 byte 4096 times.
- **Avoid entering the kernel**: some systems place the current time in a shared read-only page, so reading it needs no real call.

## Monolithic kernels and microkernels

A monolithic kernel keeps file systems and drivers in kernel mode. It is fast, but a faulty driver can bring everything down. A microkernel keeps only the minimum there and runs the rest in user mode, with better isolation at the price of more messages between components.

# Implementation {#implementation level=5}

## Using file system calls directly

`os.open` and `os.read`, like `openSync` and `readSync` in Node.js, sit close to the underlying calls. This reads one file with different buffer sizes and counts the `read` calls:

```python
import os
import tempfile

def count_reads(path, chunk):
    """Return (total bytes, number of read calls)"""
    fd = os.open(path, os.O_RDONLY)
    total = calls = 0
    try:
        while True:
            data = os.read(fd, chunk)
            calls += 1
            if not data:             # 0 bytes means end of file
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

// return [total bytes, number of read calls]
function countReads(file, chunk) {
  const fd = fs.openSync(file, 'r')
  const buffer = Buffer.alloc(chunk)
  let total = 0
  let calls = 0
  try {
    for (;;) {
      const n = fs.readSync(fd, buffer, 0, chunk, null)
      calls++
      if (n === 0) return [total, calls]   // 0 bytes means end of file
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

For a 1000-byte file, reading 1 byte at a time takes 1001 calls (the last returns 0 to signal the end), while 4096 at a time takes only 2.

## Common mistakes

1. **Assuming `read` always fills the buffer.** It may return less, so handle it in a loop.
2. **Ignoring errors.** A call can fail because of permissions, a full disk or an interrupting signal.
3. **Not closing file descriptors.** Their number is limited; when they run out, no new file can be opened.

# Beyond {#beyond level=6}

## Watching real system calls

On Linux, run `strace ls` to see every call behind the simple act of listing a directory. When a program seems stuck, this is often the quickest clue: which call is it waiting for?

## Use in security

Since all interaction with the outside goes through system calls, limiting which ones are allowed shrinks the damage of a break-in. Browsers and containers both use this idea.

## What to read next

- How the kernel decides who runs: [[cpu-scheduling|CPU scheduling]].
- How memory protection works: [[virtual-memory|virtual memory]].
- What happens after `open`: [[file-system|file systems]].
