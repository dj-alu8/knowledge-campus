/**
 * 帳號資料的讀寫。Windows 不能覆蓋正在被讀取的檔案，查詢與寫入同時發生時會丟出 EPERM，
 * 所以同一個檔案的讀取與覆蓋依序進行；讀取這些檔案一律用 readText，不要直接用 readFile。
 */
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const tails = new Map<string, Promise<unknown>>()
function inTurn<T>(path: string, job: () => Promise<T>): Promise<T> {
  const run = (tails.get(path) ?? Promise.resolve()).then(job)
  const tail = run.catch(() => undefined).then(() => { if (tails.get(path) === tail) tails.delete(path) })
  tails.set(path, tail)
  return run
}

export const readText = (path: string) => inTurn(path, () => readFile(path, 'utf8'))

/** 其他程式（例如防毒軟體）也可能暫時開著檔案，通常幾毫秒後就會放開 */
const BUSY = new Set(['EPERM', 'EACCES', 'EBUSY'])
const RETRY_MS = [5, 10, 20, 40, 80, 160, 320, 640]
async function replace(tmp: string, path: string) {
  for (let i = 0; ; i++) {
    try {
      return await rename(tmp, path)
    } catch (e) {
      if (i >= RETRY_MS.length || !BUSY.has((e as NodeJS.ErrnoException).code ?? '')) throw e
      await wait(RETRY_MS[i])
    }
  }
}

/** 先寫暫存檔再改名，中途當機也不會留下寫一半的檔案 */
export async function writeAtomic(path: string, text: string) {
  await mkdir(dirname(path), { recursive: true })
  const tmp = `${path}.${randomBytes(4).toString('hex')}.tmp`
  try {
    await writeFile(tmp, text)
    await inTurn(path, () => replace(tmp, path))
  } catch (e) {
    await rm(tmp, { force: true })
    throw e
  }
}
