import { Bell, CircleCheck, CircleX, Clock3, Pencil } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getVaovaoNotifications, readVaovaoNotification } from '../../api/vaovao'
import type { VaovaoNotification } from '../../types/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import { isVaovaoManager, requiresVaovaoReload } from '../../components/vaovao/vaovaoHelpers'
import { vaovaoNotificationLink } from '../../components/vaovao/vaovaoEngagementHelpers'
import { VaovaoDate, VaovaoFeedback, VaovaoLoadState, VaovaoPager, VaovaoShell } from '../../components/vaovao/VaovaoShared'

const eventAppearance = {
  SOUMISSION: { Icon: Clock3, tone: 'EN_ATTENTE' },
  PUBLICATION: { Icon: CircleCheck, tone: 'PUBLIE' },
  REFUS: { Icon: CircleX, tone: 'REFUSE' },
  CORRECTION: { Icon: Pencil, tone: 'A_CORRIGER' },
} as const

function Notifications() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [unread, setUnread] = useState(false)
  const [busy, setBusy] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const mutex = useRef(false)
  const loader = useCallback(() => getVaovaoNotifications(page, unread), [page, unread])
  const resource = useVaovaoResource(loader)
  async function reload() { if (mutex.current) return; setError(null); setNeedsReload(false); await resource.reload() }
  async function markRead(item: VaovaoNotification) {
    if (mutex.current || needsReload) return
    mutex.current = true; setBusy(true); setError(null)
    try {
      await readVaovaoNotification(item.id, item.revision)
      if (unread && page > 1 && resource.data?.notifications.length === 1) setPage(page - 1)
      else await resource.reload()
    } catch (failure) { setError(failure); if (requiresVaovaoReload(failure)) setNeedsReload(true) }
    finally { mutex.current = false; setBusy(false) }
  }
  return <VaovaoShell title={t('vaovao.notifications.title')}>
    <div className="vaovao-card vaovao-notification-toolbar">
      <p><Bell size={18} aria-hidden="true"/>{t('vaovao.notifications.hint')}</p>
      <label className="vaovao-notification-filter"><input type="checkbox" checked={unread} disabled={busy} onChange={(event) => { setUnread(event.target.checked); setPage(1) }}/>{t('vaovao.notifications.unreadOnly')}</label>
    </div>
    <VaovaoLoadState loading={resource.loading} error={resource.error} reload={() => void reload()}/><VaovaoFeedback error={error}/>
    {needsReload && <button type="button" disabled={busy} onClick={() => void reload()}>{t('vaovao.reload')}</button>}
    {!resource.loading && !resource.error && resource.data && <>
      {!resource.data.notifications.length && <p className="vaovao-card">{t('vaovao.notifications.empty')}</p>}
      {resource.data.notifications.map((item) => {
        const href = vaovaoNotificationLink(item, isVaovaoManager(user?.compte.role))
        if (!href) return null
        const { Icon, tone } = eventAppearance[item.type]
        return <article key={item.id} className="vaovao-card vaovao-notification" data-unread={!item.date_lecture}>
          <span className={`vaovao-tone ${tone}`}><Icon size={22} aria-hidden="true"/></span>
          <div><h2>{t(`vaovao.notifications.events.${item.type}`)}</h2>
          <p className="vaovao-meta">{t('vaovao.submissionNumber')} {item.numero_soumission} · <VaovaoDate value={item.date_creation}/></p></div>
          <div className="vaovao-actions"><Link className="vaovao-button" to={href}>{t('vaovao.open')}</Link>
            {!item.date_lecture ? <button type="button" disabled={busy || needsReload} onClick={() => void markRead(item)}>{t('vaovao.notifications.markRead')}</button> : <span className="vaovao-status">{t('vaovao.notifications.read')}</span>}
          </div>
        </article>
      })}<VaovaoPager pagination={resource.data.pagination} onPage={setPage} disabled={busy}/>
    </>}
  </VaovaoShell>
}
export function VaovaoNotificationsPage() {
  const { user } = useAuth()
  return <Notifications key={`${user?.compte.id}/${user?.compte.role}`}/>
}
