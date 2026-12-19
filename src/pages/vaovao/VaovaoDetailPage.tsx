import { VaovaoAuthor } from '../../components/vaovao/VaovaoAuthor'
import { Archive, ArrowLeft, CalendarDays, FileText, List, LockKeyhole, Paperclip, Star, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { recordVaovaoConsultation } from '../../api/vaovao'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../../api/apiClient'
import { decideVaovao, deleteVaovao, getVaovaoArticle, getVaovaoSubmission, getVaovaoPublication } from '../../api/vaovao'
import { VaovaoPublicationReading } from '../../components/vaovao/VaovaoPublicationReading'
import { VaovaoReasons } from '../../components/vaovao/VaovaoReasons'
import { VaovaoComments } from '../../components/vaovao/VaovaoComments'
import { VaovaoFeatureManager } from '../../components/vaovao/VaovaoFeature'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import type { VaovaoArticle, VaovaoDecision } from '../../types/vaovao'
import { canManageVaovaoArticle, isVaovaoManager, requiresVaovaoReload, vaovaoErrorFields } from '../../components/vaovao/vaovaoHelpers'
import { VaovaoArticleContent, VaovaoCategoryPill, VaovaoConfirmButton, VaovaoDate, VaovaoDownload, VaovaoFeedback, VaovaoFieldError, VaovaoLoadState, VaovaoPinInput, VaovaoProtectedImage, VaovaoShell, VaovaoStatusBadge } from '../../components/vaovao/VaovaoShared'

function DecisionForm({ article, reload, done, initialAction = '' }: { article: VaovaoArticle; reload: () => void; done: () => Promise<void>; initialAction?: VaovaoDecision | '' }) {
  const { t } = useLanguage()
  const [action, setAction] = useState<VaovaoDecision | ''>(initialAction)
  const [pin, setPin] = useState('')
  const [motif, setMotif] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [fields, setFields] = useState<string[]>([])
  const [needsReload, setNeedsReload] = useState(false)
  const mutex = useRef(false)
  const [open, setOpen] = useState(!!initialAction)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) {
      dialog.current.showModal()
      dialog.current.querySelector<HTMLInputElement>('.vaovao-pin-slots input')?.focus()
    }
  }, [open])
  function close() {
    if (mutex.current) return
    dialog.current?.close()
    setOpen(false); setPin(''); setError(null); setFields([])
  }
  async function decide() {
    if (mutex.current || needsReload) return
    const missing = [!action ? 'decision' : '', !/^\d{6}$/.test(pin) ? 'pin' : '', action !== 'approbation' && !motif.trim() ? 'motif' : ''].filter(Boolean)
    if (missing.length) { setFields(missing); setError(t('vaovao.invalid')); return }
    if (!action || article.numero_soumission == null) return
    mutex.current = true; setBusy(true); setError(null); setFields([])
    try {
      await decideVaovao(article.id, article.numero_soumission, action, article.revision, pin, motif.trim())
      dialog.current?.close(); setOpen(false); setPin(''); await done()
    } catch (failure) {
      setError(failure); setFields(vaovaoErrorFields(failure))
      if (requiresVaovaoReload(failure) && !(failure instanceof ApiError && failure.response?.code === 'VAOVAO_PIN_UNAVAILABLE')) setNeedsReload(true)
    } finally { setPin(''); setBusy(false); mutex.current = false }
  }
  return <section className="vaovao-card vaovao-decision-card"><h2>{t('vaovao.decisionTitle')}</h2>
    <label>{t('vaovao.decision')}<select value={action} disabled={busy} onChange={(event) => setAction(event.target.value as VaovaoDecision | '')}>
      <option value="">{t('vaovao.chooseDecision')}</option><option value="approbation">{t('vaovao.approve')}</option>
      <option value="refus">{t('vaovao.refuse')}</option><option value="correction">{t('vaovao.correction')}</option>
    </select></label>
    {needsReload && <button type="button" onClick={reload}>{t('vaovao.reload')}</button>}
    <button type="button" className="vaovao-primary" disabled={needsReload || !action} onClick={() => setOpen(true)}>{t('vaovao.reference.confirm')}</button>
    {open && <dialog ref={dialog} className="vaovao-pin-dialog" aria-labelledby="vaovao-pin-dialog-title"
      onCancel={event => { event.preventDefault(); close() }}>
      <button type="button" className="vaovao-dialog-close" aria-label={t('vaovao.reference.cancel')} disabled={busy} onClick={close}><X size={18}/></button>
      <span className="vaovao-tone BROUILLON"><LockKeyhole size={28}/></span>
      <h2 id="vaovao-pin-dialog-title">{t('vaovao.reference.pinTitle')}</h2>
      <p className="vaovao-hint">{t('vaovao.pinHint')}</p><VaovaoFeedback error={error}/>
      <form className="vaovao-form" noValidate autoComplete="off" onSubmit={event => { event.preventDefault(); void decide() }}>
        <fieldset disabled={busy} className="vaovao-form">
          {action && action !== 'approbation' && <label>{t('vaovao.fields.motif')}<textarea value={motif} maxLength={5000} aria-invalid={fields.includes('motif')} aria-describedby={fields.includes('motif') ? 'vao-error-motif' : undefined} onChange={event => setMotif(event.target.value)}/><VaovaoFieldError name="motif" errors={fields}/></label>}
          <VaovaoPinInput value={pin} onChange={setPin} invalid={fields.includes('pin')}/>
          <VaovaoFieldError name="pin" errors={fields}/>
          <div className="vaovao-dialog-actions">
            <button type="button" onClick={close}>{t('vaovao.reference.cancel')}</button>
            <button type="submit" className="vaovao-primary" disabled={needsReload || !action}>{busy ? t('vaovao.busy') : t('vaovao.reference.confirm')}</button>
          </div>
        </fieldset>
      </form>
    </dialog>}
  </section>
}

