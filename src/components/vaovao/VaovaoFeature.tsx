import { VaovaoAuthor } from './VaovaoAuthor'
import { LockKeyhole, Star } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getVaovaoFeature, changeVaovaoFeature, getVaovaoFeatured } from '../../api/vaovao'
import type { VaovaoFeature } from '../../types/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import { isVaovaoManager, requiresVaovaoReload } from './vaovaoHelpers'
import { toVaovaoMadagascarInstant, validVaovaoFeatureRange, vaovaoFeatureDateInput } from './vaovaoEngagementHelpers'
import { VaovaoCategoryPill, VaovaoConfirmButton, VaovaoDate, VaovaoFeedback, VaovaoLoadState, VaovaoPager, VaovaoThumbnail } from './VaovaoShared'

function FeatureForm({ value, reload }: { value: VaovaoFeature; reload: () => Promise<void> }) {
  const { t } = useLanguage()
  const [start, setStart] = useState(() => vaovaoFeatureDateInput(value.periode?.date_debut))
  const [end, setEnd] = useState(() => vaovaoFeatureDateInput(value.periode?.date_fin))
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [needsReload, setNeedsReload] = useState(false)
  const [success, setSuccess] = useState('')
  const mutex = useRef(false)
  const confirmation = useRef<HTMLDialogElement>(null)
  const confirmationCancel = useRef<HTMLButtonElement>(null)
  const confirmationTitle = useId()
  const [stopRequested, setStopRequested] = useState(false)

  function canChange(stop: boolean) {
    if (mutex.current || needsReload) return false
    if (!/^\d{6}$/.test(pin) || (!stop && !validVaovaoFeatureRange(start, end))) { setError(t('vaovao.feature.invalid')); setPin(''); return false }
    return true
  }

  function requestChange(stop: boolean) {
    if (!canChange(stop) || confirmation.current?.open) return
    setStopRequested(stop)
    confirmation.current?.showModal()
    confirmationCancel.current?.focus()
  }

  async function change(stop: boolean) {
    confirmation.current?.close()
    if (!canChange(stop)) return
    mutex.current = true; setBusy(true); setError(null); setSuccess('')
    try {
      await changeVaovaoFeature(value.id_article, value.revision_article, value.periode?.revision ?? 0, pin,
        stop ? undefined : { date_debut: toVaovaoMadagascarInstant(start)!, date_fin: toVaovaoMadagascarInstant(end)! })
      setSuccess(t('vaovao.feature.saved')); await reload()
    } catch (failure) { setError(failure); if (requiresVaovaoReload(failure)) setNeedsReload(true) }
    finally { setPin(''); setBusy(false); mutex.current = false }
  }
  return <>
    <VaovaoFeedback error={error} success={success}/>
    {needsReload && <VaovaoConfirmButton disabled={busy} message={t('vaovao.reloadConfirm')} onConfirm={() => void reload()}>{t('vaovao.reload')}</VaovaoConfirmButton>}
    {value.periode && <div className="vaovao-feature-period" data-stopped={!!value.periode.date_arret}>
      <strong>{t(value.periode.date_arret ? 'vaovao.feature.stopped' : 'vaovao.feature.period')}</strong>
      <span><VaovaoDate value={value.periode.date_debut}/> — <VaovaoDate value={value.periode.date_fin}/></span>
    </div>}
    <form noValidate autoComplete="off" onSubmit={(event) => { event.preventDefault(); requestChange(false) }}>
      <fieldset disabled={busy || needsReload} className="vaovao-form">
        <p className="vaovao-hint">{t('vaovao.feature.timezone')}</p>
        <div className="vaovao-grid"><label>{t('vaovao.feature.start')}<input type="datetime-local" min="0001-01-01T00:00" max="9998-12-31T23:59" value={start} onChange={(event) => setStart(event.target.value)}/></label>
          <label>{t('vaovao.feature.end')}<input type="datetime-local" min="0001-01-01T00:00" max="9998-12-31T23:59" value={end} onChange={(event) => setEnd(event.target.value)}/></label></div>
        <label><span className="vaovao-feature-pin-label"><LockKeyhole size={16} aria-hidden="true"/>{t('vaovao.fields.pin')}</span><input type="password" inputMode="numeric" maxLength={6} autoComplete="off" value={pin} onChange={(event) => setPin(event.target.value)}/></label>
        <div className="vaovao-actions"><button type="submit" className="vaovao-primary">{t('vaovao.feature.schedule')}</button>
          {value.periode && !value.periode.date_arret && <button type="button" className="vaovao-danger" onClick={() => requestChange(true)}>{t('vaovao.feature.stop')}</button>}
        </div>
      </fieldset>
    </form>
    <dialog ref={confirmation} className="vaovao-pin-dialog vaovao-confirm-dialog" aria-labelledby={confirmationTitle}>
      <p id={confirmationTitle}>{t(stopRequested ? 'vaovao.feature.confirmStop' : 'vaovao.feature.confirmSchedule')}</p>
      <div className="vaovao-dialog-actions">
        <button ref={confirmationCancel} type="button" onClick={() => confirmation.current?.close()}>{t('vaovao.reference.cancel')}</button>
        <button type="button" className="vaovao-primary" onClick={() => void change(stopRequested)}>{t('vaovao.reference.confirm')}</button>
      </div>
    </dialog>
  </>
}
function FeatureManager({ id }: { id: string }) {
  const { t } = useLanguage()
  const loader = useCallback(() => getVaovaoFeature(id), [id])
  const resource = useVaovaoResource(loader)
  return <section className="vaovao-card vaovao-feature-manager"><h2><Star size={19} aria-hidden="true"/>{t('vaovao.feature.manage')}</h2><p>{t('vaovao.feature.hint')}</p><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && resource.data && <FeatureForm key={`${resource.data.revision_article}/${resource.data.periode?.revision ?? 0}`} value={resource.data} reload={resource.reload}/>}
  </section>
}
export function VaovaoFeatureManager({ id }: { id: string }) {
  const { user } = useAuth()
  return isVaovaoManager(user?.compte.role) ? <FeatureManager key={`${id}/${user?.compte.id}/${user?.compte.role}`} id={id}/> : null
}
function Featured() {
  const { t, language } = useLanguage()
  const [page, setPage] = useState(1)
  const loader = useCallback(() => getVaovaoFeatured(language, page), [language, page])
  const resource = useVaovaoResource(loader)
  if (!resource.loading && !resource.error && resource.data && !resource.data.articles.length && page === 1) return null
  return <section id="vaovao-featured" aria-label={t('vaovao.feature.title')}><h2 className="vaovao-feature-heading"><Star size={19} aria-hidden="true"/>{t('vaovao.feature.title')}</h2><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && resource.data && <>
      <div className="vaovao-magazine-feature-list">{resource.data.articles.map((article) => <article className="vaovao-magazine-feature" key={article.id}>
        <VaovaoThumbnail publication={article} compactWithoutImage/>
        <div className="vaovao-magazine-copy">
          <div className="vaovao-magazine-meta"><VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle}/><VaovaoDate value={article.date_publication}/></div>
          <h3><Link to={'/vaovao/publications/' + article.id}>{article.titre}</Link></h3>
          <VaovaoAuthor auteur={article.auteur}/>
          {article.resume && <p>{article.resume}</p>}
          <Link className="vaovao-magazine-open" to={'/vaovao/publications/' + article.id}>{t('vaovao.readMore')} <span aria-hidden="true">→</span></Link>
        </div>
      </article>)}</div>
      {!resource.data.articles.length && page > 1 && <button type="button" onClick={() => setPage(1)}>{t('vaovao.previous')}</button>}
      {resource.data.pagination.total_pages > 1 && <VaovaoPager pagination={resource.data.pagination} onPage={setPage}/>}
    </>}
  </section>
}
export function VaovaoFeatured() {
  const { user } = useAuth()
  return <Featured key={`${user?.compte.id}/${user?.compte.role}`}/>
}
