import { VaovaoAuthor } from '../../components/vaovao/VaovaoAuthor'
import { Archive, CircleHelp, CircleX, Clock3, EllipsisVertical, FileText, Paperclip, RotateCcw, Search, SquarePen } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { deleteVaovao, getMyVaovao, getPendingVaovao, getVaovaoCategories } from '../../api/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import { VAOVAO_STATUSES } from '../../types/vaovao'
import type { VaovaoDecision, VaovaoItem, VaovaoPendingItem } from '../../types/vaovao'
import { VaovaoReasons } from '../../components/vaovao/VaovaoReasons'
import { VaovaoCategoryPill, VaovaoConfirmButton, VaovaoDate, VaovaoDateLines, VaovaoFeedback, VaovaoLoadState, VaovaoPager, VaovaoShell, VaovaoStatusBadge, VaovaoThumbnail } from '../../components/vaovao/VaovaoShared'

import { VaovaoReviewPreview } from './VaovaoDetailPage'

const statusCards = [
  { value: 'BROUILLON', Icon: FileText },
  { value: 'EN_ATTENTE', Icon: Clock3 },
  { value: 'PUBLIE', Icon: FileText },
  { value: 'REFUSE', Icon: CircleX },
  { value: 'ARCHIVE', Icon: Archive },
] as const

