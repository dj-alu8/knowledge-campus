import { plural, tr } from '@/core/i18n'
import { History, LogOut } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { readyToReload } from '@/app/LanguageButton'
import { TopBar } from '@/app/Shell'
import { SyncStatus } from '@/app/SyncStatus'
import { confirmDialog, toast, toastError, useTitle } from '@/app/ui'
import { api } from '@/data/account'
import type { GuestSummary } from '@/data/index'
import { useStore } from '@/data/store'
import { Devices } from './Devices'

export default function AccountPage() {
  useTitle(tr('帳號', 'Account'))
  const { account } = useStore()
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('帳號', 'Account') }]} />
      <div className="mx-auto max-w-xl px-4 py-7 sm:px-6">
        {!account.available ? <Unavailable /> : account.user ? <SignedIn username={account.user.username} /> : <SignIn />}
      </div>
    </>
  )
}

function Unavailable() {
  return (
    <>
      <h1 className="text-3xl">{tr('帳號', 'Account')}</h1>
      <p className="mt-3 text-ink-2">{tr('帳號功能需要在自己的電腦上執行知識校園（npm run dev）。這個網站沒有伺服器，閱讀紀錄只會存在目前的瀏覽器。', 'Accounts need Knowledge Campus running on your own computer (npm run dev). This site has no server, so your reading history stays in this browser.')}</p>
      <Link to="/history" className="btn mt-5"><History size={16} aria-hidden />{tr('查看讀書紀錄', 'View reading history')}</Link>
    </>
  )
}

