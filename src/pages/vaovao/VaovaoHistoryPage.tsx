import { ArrowRight, CalendarDays, History as HistoryIcon, UserRound } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getVaovaoHistory } from '../../api/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import { VaovaoDate, VaovaoLoadState, VaovaoPager, VaovaoShell, VaovaoStatusBadge } from '../../components/vaovao/VaovaoShared'

function History({ id }: { id: string }) {
  const { t } = useLanguage()
  const [page, setPage] = useState(1)
  const loader = useCallback(() => getVaovaoHistory(id, page), [id, page])
  const resource = useVaovaoResource(loader)
  const history = resource.data
  return <VaovaoShell title={t('vaovao.historyTitle')}><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && history && <>
      <section className="vaovao-card vaovao-history">
        <div className="vaovao-history-summary">
          <VaovaoStatusBadge status={history.statut}/>
          {history.date_suppression ? <p className="vaovao-notice">{t('vaovao.journalOnly')}</p>
            : <p><Link className="vaovao-button" to={`/vaovao/${id}`}>{t('vaovao.open')}<ArrowRight size={16} aria-hidden="true"/></Link></p>}
        </div>
        {!history.evenements.length && <p>{t('vaovao.noEvents')}</p>}
        <ol className="vaovao-journal">{history.evenements.map((event) => <li key={event.id} data-action={event.action}>
          <div className="vaovao-journal-event">
          <div className="vaovao-journal-heading"><h2><HistoryIcon size={18} aria-hidden="true"/>{t(`vaovao.events.${event.action}`)}</h2>
            <p className="vaovao-meta"><CalendarDays size={15} aria-hidden="true"/><VaovaoDate value={event.date_action}/></p></div>
          <div className="vaovao-actions"><VaovaoStatusBadge status={event.statut_avant}/> <ArrowRight size={15} aria-hidden="true"/> <VaovaoStatusBadge status={event.statut_apres}/></div>
          {event.numero_soumission != null && <p>{t('vaovao.submissionNumber')} {event.numero_soumission} · {t('vaovao.revision')} {event.revision_article}</p>}
          <p className="vaovao-meta vaovao-journal-actor"><UserRound size={15} aria-hidden="true"/>{t('vaovao.actor')} · {event.id_compte_acteur ? <code>{event.id_compte_acteur}</code> : t('vaovao.system')}</p>
          {event.motif && <p className="vaovao-reason-text">{event.motif}</p>}
          </div>
        </li>)}</ol>
      </section><VaovaoPager pagination={history.pagination} onPage={setPage}/>
    </>}
  </VaovaoShell>
}

export function VaovaoHistoryPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  return <History key={`${id}/${user?.compte.id}/${user?.compte.role}`} id={id}/>
}
