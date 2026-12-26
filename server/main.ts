/**
 * 正式環境的帳號伺服器：只提供 /api/*，靜態檔案與 HTTPS 由前面的 Caddy 負責（見 deploy/）。
 * 只接受本機連線；不開放註冊，帳號用同一個程式的指令建立：
 *   campus add <名稱>｜campus password <名稱>｜campus list
 */
import { createServer } from 'node:http'
import { createInterface } from 'node:readline'
import { AccountError, AccountStore } from '../build/account-store.ts'
import { accountMiddleware } from '../build/vite-plugin-accounts.ts'

const dir = process.env.CAMPUS_ACCOUNTS_DIR
if (!dir) throw new Error('需要設定 CAMPUS_ACCOUNTS_DIR')
const store = new AccountStore(dir)
/** 公開在網際網路上，要求比本機更長的密碼 */
const MIN_PASSWORD = 10

/** 終端機輸入時不顯示密碼；也接受由管線依序提供兩行 */
async function askTwice(): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY })
  const out = rl as unknown as { _writeToOutput(s: string): void }
  const lines = rl[Symbol.asyncIterator]()
  const ask = async (label: string) => {
    process.stdout.write(label)
    out._writeToOutput = () => undefined
    const { value, done } = await lines.next()
    process.stdout.write('\n')
    return done ? '' : String(value)
  }
  const first = await ask(`密碼（至少 ${MIN_PASSWORD} 個字元，輸入時不會顯示）：`)
  const second = await ask('再輸入一次：')
  rl.close()
  if (first !== second) throw new AccountError(400, 'mismatch', '兩次輸入的密碼不一樣')
  if (first.length < MIN_PASSWORD) throw new AccountError(400, 'bad-password', `密碼至少要 ${MIN_PASSWORD} 個字元`)
  return first
}

const [command = 'serve', username = ''] = process.argv.slice(2)
try {
  if (command === 'serve') {
    const port = Number(process.env.PORT ?? 4320)
    const api = accountMiddleware(store, { registration: false, secure: true, proxied: true })
    const server = createServer((req, res) => api(req, res, () => { res.statusCode = 404; res.end() }))
    server.listen(port, '127.0.0.1', () => console.log(`帳號伺服器：127.0.0.1:${port}`))
    for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => { server.close(() => process.exit(0)); server.closeIdleConnections() })
  } else if (command === 'add' && username) {
    await store.create({ username, password: await askTwice() })
    console.log(`已建立帳號「${username}」`)
  } else if (command === 'password' && username) {
    await store.setPassword({ username, password: await askTwice() })
    console.log(`已更換「${username}」的密碼，所有裝置都需要重新登入`)
  } else if (command === 'list') {
    for (const a of await store.list()) console.log(`${a.username}\t${a.createdAt.slice(0, 10)}`)
  } else {
    console.error('用法：campus add <名稱>｜campus password <名稱>｜campus list')
    process.exitCode = 1
  }
} catch (e) {
  if (!(e instanceof AccountError)) throw e
  console.error(e.message)
  process.exitCode = 1
}