function SignIn() {
  const { account } = useStore()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const registering = mode === 'register'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (registering && password !== confirm) return setError(tr('兩次輸入的密碼不一樣', 'The two passwords do not match'))
    setBusy(true)
    try {
      await api(registering ? 'register' : 'login', { username, password })
      // 登入後個人資料改從帳號讀取，重新載入讓整個網站換成帳號的資料
      location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="text-3xl">{registering ? tr('建立帳號', 'Create an account') : tr('登入', 'Sign in')}</h1>
      <p className="mt-2 text-ink-2">{tr('登入後，閱讀進度、收藏、書籤、筆記，以及自建與修改的書會存在知識校園的伺服器上。手機和電腦登入同一個帳號，就會看到同一份讀書紀錄。', 'Once you sign in, your reading progress, favorites, bookmarks, notes and the books you write or edit are kept on the Knowledge Campus server. Sign in with the same account on your phone and computer to share one reading history.')}</p>
      <form onSubmit={(e) => void submit(e)} className="panel mt-6 grid gap-4 p-5" aria-label={registering ? tr('建立帳號', 'Create an account') : tr('登入', 'Sign in')}>
        <label className="grid gap-1"><span className="text-sm font-medium">{tr('帳號名稱', 'Username')}</span>
          <input className="input" name="username" autoComplete="username" autoCapitalize="none" required minLength={2} maxLength={32} value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label className="grid gap-1"><span className="text-sm font-medium">{tr('密碼', 'Password')}</span>
          <input className="input" name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={registering ? 4 : 1} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {registering && <label className="grid gap-1"><span className="text-sm font-medium">{tr('再輸入一次密碼', 'Confirm password')}</span>
          <input className="input" name="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>}
        {!isSecureContext && <p role="note" className="rounded-lg bg-brass-soft px-3 py-2 text-sm text-brass-ink">{tr('這個連線沒有加密，同一個網路上的人可能看得到密碼。請改用 https:// 開啟（設定方式見 README 的「在區域網路使用 HTTPS」），或只在信任的網路上登入。', 'This connection is not encrypted, so others on the network may be able to see your password. Open the site over https:// (see “HTTPS on your local network” in the README), or sign in only on networks you trust.')}</p>}
        {error && <p role="alert" className="rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral-ink">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>{registering ? tr('建立帳號並登入', 'Create account and sign in') : tr('登入', 'Sign in')}</button>
      </form>
      {account.registration ? (<>
        <p className="mt-4 text-sm text-ink-2">{registering ? tr('已經有帳號了？', 'Already have an account? ') : tr('還沒有帳號？', 'No account yet? ')}
        <button type="button" className="underline underline-offset-4" onClick={() => { setMode(registering ? 'login' : 'register'); setError('') }}>{registering ? tr('改為登入', 'Sign in instead') : tr('建立新帳號', 'Create one')}</button></p>
        <p className="mt-6 text-sm text-ink-3">{tr('帳號只存在執行伺服器的電腦，沒有忘記密碼的救援方式。', 'Accounts exist only on the computer running the server, and there is no password recovery.')}</p>
      </>) : <p className="mt-4 text-sm text-ink-2">{tr('這個網站不開放註冊。忘記密碼或需要帳號時，請聯絡網站管理者。', 'This site is not open for registration. Contact the site owner if you need an account or forgot your password.')}</p>}
    </>
  )
}

function SignedIn({ username }: { username: string }) {
  const { userData, guestData, sync, outbox } = useStore()
  const [guest, setGuest] = useState<GuestSummary>()
  useEffect(() => {
    void guestData?.summary().then(setGuest, toastError)
  }, [guestData])
  const readCount = userData.progress.length
  const finished = userData.progress.filter((p) => p.completedAt).length

  const logout = async () => {
    if (!(await readyToReload(tr('登出會重新載入頁面', 'Signing out reloads the page'), tr('仍要登出', 'Sign out anyway')))) return
    // 最後同步一次；仍有沒上傳的內容時先說明，資料會留在這個瀏覽器裡
    await sync?.run()
    const left = (sync?.getState().pending.length ?? 0) + (outbox?.getState().pending ?? 0)
    if (left && !(await confirmDialog({ title: tr(`還有 ${left} 筆修改沒有上傳`, `${plural(left, 'change')} not uploaded yet`), body: tr('它們會留在這個瀏覽器，下次在這裡登入同一個帳號時再上傳；其他裝置目前看不到。', 'They stay in this browser and upload the next time you sign in to this account here. Other devices cannot see them yet.'), action: tr('仍要登出', 'Sign out anyway') }))) return
    try {
      await api('logout', {})
      await outbox?.forget()
      location.reload()
    } catch (e) {
      toastError(e)
    }
  }

  const mergeGuest = async () => {
    if (!guestData) return
    if (!(await confirmDialog({
      title: tr('把這個瀏覽器的訪客紀錄併入帳號？', 'Add this browser’s guest records to the account?'),
      body: tr('包含自建與修改過的書。同一本書、進度或筆記以較新的為準，其餘都會保留。瀏覽器裡的訪客紀錄不會被刪除。', 'This includes books you wrote or edited. For the same book, progress or note, the newer one wins; everything else is kept. The guest records stay in this browser.'),
      action: tr('併入帳號', 'Add to account'),
    }))) return
    try {
      await guestData.adopt()
      toast(tr('已併入帳號', 'Added to the account'))
    } catch (e) {
      toastError(e)
    }
  }

  return (
    <>
      <h1 className="text-3xl">{tr(`你好，${username}`, `Hello, ${username}`)}</h1>
      <p className="mt-2 text-ink-2">{tr(`讀過 ${readCount} 本書，${finished} 本已讀完，收藏 ${userData.favorites.length} 本，留下 ${userData.notes.length} 則筆記。`, `${plural(readCount, 'book')} opened, ${finished} finished, ${userData.favorites.length} favorited, ${plural(userData.notes.length, 'note')} written.`)}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/history" className="btn btn-primary"><History size={16} aria-hidden />{tr('查看讀書紀錄', 'View reading history')}</Link>
        <button type="button" className="btn" onClick={() => void logout()}><LogOut size={16} aria-hidden />{tr('登出', 'Sign out')}</button>
      </div>
      <section className="panel mt-8 p-5">
        <h2 className="text-xl">{tr('資料存在哪裡', 'Where your data lives')}</h2>
        <p className="mt-1 text-[0.95rem] text-ink-2">{tr('閱讀進度、收藏、書籤與筆記存在知識校園的伺服器上，屬於這個帳號。自建與修改的書、館藏設定也會同步，並在每個登入過的瀏覽器保留一份，離線時也能編輯。離線期間的閱讀與測驗紀錄會先留在瀏覽器，連線後補傳。尚未發布的草稿只存在正在編輯的裝置。', 'Reading progress, favorites, bookmarks and notes are kept on the Knowledge Campus server, under this account. Books you write or edit and your collection settings sync too, with a copy in every browser you sign in to, so you can edit offline. Reading and quiz records made offline wait in the browser and are sent when you reconnect. Unpublished drafts stay on the device where you are editing.')}</p>
        <div className="mt-3"><SyncStatus /></div>
        {guest && guest.records + guest.books > 0 && <>
          <p className="mt-3 text-[0.95rem] text-ink-2">{tr(`這個瀏覽器還有登入前留下的 ${guest.books} 本自建或修改的書、${guest.progress} 本閱讀進度、${guest.notes} 則筆記等訪客紀錄。`, `This browser also holds guest records from before you signed in: ${plural(guest.books, 'book')} written or edited, progress on ${plural(guest.progress, 'book')}, ${plural(guest.notes, 'note')} and more.`)}</p>
          <button type="button" className="btn mt-3" onClick={() => void mergeGuest()}>{tr('併入這個帳號', 'Add them to this account')}</button>
        </>}
      </section>
      <Devices username={username} />
    </>
  )
}
