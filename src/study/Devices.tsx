/** 帳號頁：目前登入這個帳號的裝置，可以逐一登出。 */
import { LogOut, Monitor, Smartphone, Tablet } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { confirmDialog, formatDateTime, toast, toastError } from '@/app/ui'
import type { Device } from '@/core/device'
import { plural, tr } from '@/core/i18n'
import { api } from '@/data/account'

/** 與 build/account-store.ts 的 SessionView 相同 */
interface Session { id: string; device: Device | null; createdAt: string; seenAt: string | null; current: boolean }

const ICONS = { phone: Smartphone, tablet: Tablet, computer: Monitor }
const nameOf = ({ device }: Session): string => {
  const { browser, system } = device ?? {}
  if (browser && system) return tr(`${system} 上的 ${browser}`, `${browser} on ${system}`)
  return browser ?? system ?? tr('無法辨識的裝置', 'Unrecognized device')
}

export function Devices({ username }: { username: string }) {
  const [list, setList] = useState<Session[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const user = encodeURIComponent(username)
  const load = useCallback(() => api<{ sessions: Session[] }>(`me/sessions?user=${user}`).then((r) => { setList(r.sessions); setError('') }, (e: unknown) => setError(e instanceof Error ? e.message : String(e))), [user])
  useEffect(() => void load(), [load])

  const others = list?.filter((s) => !s.current) ?? []
  const signOut = async (target: { id: string } | { others: true }, title: string) => {
    if (!(await confirmDialog({
      title,
      body: tr('那台裝置需要重新輸入密碼才能再使用這個帳號。已經存在它瀏覽器裡的資料不會被遠端刪除；如果裝置遺失，也請網站管理者更換密碼。', 'That device will need the password to use this account again. Data already saved in its browser is not erased remotely. If the device is lost, ask the site owner to change the password too.'),
      action: tr('登出', 'Sign out'),
    }))) return
    setBusy(true)
    try {
      const { removed } = await api<{ removed: number }>(`me/sessions/revoke?user=${user}`, target)
      toast(removed ? tr(`已登出 ${removed} 台裝置`, `Signed out ${plural(removed, 'device')}`) : tr('那台裝置已經登出了', 'That device was already signed out'))
      await load()
    } catch (e) {
      toastError(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel mt-6 p-5" aria-labelledby="devices-title">
      <h2 id="devices-title" className="text-xl">{tr('已登入的裝置', 'Signed-in devices')}</h2>
      <p className="mt-1 text-[0.95rem] text-ink-2">{tr('有不認得的裝置時，請把它登出，並請網站管理者更換密碼。登入後 30 天會自動失效。', 'If you do not recognize a device, sign it out and ask the site owner to change your password. Each sign-in expires after 30 days.')}</p>
      {error && <p role="alert" className="mt-3 text-sm text-coral-ink">{error} <button type="button" className="underline underline-offset-4" onClick={() => void load()}>{tr('再試一次', 'Try again')}</button></p>}
      {list && <ul className="mt-3 divide-y divide-line border-y border-line" aria-label={tr('已登入的裝置', 'Signed-in devices')}>
        {list.map((s) => {
          const Icon = ICONS[s.device?.kind ?? 'computer'], name = nameOf(s)
          return (
            <li key={s.id} className="flex items-center gap-3 py-3">
              <Icon size={20} className="shrink-0 text-ink-3" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{name}{s.current && <span className="ml-2 rounded-full bg-moss-soft px-2 py-0.5 text-xs text-moss-ink">{tr('這台裝置', 'This device')}</span>}</p>
                <p className="text-sm text-ink-3">{tr('登入於 ', 'Signed in ')}<time dateTime={s.createdAt}>{formatDateTime(s.createdAt)}</time>{s.seenAt && !s.current && <>{tr('，最近使用約在 ', ', last used around ')}<time dateTime={s.seenAt}>{formatDateTime(s.seenAt)}</time></>}</p>
              </div>
              {!s.current && <button type="button" className="btn shrink-0" disabled={busy} aria-label={tr(`登出 ${name}`, `Sign out ${name}`)} onClick={() => void signOut({ id: s.id }, tr(`登出「${name}」？`, `Sign out “${name}”?`))}><LogOut size={15} aria-hidden />{tr('登出', 'Sign out')}</button>}
            </li>
          )
        })}
      </ul>}
      {others.length > 1 && <button type="button" className="btn mt-4" disabled={busy} onClick={() => void signOut({ others: true }, tr(`登出其他 ${others.length} 台裝置？`, `Sign out ${plural(others.length, 'other device')}?`))}>{tr('登出其他所有裝置', 'Sign out all other devices')}</button>}
    </section>
  )
}
