import { mkdtemp, open, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { AccountStore } from '../../build/account-store'
import { writeAtomic } from '../../build/atomic-write'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'kc-atomic-')) })
afterEach(() => rm(dir, { recursive: true, force: true }))

it('檔案正被讀取時會等它放開再覆蓋（Windows 會拒絕改名）', async () => {
  const path = join(dir, 'a.json')
  await writeAtomic(path, 'old')
  const reader = await open(path, 'r')
  const done = writeAtomic(path, 'new')
  await new Promise((r) => setTimeout(r, 60))
  await reader.close()
  await done
  expect(await readFile(path, 'utf8')).toBe('new')
  expect(await readdir(dir)).toEqual(['a.json'])
})

it('一邊查詢登入狀態一邊建立帳號，不會失敗', async () => {
  const store = new AccountStore(dir)
  const { token } = await store.register({ username: 'first', password: 'long-enough-1' })
  let stop = false
  const reading = (async () => { while (!stop) await store.whoami(token) })()
  try {
    for (let i = 0; i < 10; i++) await store.register({ username: `user${i}`, password: 'long-enough-1' })
  } finally {
    stop = true
    await reading
  }
  expect((await store.whoami(token))?.username).toBe('first')
}, 20_000)

it('寫入失敗時清掉暫存檔', async () => {
  await writeAtomic(join(dir, 'folder', 'x'), '1')
  await expect(writeAtomic(join(dir, 'folder'), 'y')).rejects.toThrow()
  expect(await readdir(dir)).toEqual(['folder'])
}, 10_000)
