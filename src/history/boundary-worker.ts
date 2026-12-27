/** 疆界解碼的 Worker：收到檔案位元組，傳回可直接轉移的陣列。 */
import { decodeChunk, type Decoded } from './decode'
import { buffersOf } from './shape'

export interface Request { id: number; bytes: ArrayBuffer }
export type Reply = { id: number; data: Decoded } | { id: number; error: string }

const scope = self as unknown as { onmessage: ((e: MessageEvent<Request>) => void) | null; postMessage(m: Reply, transfer?: Transferable[]): void }
scope.onmessage = ({ data: { id, bytes } }) => {
  try {
    const data = decodeChunk(bytes)
    scope.postMessage({ id, data }, buffersOf(data.packed))
  } catch (e) {
    scope.postMessage({ id, error: String(e) })
  }
}
