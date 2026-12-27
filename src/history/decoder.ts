/** 主執行緒這一側：把疆界檔交給 Worker 解碼。Worker 無法啟動（瀏覽器不支援、離線且沒存過）時改由這裡解碼。 */
import type { Reply, Request } from './boundary-worker'
import { decodeChunk, type Decoded } from './decode'

let worker: Worker | null | undefined
let count = 0

interface Job { fallback(): void; done(d: Decoded): void; fail(e: Error): void }
const jobs = new Map<number, Job>()

function start(): Worker | null {
  if (worker !== undefined) return worker
  if (typeof Worker === 'undefined') return (worker = null)
  try {
    worker = new Worker(new URL('./boundary-worker.ts', import.meta.url), { type: 'module' })
  } catch {
    return (worker = null)
  }
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    const job = jobs.get(data.id)
    jobs.delete(data.id)
    if ('data' in data) job?.done(data.data)
    else job?.fail(new Error(data.error))
  }
  // 程式檔載入失敗：之後都在主執行緒處理，等待中的也補做
  worker.onerror = () => {
    worker?.terminate()
    worker = null
    const waiting = [...jobs.values()]
    jobs.clear()
    waiting.forEach((j) => j.fallback())
  }
  return worker
}

export function decode(bytes: ArrayBuffer): Promise<Decoded> {
  const w = start()
  if (!w) return Promise.resolve().then(() => decodeChunk(bytes))
  return new Promise((done, fail) => {
    const id = ++count
    const fallback = () => { try { done(decodeChunk(bytes)) } catch (e) { fail(e as Error) } }
    jobs.set(id, { fallback, done, fail })
    // 只複製原始檔案（約 1 MB 以內），保留一份供 Worker 失敗時使用
    w.postMessage({ id, bytes } satisfies Request)
  })
}
