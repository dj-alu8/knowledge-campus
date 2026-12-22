import { tr } from '@/core/i18n'
import { CircleUserRound } from 'lucide-react'
import { Link } from 'react-router'
import { useStore } from '@/data/store'

/** 只有在提供帳號功能的本機伺服器上才會出現 */
export function AccountButton({ className = '' }: { className?: string }) {
  const { account } = useStore()
  if (!account.available) return null
  const label = account.user ? tr(`帳號：${account.user.username}`, `Account: ${account.user.username}`) : tr('登入', 'Sign in')
  return (
    <Link to="/account" className={`btn btn-ghost btn-icon ${account.user ? 'text-moss-ink' : ''} ${className}`} aria-label={label} title={label} data-testid="account-button">
      <CircleUserRound size={18} aria-hidden />
    </Link>
  )
}
