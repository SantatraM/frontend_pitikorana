import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronLeft, ChevronRight, ClipboardList, Inbox, ListFilter, LoaderCircle, RotateCcw, Search, ShieldCheck, TriangleAlert } from 'lucide-react'
import { recoveryAdminPost, recoveryErrorText, recoveryList } from '../../api/passwordRecovery'
import { useLanguage } from '../../hooks/useLanguage'
import type { RecoveryList, RecoveryState } from '../../types/passwordRecovery'
import './PasswordRecoveryList.css'

const states: RecoveryState[] = ['EN_ATTENTE','APPROUVEE','CODE_EMIS','AUTORISEE','EN_EXECUTION','UTILISEE','REFUSEE','EXPIREE','BLOQUEE','ANNULEE','A_RECONCILIER']
type RequestRow = RecoveryList['demandes'][number]
type Snapshot = { key: string; data?: RecoveryList; error?: unknown }
const tone = (state: RecoveryState) => state === 'UTILISEE' ? 'success' : ['REFUSEE','BLOQUEE','A_RECONCILIER'].includes(state) ? 'attention' : ['EXPIREE','ANNULEE'].includes(state) ? 'neutral' : state === 'EN_ATTENTE' ? 'pending' : 'progress'

export function PasswordRecoveryListPage() {
  const { t, language } = useLanguage()
  const [search, setSearch] = useState('')
  const [state, setState] = useState('')
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [purging, setPurging] = useState(false)
  const [actionError, setActionError] = useState<unknown>(null)
  const purgePending = useRef(false)
  const query = new URLSearchParams({ recherche: search, etat: state, page: String(page) }).toString()
  const key = query + ':' + revision
  const current = snapshot?.key === key ? snapshot : null
  const loading = current === null
  const data = current?.data ?? null
  const loadError = current?.error ?? null
  const filtered = search.trim() !== '' || state !== ''
  const resettable = search !== '' || state !== '' || page !== 1
  const number = (value: number) => new Intl.NumberFormat(language === 'mg' ? 'mg-MG' : 'fr-FR').format(value)

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void recoveryList(query, controller.signal).then(response => {
        if (controller.signal.aborted) return
        if (!response.data) throw new Error('unavailable')
        setSnapshot({ key, data: response.data })
      }).catch(error => {
        if (!controller.signal.aborted) setSnapshot({ key, error: error ?? new Error('unavailable') })
      })
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query, key])

  function resetFilters() { setSearch(''); setState(''); setPage(1) }
  async function purge() {
    if (purgePending.current || !window.confirm(t('recovery.purgeConfirm'))) return
    purgePending.current = true; setPurging(true); setActionError(null)
    try { await recoveryAdminPost('/admin/purger', {}); setRevision(value => value + 1) }
    catch (error) { setActionError(error) }
    finally { purgePending.current = false; setPurging(false) }
  }
  function date(value: string) {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? t('recovery.list.notProvided') : new Intl.DateTimeFormat(language === 'mg' ? 'mg-MG' : 'fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(parsed)
  }
  function member(row: RequestRow) {
    return [row.declaration.prenom, row.declaration.nom].filter(Boolean).join(' ').trim() || t(row.date_purge ? 'recovery.purged' : 'recovery.list.memberMissing')
  }
  const badge = (row: RequestRow) => <span className={`recovery-list-badge is-${tone(row.etat)}`}><i aria-hidden="true" />{t(`recovery.states.${row.etat}`)}</span>
  const detail = (row: RequestRow) => <Link className="recovery-list-detail" to={'/admin/reinitialisations/' + row.id} aria-label={`${t('recovery.list.viewDetail')} — ${row.id}`}>{t('recovery.list.viewDetail')}<ArrowUpRight size={15} aria-hidden="true" /></Link>
  const start = data?.demandes.length ? (data.page - 1) * 20 + 1 : 0
  const end = data?.demandes.length ? start + data.demandes.length - 1 : 0

  return <section className="recovery-admin recovery-list-page" data-recovery-admin-list>
    <header className="recovery-list-heading"><div><p className="recovery-list-eyebrow"><ShieldCheck size={15} aria-hidden="true" />{t('recovery.list.adminArea')}</p><h1>{t('recovery.adminTitle')}</h1><p>{t('recovery.list.subtitle')}</p></div><button type="button" className="recovery-list-refresh" disabled={loading || purging} onClick={() => setRevision(value => value + 1)}><RotateCcw size={16} aria-hidden="true" />{t('recovery.list.refresh')}</button></header>
    <div className="recovery-list-metrics" aria-label={t('recovery.list.counts')} aria-busy={loading}>
      <article><span className="recovery-list-metric-icon"><ClipboardList aria-hidden="true" /></span><div><span>{t(filtered ? 'recovery.list.matchingRequests' : 'recovery.list.totalRequests')}</span><strong>{data ? number(data.total) : '—'}</strong></div></article>
      <article><span className="recovery-list-metric-icon is-muted"><ListFilter aria-hidden="true" /></span><div><span>{t('recovery.list.onThisPage')}</span><strong>{data ? number(data.demandes.length) : '—'}</strong></div></article>
    </div>
    <section className="recovery-list-panel" aria-label={t('recovery.list.requestsList')}>
      <div className="recovery-admin-filters recovery-list-filters">
        <label className="recovery-list-search"><span>{t('recovery.list.searchLabel')}</span><span className="recovery-list-search-control"><Search size={18} aria-hidden="true" /><input value={search} maxLength={100} placeholder={t('recovery.list.searchPlaceholder')} onChange={event => { setSearch(event.target.value); setPage(1) }} /></span></label>
        <label className="recovery-list-select"><span>{t('recovery.state')}</span><select value={state} onChange={event => { setState(event.target.value); setPage(1) }}><option value="">{t('recovery.allStates')}</option>{states.map(value => <option key={value} value={value}>{t(`recovery.states.${value}`)}</option>)}</select></label>
        <button className="recovery-list-reset" type="button" disabled={!resettable} onClick={resetFilters}><RotateCcw size={16} aria-hidden="true" />{t('recovery.list.reset')}</button>
      </div>
      <div className="recovery-list-results" role="status" aria-live="polite">{loading ? t('recovery.loading') : data ? <><strong>{number(data.total)}</strong> {t(data.total === 1 ? 'recovery.list.result' : 'recovery.list.results')}<span>{t('recovery.list.filterScope')}</span></> : t('recovery.list.loadFailed')}</div>
      {loading ? <div className="recovery-list-state" data-recovery-list-loading><LoaderCircle className="recovery-list-spin" size={26} aria-hidden="true" /><p>{t('recovery.loading')}</p><div className="recovery-list-skeleton" aria-hidden="true">{[0,1,2].map(row => <span key={row} />)}</div></div>
        : loadError !== null ? <div className="recovery-list-state is-error" role="alert"><TriangleAlert size={27} aria-hidden="true" /><h2>{t('recovery.list.loadFailed')}</h2><p>{recoveryErrorText(loadError, t)}</p><button type="button" className="recovery-list-retry" onClick={() => setRevision(value => value + 1)}><RotateCcw size={16} aria-hidden="true" />{t('recovery.list.retry')}</button></div>
        : data?.demandes.length ? <>
          <div className="recovery-list-table-container"><table className="recovery-list-table"><caption className="recovery-list-sr-only">{t('recovery.list.requestsList')}</caption><colgroup><col className="col-reference" /><col className="col-member" /><col className="col-date" /><col className="col-status" /><col className="col-actions" /></colgroup><thead><tr><th scope="col">{t('recovery.reference')}</th><th scope="col">{t('recovery.list.member')}</th><th scope="col">{t('recovery.list.created')}</th><th scope="col">{t('recovery.state')}</th><th scope="col">{t('recovery.actions')}</th></tr></thead><tbody>{data.demandes.map(row => <tr key={row.id}><td><code>{row.id}</code></td><td><strong className="recovery-list-member">{member(row)}</strong>{(row.declaration.nom || row.declaration.prenom) && <small>{t('recovery.list.declaredIdentity')}</small>}</td><td>{date(row.date_creation)}</td><td>{badge(row)}</td><td>{detail(row)}</td></tr>)}</tbody></table></div>
          <div className="recovery-admin-list recovery-list-mobile">{data.demandes.map(row => <article key={row.id}><header><strong className="recovery-list-member">{member(row)}</strong>{badge(row)}</header><dl><div><dt>{t('recovery.reference')}</dt><dd><code>{row.id}</code></dd></div><div><dt>{t('recovery.list.created')}</dt><dd>{date(row.date_creation)}</dd></div></dl>{detail(row)}</article>)}</div>
        </> : <div className="recovery-list-state" data-recovery-list-empty><Inbox size={32} aria-hidden="true" /><h2>{t(filtered ? 'recovery.list.noMatches' : 'recovery.list.noRequests')}</h2><p>{t(filtered ? 'recovery.list.adjustFilters' : 'recovery.list.emptyHelp')}</p>{resettable && <button type="button" className="recovery-list-retry" onClick={resetFilters}>{t('recovery.list.reset')}</button>}</div>}
      {data && <footer className="recovery-admin-pagination recovery-list-pagination"><span className="recovery-list-page-number">{t('recovery.page')} {number(data.page)} / {number(Math.max(1, data.total_pages))}</span><p>{t('recovery.list.showing')} <strong>{number(start)}–{number(end)}</strong> {t('recovery.list.of')} <strong>{number(data.total)}</strong></p><div><button type="button" aria-label={t('recovery.previous')} disabled={loading || data.page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={17} aria-hidden="true" /><span>{t('recovery.previous')}</span></button><button type="button" aria-label={t('recovery.next')} disabled={loading || data.page >= data.total_pages} onClick={() => setPage(value => value + 1)}><span>{t('recovery.next')}</span><ChevronRight size={17} aria-hidden="true" /></button></div></footer>}
    </section>
    <aside className="recovery-list-maintenance"><div><ShieldCheck size={17} aria-hidden="true" /><p>{t('recovery.list.retention')}</p></div><button type="button" disabled={purging || loading || loadError !== null} onClick={() => void purge()}>{t(purging ? 'recovery.working' : 'recovery.purge')}</button>{actionError !== null && <p className="recovery-error" role="alert">{recoveryErrorText(actionError,t)}</p>}</aside>
  </section>
}