function MyArticles() {
  const { t, language } = useLanguage()
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const mutex = useRef(false)
  const [error, setError] = useState<unknown>(null)
  const [success, setSuccess] = useState('')
  const loader = useCallback(() => getMyVaovao(page, search, status, language), [page, search, status, language])
  const resource = useVaovaoResource(loader)
  const categoryLoader = useCallback(() => getVaovaoCategories(language, true), [language])
  const categories = useVaovaoResource(categoryLoader)
  const countLoader = useCallback(() => Promise.allSettled(statusCards.map(({ value }) =>
    getMyVaovao(1, '', value, language))), [language])
  const counts = useVaovaoResource(countLoader)
  async function remove(article: VaovaoItem, pin?: string) {
    if (mutex.current) return
    mutex.current = true; setBusy(true); setError(null); setSuccess('')
    try {
      await deleteVaovao(article.id, article.revision, pin)
      setSuccess(t('vaovao.deleted')); void counts.reload()
      if (resource.data?.articles.length === 1 && page > 1) setPage(page - 1)
      else await resource.reload()
    } catch (failure) { setError(failure) } finally { mutex.current = false; setBusy(false) }
  }
  return <VaovaoShell screen="mine-reference" title={t('vaovao.reference.mineTitle')}>
    <div className="vaovao-reference-columns"><div>
    <div className="vaovao-mine-counters">{statusCards.map(({ value, Icon }, index) => {
      const result = counts.data?.[index]
      const count = result?.status === 'fulfilled' ? result.value.pagination.total : undefined
      return <button className="vaovao-card vaovao-counter" key={value} type="button" aria-pressed={status === value}
        onClick={() => { setPage(1); setStatus(status === value ? '' : value) }}>
      <span className={`vaovao-tone ${value}`}><Icon size={24} aria-hidden="true"/></span>
        <span>{t(`vaovao.statuses.${value}`)}<strong>{count ?? (counts.loading ? '…' : t('vaovao.reference.unavailable'))}</strong></span>
      </button>
    })}</div>
    <form className="vaovao-filters" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(query.trim()) }}>
      <label>{t('vaovao.search')}<input type="search" value={query} maxLength={200} onChange={(event) => setQuery(event.target.value)}/></label>
      <label>{t('vaovao.allStatuses')}<select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value) }}><option value="">{t('vaovao.allStatuses')}</option>
        {VAOVAO_STATUSES.map((value) => <option key={value} value={value}>{t(`vaovao.statuses.${value}`)}</option>)}
      </select></label><button className="vaovao-primary" type="submit"><Search size={16} aria-hidden="true"/>{t('vaovao.search')}</button>
      <button type="button" onClick={() => { setPage(1); setQuery(''); setSearch(''); setStatus('') }}><RotateCcw size={16} aria-hidden="true"/>{t('vaovao.resetFilters')}</button>
    </form>
    <VaovaoFeedback error={error} success={success}/><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && resource.data && <>
      {!resource.data.articles.length && <p className="vaovao-card">{t('vaovao.empty')}</p>}
      <div className="vaovao-reference-table vaovao-mine-table" role="region" tabIndex={0} aria-label={t('vaovao.mine')}><table role="table">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">{t('vaovao.fields.titre')}</th><th scope="col" role="columnheader">{t('vaovao.fields.id_categorie')}</th>
          <th scope="col" role="columnheader">{t('vaovao.reference.created')}</th><th scope="col" role="columnheader">{t('vaovao.reference.updated')}</th>
          <th scope="col" role="columnheader">{t('vaovao.stats.status')}</th><th scope="col" role="columnheader">{t('vaovao.reference.actions')}</th></tr></thead>
        <tbody role="rowgroup">{resource.data.articles.map(article => {
          const category = categories.data?.find(item => item.id === article.id_categorie)
          return <tr key={article.id} role="row"><th scope="row" role="rowheader" className="vaovao-mine-article"><div className="vaovao-table-article"><VaovaoThumbnail publication={{ id: article.id, numero_soumission: article.numero_derniere_soumission ?? 0, context: 'article', revision: article.revision }}/><div>
            <Link to={`/vaovao/${article.id}`}>{article.titre || t('vaovao.newArticle')}</Link><VaovaoAuthor auteur={article.auteur}/><p>{article.resume}</p>
          </div></div></th>
          <td role="cell"><span className="vaovao-mine-mobile-label" aria-hidden="true">{t('vaovao.fields.id_categorie')}</span>{category ? <VaovaoCategoryPill code={category.code} label={category.libelle}/> : '—'}</td>
          <td role="cell"><span className="vaovao-mine-mobile-label" aria-hidden="true">{t('vaovao.reference.created')}</span><VaovaoDate value={article.date_creation}/></td>
          <td role="cell"><span className="vaovao-mine-mobile-label" aria-hidden="true">{t('vaovao.reference.updated')}</span><VaovaoDate value={article.date_modification}/></td>
          <td role="cell"><span className="vaovao-mine-mobile-label" aria-hidden="true">{t('vaovao.stats.status')}</span><VaovaoStatusBadge status={article.statut}/></td>
          <td role="cell" className="vaovao-mine-action-cell"><div className="vaovao-table-actions"><Link className="vaovao-button" to={`/vaovao/${article.id}`}>{t('vaovao.open')}</Link>
            {(article.actions.modifier || article.actions.supprimer || article.numero_derniere_soumission != null) &&
              <details><summary aria-label={t('vaovao.reference.actions')}><EllipsisVertical size={18} aria-hidden="true"/></summary><div>
                {article.actions.modifier && <Link className="vaovao-button" to={`/vaovao/${article.id}/modifier`}>{t('vaovao.edit')}</Link>}
                {article.actions.supprimer && <VaovaoConfirmButton className="vaovao-danger" disabled={busy} pinRequired={article.actions.supprimer_pin_requis} message={t('vaovao.deleteConfirm')} onConfirm={pin => void remove(article, pin)}>{t('vaovao.delete')}</VaovaoConfirmButton>}
                {article.numero_derniere_soumission != null && <VaovaoReasons id={article.id}/>}
              </div></details>}
          </div></td></tr>
        })}</tbody>
      </table></div>
      <VaovaoPager pagination={resource.data.pagination} onPage={setPage} disabled={busy}/>
    </>}
    </div><aside className="vaovao-rail">
      <Link className="vaovao-button vaovao-primary vaovao-rail-action" to="/vaovao/nouveau"><SquarePen size={20}/>{t('vaovao.createTitle')}</Link>
      <section className="vaovao-card vaovao-status-help"><h2>{t('vaovao.reference.statusHelp')}</h2>
        {VAOVAO_STATUSES.map(value => <div key={value}><VaovaoStatusBadge status={value}/>
          {value === 'BROUILLON' && <p>{t('vaovao.reference.draftHint')}</p>}
          {value === 'EN_ATTENTE' && <p>{t('vaovao.reference.pendingHint')}</p>}
          {value === 'PUBLIE' && <p>{t('vaovao.reference.publishedHint')}</p>}
        </div>)}
      </section>
      <section className="vaovao-card"><h2><CircleHelp size={18}/> {t('vaovao.reference.help')}</h2><p>{t('vaovao.fieldHint')}</p></section>
    </aside></div>
  </VaovaoShell>
}