export function VaovaoReviewPreview({ id, number, action, close, done }: { id: string; number: number; action: VaovaoDecision | ''; close: () => void; done: () => Promise<void> }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const load = useCallback(() => getVaovaoSubmission(id, String(number)), [id, number])
  const resource = useVaovaoResource(load)
  const article = resource.data
  const preview = useRef<HTMLElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!article || action || !preview.current || getComputedStyle(preview.current).gridColumnStart !== '1') return
    back.current?.focus({ preventScroll: true })
    preview.current.scrollIntoView({ block: 'start' })
  }, [action, article])
  if (!isVaovaoManager(user?.compte.role)) return null
  const cover = article?.medias.find(media => media.type_media === 'IMAGE')
  return <aside ref={preview} className="vaovao-rail vaovao-review-preview">
    <VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && article && <>
      <section className="vaovao-card vaovao-review-summary">
        <button ref={back} className="vaovao-review-back" type="button" onClick={close}><ArrowLeft size={16} aria-hidden="true"/>{t('vaovao.reference.backQueue')}</button>
        {cover && <div className="vaovao-preview-cover">
          <VaovaoProtectedImage articleId={id} media={cover} number={number}/>
          {article.categorie_libelle && <VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle}/>}
        </div>}
        <h2>{article.titre}</h2><VaovaoAuthor auteur={article.auteur}/>
        <p className="vaovao-hint">{t('vaovao.submissionNumber')} {number} · {t('vaovao.exactSubmission')}</p>
        <p>{article.resume}</p>
        {article.medias.length > 0 && <div className="vaovao-review-files">
          <h3>{t('vaovao.reference.attachment')} ({article.medias.length})</h3>
          {article.medias.map(media => <div key={media.id} className="vaovao-preview-attachment"><FileText size={18} aria-hidden="true"/><VaovaoDownload articleId={id} media={media} number={number}/></div>)}
        </div>}
        <div className="vaovao-review-preview-footer">
          <VaovaoStatusBadge status={article.statut}/>
          <Link className="vaovao-button" to={`/vaovao/admin/${id}/soumissions/${number}`}>{t('vaovao.open')}</Link>
        </div>
      </section>
      {article.statut === 'EN_ATTENTE' && article.numero_soumission === article.numero_derniere_soumission &&
        <DecisionForm key={article.revision} article={article} initialAction={action} reload={() => void resource.reload()} done={done}/>}
    </>}
  </aside>
}

