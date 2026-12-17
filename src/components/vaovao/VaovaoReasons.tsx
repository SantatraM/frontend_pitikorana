import { useCallback, useState } from 'react'
import { getVaovaoReasons } from '../../api/vaovao'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import { useLanguage } from '../../hooks/useLanguage'
import { VaovaoDate, VaovaoLoadState, VaovaoPager } from './VaovaoShared'

function Reasons({ id }: { id: string }) {
  const { t } = useLanguage()
  const [page, setPage] = useState(1)
  const loader = useCallback(() => getVaovaoReasons(id, page), [id, page])
  const resource = useVaovaoResource(loader)
  return <><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && resource.data && <>
      {!resource.data.decisions.length && <p>{t('vaovao.noReasons')}</p>}
      {resource.data.decisions.map((decision) => <div className="vaovao-reason" key={`${decision.numero_soumission}/${decision.action}`}>
        <p><strong>{t(`vaovao.events.${decision.action}`)}</strong> · {t('vaovao.submissionNumber')} {decision.numero_soumission} · <VaovaoDate value={decision.date_action}/></p>
        <p className="vaovao-reason-text">{decision.motif}</p>
      </div>)}
      <VaovaoPager pagination={resource.data.pagination} onPage={setPage}/>
    </>}
  </>
}

// Lazy loading avoids one extra request per card. The server enforces ownership
// even if this component is reached through a stale list or a forged URL.
export function VaovaoReasons({ id }: { id: string }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  return <details onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>{t('vaovao.decisionReason')}</summary>{open && <Reasons key={id} id={id}/>}
  </details>
}