function PendingArticles() {
  const { t, language } = useLanguage()
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [journalId, setJournalId] = useState('')
  const [journalError, setJournalError] = useState(false)
  const loader = useCallback(() => getPendingVaovao(page, search, language), [page, search, language])
  const resource = useVaovaoResource(loader)
  const rowAction = useRef<HTMLElement | null>(null)
  const [selected, setSelected] = useState<{ article: VaovaoPendingItem; action: VaovaoDecision | ''; sequence: number } | null>(null)
  const preview = selected && resource.data?.articles.find(article => article.id === selected.article.id
    && article.numero_soumission === selected.article.numero_soumission)
  function select(article: VaovaoPendingItem, trigger: HTMLElement, action: VaovaoDecision | '' = '') {
    rowAction.current = trigger
    setSelected(current => ({ article, action, sequence: (current?.sequence ?? 0) + 1 }))
  }
  function closePreview() {
    setSelected(null)
    rowAction.current?.focus()
  }
  return <VaovaoShell screen="admin-reference" title={t('vaovao.reference.adminTitle')} subtitle={t('vaovao.reference.reviewIntro')}>
    <div className="vaovao-reference-columns vaovao-review-layout"><div className="vaovao-review-feed">
    <div className="vaovao-review-toolbar">
      <h2 className="vaovao-review-status"><Clock3 size={17} aria-hidden="true"/>{t('vaovao.statuses.EN_ATTENTE')} <span>{resource.data?.pagination.total ?? '—'}</span></h2>
      <form className="vaovao-filters" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(query.trim()) }}>
        <input type="search" aria-label={t('vaovao.search')} placeholder={t('vaovao.search')} maxLength={200} value={query} onChange={(event) => setQuery(event.target.value)}/>
        <button type="submit"><Search size={16} aria-hidden="true"/>{t('vaovao.search')}</button>
      </form>
    </div>
    <VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && resource.data && <>
      {!resource.data.articles.length && <p className="vaovao-card">{t('vaovao.empty')}</p>}
      <div className="vaovao-reference-table vaovao-review-table" role="region" tabIndex={0} aria-label={t('vaovao.pendingTitle')}><table role="table">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">{t('vaovao.fields.titre')}</th><th scope="col" role="columnheader">{t('vaovao.fields.id_categorie')}</th>
          <th scope="col" role="columnheader">{t('vaovao.reference.submitted')}</th>
          <th scope="col" role="columnheader">{t('vaovao.reference.attachment')}</th><th scope="col" role="columnheader">{t('vaovao.reference.actions')}</th></tr></thead>
        <tbody role="rowgroup">{resource.data.articles.map(article => <tr role="row" key={article.id} data-selected={preview?.id === article.id}>
          <th scope="row" role="rowheader" className="vaovao-review-article"><div className="vaovao-table-article"><VaovaoThumbnail publication={{ id: article.id, numero_soumission: article.numero_soumission, context: 'submission', revision: article.revision }}/><div className="vaovao-review-title"><button type="button" aria-pressed={preview?.id === article.id} className="vaovao-title-button" onClick={event => select(article, event.currentTarget)}>{article.titre}</button><VaovaoAuthor auteur={article.auteur}/></div></div></th>
          <td role="cell"><VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle}/></td>
          <td role="cell"><span className="vaovao-review-mobile-label">{t('vaovao.reference.submitted')}</span><VaovaoDateLines value={article.date_soumission}/></td>
          <td role="cell"><span className="vaovao-review-mobile-label">{t('vaovao.reference.attachment')}</span><span className="vaovao-attachment-count" title={t('vaovao.reference.unavailable')}><Paperclip size={14} aria-hidden="true"/> —</span></td>
          <td role="cell" className="vaovao-review-action-cell"><div className="vaovao-review-actions">
            <button type="button" className="vaovao-review-open" onClick={event => select(article, event.currentTarget)}>{t('vaovao.open')}</button>
            <button type="button" className="vaovao-review-correction" onClick={event => select(article, event.currentTarget, 'correction')}>{t('vaovao.correction')}</button>
            <button type="button" className="vaovao-primary vaovao-review-approve" onClick={event => select(article, event.currentTarget, 'approbation')}>{t('vaovao.approve')}</button>
            <Link className="vaovao-review-history" to={`/vaovao/admin/${article.id}/historique`}>{t('vaovao.journalLink')}</Link>
          </div></td>
        </tr>)}</tbody></table></div><VaovaoPager pagination={resource.data.pagination} onPage={setPage}/>
    </>}
    </div>{preview && selected ?
      <VaovaoReviewPreview key={`${preview.id}/${preview.numero_soumission}/${preview.revision}/${selected.sequence}`} id={preview.id} number={preview.numero_soumission}
        action={selected.action} close={closePreview} done={async () => { setSelected(null); await resource.reload() }}/> :
      <aside className="vaovao-rail vaovao-review-preview"><section className="vaovao-card"><p>{t('vaovao.reference.selectSubmission')}</p></section></aside>}
    <form className="vaovao-card vaovao-form vaovao-review-journal" onSubmit={(event) => {
      event.preventDefault()
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(journalId.trim())) { setJournalError(true); return }
      setJournalError(false); navigate(`/vaovao/admin/${journalId.trim()}/historique`)
    }}><h2>{t('vaovao.openJournal')}</h2><label>{t('vaovao.deleteId')}<input value={journalId} aria-invalid={journalError} onChange={(event) => setJournalId(event.target.value)}/></label>
      {journalError && <p className="vaovao-field-error" role="alert">{t('vaovao.fieldInvalid')}</p>}<button type="submit">{t('vaovao.journalLink')}</button>
    </form>
    </div>
  </VaovaoShell>
}

export function VaovaoListPage({ administrative = false }: { administrative?: boolean }) {
  const { user } = useAuth()
  return administrative ? <PendingArticles key={`${user?.compte.id}/${user?.compte.role}`}/> : <MyArticles key={`${user?.compte.id}/${user?.compte.role}`}/>
}