function Detail({ id, number, administrative, published }: { id: string; number?: string; administrative: boolean; published: boolean }) {
  const { t, language } = useLanguage()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [success, setSuccess] = useState(location.state?.submitted ? t('vaovao.submitted') : '')
  const mutex = useRef(false)
  const loader = useCallback(() => published ? getVaovaoPublication(id, language) : administrative && number ? getVaovaoSubmission(id, number) : getVaovaoArticle(id), [id, number, administrative, published, language])
  const resource = useVaovaoResource(loader)
  const manager = isVaovaoManager(user?.compte.role)
  const article = resource.data
  const managementVisible = canManageVaovaoArticle(user?.compte, article?.id_compte_auteur)
  const archiveDetail = published && article?.statut === 'ARCHIVE'
  const viewedId = !administrative && !resource.loading && !resource.error && article?.source === 'SOUMISSION'
    && article.numero_soumission === article.numero_derniere_soumission
    && ['PUBLIE', 'ARCHIVE'].includes(article.statut) ? article.id : undefined
  useEffect(() => {
    if (viewedId) void recordVaovaoConsultation(viewedId).catch(() => {
      // Statistics availability must not interrupt reading the publication.
    })
  }, [viewedId])
  async function remove(pin?: string) {
    if (!article || mutex.current) return
    mutex.current = true; setBusy(true); setError(null)
    try {
      await deleteVaovao(article.id, article.revision, pin)
      navigate(manager ? `/vaovao/admin/${article.id}/historique` : '/vaovao/mes', { replace: true })
    } catch (failure) { setError(failure) } finally { mutex.current = false; setBusy(false) }
  }
  if (published || !administrative) return <VaovaoShell screen={published ? 'detail-reference vaovao-publication-model-b vaovao-magazine-reader' : 'detail-reference vaovao-publication-model-b'} title={t('vaovao.detailTitle')}>
    <VaovaoFeedback error={error} success={success}/><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && article && <div className="vaovao-reference-columns"><div>
      <section className="vaovao-card vaovao-detail-main">
        <Link className="vaovao-detail-back" to={published ? (archiveDetail ? '/vaovao/archives' : '/vaovao') : '/vaovao/mes'}><ArrowLeft size={16} aria-hidden="true"/>{t(published ? (archiveDetail ? 'vaovao.reading.backArchives' : 'vaovao.reference.backNews') : 'vaovao.reading.backMine')}</Link>
        <div className="vaovao-detail-flags">{article.categorie_libelle && <VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle}/>}<VaovaoStatusBadge status={article.statut}/></div>
        <VaovaoPublicationReading article={article}/>
        {managementVisible && <details className="vaovao-publication-management"><summary>{t('vaovao.reading.management')}</summary>
          {!published && <p className="vaovao-meta">{t(article.source === 'SOUMISSION' ? 'vaovao.exactSubmission' : 'vaovao.savedCopy')}</p>}
          <p>{article.numero_soumission != null && <>{t('vaovao.submissionNumber')} {article.numero_soumission} · </>}{t('vaovao.revision')} {article.revision}</p>
          <div className="vaovao-detail-dates">
            {article.date_archivage_prevue && <p>{t('vaovao.archiveOn')} · <VaovaoDate value={article.date_archivage_prevue}/></p>}
            {article.date_archivage && <p>{t('vaovao.archivedOn')} · <VaovaoDate value={article.date_archivage}/></p>}
          </div>
          <div className="vaovao-actions">{article.actions.modifier && <Link className="vaovao-button" to={`/vaovao/${id}/modifier`}>{t('vaovao.edit')}</Link>}
            {manager && <Link className="vaovao-button" to={`/vaovao/admin/${id}/historique`}>{t('vaovao.journalLink')}</Link>}
            {article.actions.supprimer && <VaovaoConfirmButton className="vaovao-danger" disabled={busy} pinRequired={article.actions.supprimer_pin_requis} message={t('vaovao.deleteConfirm')} onConfirm={pin => void remove(pin)}>{t('vaovao.delete')}</VaovaoConfirmButton>}
          </div>
          {article.numero_derniere_soumission != null && article.id_compte_auteur === user?.compte.id && <VaovaoReasons id={article.id}/>}
          {manager && article.source === 'SOUMISSION' && article.statut === 'PUBLIE' && <VaovaoFeatureManager id={article.id}/>}
        </details>}
      </section>
      {article.source === 'SOUMISSION' && ['PUBLIE', 'ARCHIVE'].includes(article.statut) && <VaovaoComments id={article.id} archived={article.statut === 'ARCHIVE'}/>}
    </div>{!published && <aside className="vaovao-rail">
      {article.date_publication && <section className="vaovao-card vaovao-counter"><span className={`vaovao-tone ${article.statut}`}><Archive size={25} aria-hidden="true"/></span><span>{t('vaovao.publishedOn')}<strong className="vaovao-small-count"><VaovaoDate value={article.date_publication}/></strong></span></section>}
      <section className="vaovao-card"><h2><Star size={20} aria-hidden="true"/> {t('vaovao.feature.title')}</h2><Link to="/vaovao#vaovao-featured">{t('vaovao.reference.openList')} →</Link></section>
    </aside>}</div>}
  </VaovaoShell>
  const cover = published ? article?.medias.find(media => media.type_media === 'IMAGE') : undefined
  const gallery = published ? article?.medias.filter(media => media.type_media === 'IMAGE' && media.id !== cover?.id) : undefined
  return <VaovaoShell screen="detail-reference" title={t('vaovao.detailTitle')}>
    <VaovaoFeedback error={error} success={success}/><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && article && <div className="vaovao-reference-columns"><div>
      <section className="vaovao-card vaovao-detail-main">
        {published && <Link className="vaovao-detail-back" to="/vaovao"><ArrowLeft size={16} aria-hidden="true"/>{t('vaovao.reference.backNews')}</Link>}
        <div className="vaovao-detail-flags">
          {article.categorie_libelle && <VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle}/>}
          <VaovaoStatusBadge status={article.statut}/>
        </div>
        <VaovaoArticleContent article={article} lead={<><VaovaoAuthor auteur={article.auteur}/>{published ? <>
          <div className="vaovao-detail-meta">
            {article.date_publication && <span><CalendarDays size={15} aria-hidden="true"/><VaovaoDate value={article.date_publication}/></span>}
            <span>{t('vaovao.exactSubmission')} · {article.numero_soumission} · {t('vaovao.revision')} {article.revision}</span>
          </div>
          {cover && <div className="vaovao-detail-cover"><VaovaoProtectedImage articleId={id} media={cover} number={article.numero_soumission}/></div>}
        </> : <div className="vaovao-detail-meta">
          {article.source === 'SOUMISSION' && <span>{t('vaovao.exactSubmission')}</span>}
          <span>{t('vaovao.revision')} {article.revision}{article.numero_soumission != null && ` · ${t('vaovao.submissionNumber')} ${article.numero_soumission}`}</span>
        </div>}</>}/>
        {!!gallery?.length && <section><h2>{t('vaovao.mediaTitle')}</h2><div className="vaovao-gallery">
          {gallery.map(media => <VaovaoProtectedImage key={media.id} articleId={id} media={media} number={article.numero_soumission}/>)}
        </div></section>}
        {published && <div className="vaovao-actions vaovao-detail-actions">
          <Link className="vaovao-button" to="/vaovao"><List size={18} aria-hidden="true"/>{t('vaovao.reference.openList')}</Link>
        </div>}
        <div className="vaovao-detail-dates">
          {!published && article.date_publication && <p>{t('vaovao.publishedOn')} · <VaovaoDate value={article.date_publication}/></p>}
          {article.date_archivage_prevue && <p>{t('vaovao.archiveOn')} · <VaovaoDate value={article.date_archivage_prevue}/></p>}
          {article.date_archivage && <p>{t('vaovao.archivedOn')} · <VaovaoDate value={article.date_archivage}/></p>}
        </div>
        <div className="vaovao-actions">{article.actions.modifier && <Link className="vaovao-button" to={`/vaovao/${id}/modifier`}>{t('vaovao.edit')}</Link>}
          {manager && <Link className="vaovao-button" to={`/vaovao/admin/${id}/historique`}>{t('vaovao.journalLink')}</Link>}
          {article.actions.supprimer && <VaovaoConfirmButton className="vaovao-danger" disabled={busy} pinRequired={article.actions.supprimer_pin_requis} message={t('vaovao.deleteConfirm')} onConfirm={pin => void remove(pin)}>{t('vaovao.delete')}</VaovaoConfirmButton>}
        </div>
      </section>
      {article.numero_derniere_soumission != null && article.id_compte_auteur === user?.compte.id && <section className="vaovao-card"><VaovaoReasons id={article.id}/></section>}
      {article.medias.length > 0 && <section className="vaovao-card vaovao-detail-files"><h2><Paperclip size={19} aria-hidden="true"/>{t('vaovao.mediaTitle')}</h2><p className="vaovao-hint">{t('vaovao.mediaPrivate')}</p>
        <div className="vaovao-detail-file-grid">{article.medias.map((media) => <div className="vaovao-media" key={media.id}>
          <FileText size={17} aria-hidden="true"/><VaovaoDownload articleId={id} media={media} number={article.numero_soumission}/>
        </div>)}</div>
      </section>}
      {article.source === 'SOUMISSION' && ['PUBLIE', 'ARCHIVE'].includes(article.statut) && <VaovaoComments id={article.id} archived={article.statut === 'ARCHIVE'}/>}
      {manager && article.source === 'SOUMISSION' && article.statut === 'PUBLIE' && <VaovaoFeatureManager id={article.id}/>}
      {administrative && manager && (article.statut === 'EN_ATTENTE' && article.numero_soumission === article.numero_derniere_soumission
        ? <DecisionForm key={`${article.id}/${article.revision}/${article.numero_soumission}`} article={article} reload={() => void resource.reload()} done={async () => { setSuccess(t('vaovao.decided')); await resource.reload() }}/>
        : <p className="vaovao-notice">{t('vaovao.oldSubmission')}</p>)}
    </div>{published && <aside className="vaovao-rail">
      <section className="vaovao-card vaovao-counter">
        <span className={`vaovao-tone ${article.statut === 'ARCHIVE' ? 'ARCHIVE' : 'PUBLIE'}`}>
          {article.statut === 'ARCHIVE' ? <Archive size={25} aria-hidden="true"/> : <FileText size={25} aria-hidden="true"/>}
        </span>
        <span>{t('vaovao.publishedOn')}<strong className="vaovao-small-count"><VaovaoDate value={article.date_publication}/></strong></span>
      </section>
      <section className="vaovao-card"><h2><Star size={20}/> {t('vaovao.feature.title')}</h2><Link to="/vaovao#vaovao-featured">{t('vaovao.reference.openList')} →</Link></section>
      <section className="vaovao-card"><h2>{t('vaovao.reference.related')}</h2><p>{t('vaovao.reference.unavailable')}</p><Link to="/vaovao">{t('vaovao.reference.openList')} →</Link></section>
    </aside>}</div>}
  </VaovaoShell>
}

export function VaovaoDetailPage({ administrative = false, published = false }: { administrative?: boolean; published?: boolean }) {
  const { id = '', numero } = useParams()
  const { user } = useAuth()
  return <Detail key={`${id}/${numero}/${user?.compte.id}/${user?.compte.role}/${administrative}/${published}`} id={id} number={numero} administrative={administrative} published={published}/>
}
