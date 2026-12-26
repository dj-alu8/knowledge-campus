/** 登入失敗次數限制：同一個來源在一段時間內失敗太多次，就暫時不再受理，也不計算密碼雜湊。 */
export class LoginLimit {
  private readonly fails = new Map<string, number[]>()

  constructor(private readonly max = 10, private readonly windowMs = 15 * 60_000, private readonly now: () => number = Date.now) {}

  /** 受理一次嘗試並先記為失敗；回傳 false 代表太多次。先記再驗證，同時送出大量請求也躲不過 */
  attempt(source: string): boolean {
    const t = this.now()
    if (this.fails.size > 10_000) for (const [k, v] of this.fails) if (v.every((x) => x <= t - this.windowMs)) this.fails.delete(k)
    const recent = (this.fails.get(source) ?? []).filter((x) => x > t - this.windowMs)
    if (recent.length >= this.max) return false
    this.fails.set(source, [...recent, t])
    return true
  }

  /** 登入成功：清除先前的失敗 */
  clear(source: string): void {
    this.fails.delete(source)
  }
}

/** IPv6 的一個用戶通常擁有整個 /64，因此以前四段為單位 */
export function sourceOf(ip: string): string {
  const v4 = ip.match(/^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i)
  if (v4) return v4[1]
  const [head, tail] = ip.toLowerCase().split('::')
  const left = head ? head.split(':') : []
  if (tail === undefined) return left.slice(0, 4).join(':')
  const right = tail ? tail.split(':') : []
  return [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right].slice(0, 4).join(':')
}
