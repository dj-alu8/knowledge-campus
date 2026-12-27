/** Service Worker 的進入點；__BUILD__ 由 build/vite-plugin-pwa.ts 填入 */
import { startWorker, type Build, type WorkerScope } from './worker'

declare const __BUILD__: Build
startWorker(self as unknown as WorkerScope, __BUILD__)
