import { SosoModuleHeading } from '../../components/sosoKevitra/SosoModuleHeading'
import './SosoKevitraContainer.css'
import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Bookmark, CircleCheck, CirclePlus, ClipboardList, Clock, FileText, Hourglass, Info, Layers, Users, Eye, Pencil, Send, Trash2, CircleX } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { deleteDraft, getMyDrafts, getMySoso, submitSoso } from '../../api/sosoKevitra'
import { ApiError } from '../../api/apiClient'
import { SosoKevitraEditor } from '../../components/sosoKevitra/SosoKevitraEditor'
import { mergePersonalSuggestions, personalSuggestionActions, personalSuggestionCounts } from '../../components/sosoKevitra/personalSuggestions'
import { SosoCategoryGlyph, SosoListStatus } from '../../components/sosoKevitra/SosoListVisuals'
import { useLanguage } from '../../hooks/useLanguage'
import { useLatestRequest } from '../../hooks/useLatestRequest'
import type { SosoMyItem } from '../../types/sosoKevitra'
import './SosoKevitra.css'
import './SosoKevitraList.css'
import './MesSosoKevitra.css'

const newSuggestionPath = '/soso-kevitra/nouveau'
const isDraft = (item: SosoMyItem) => personalSuggestionActions(item).edit

const indicators = [
  { key: 'total', icon: Layers, matches: () => true },
  { key: 'published', icon: CircleCheck, matches: (item: SosoMyItem) => item.statut.code === 'EN_CONSULTATION' },
  { key: 'studying', icon: Hourglass, matches: (item: SosoMyItem) => item.statut.code === 'A_L_ETUDE' },
  { key: 'pending', icon: Clock, matches: (item: SosoMyItem) => item.statut.code === 'EN_ATTENTE_VERIFICATION' },
  { key: 'drafts', icon: FileText, matches: isDraft },
] as const
const trackingIndicators = indicators.slice(1)
const countIndicators = [
  { key: 'sent', tone: 'total', icon: Layers, label: 'soso.minePage.annualSent' },
  { key: 'pending', tone: 'studying', icon: Clock, label: 'soso.minePage.stats.pending' },
  { key: 'accepted', tone: 'published', icon: CircleCheck, label: 'soso.minePage.accepted' },
  { key: 'refused', tone: 'refused', icon: CircleX, label: 'soso.minePage.refused' },
] as const
const tabs = [
  { key: 'all', icon: Layers },
  { key: 'processing', icon: ClipboardList },
  { key: 'drafts', icon: Bookmark },
] as const
type Tab = typeof tabs[number]['key']

export function MesSosoKevitraPage() {
  const { language, t } = useLanguage()
  const navigate = useNavigate()
  const [items, setItems] = useState<SosoMyItem[]>([])
  const [tab, setTab] = useState<Tab>('all')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [editorVersion, setEditorVersion] = useState(0)
  const { startRequest, isCurrentRequest } = useLatestRequest()

  const load = useCallback(async () => {
    const request = startRequest()
    setLoading(true)
    setLoadError('')
    try {
      const [all, drafts] = await Promise.all([getMySoso(language), getMyDrafts(language)])
      if (!isCurrentRequest(request)) return
      setItems(mergePersonalSuggestions(all.data ?? [], drafts.data ?? []))
    } catch (error) {
      if (isCurrentRequest(request)) setLoadError(error instanceof ApiError ? error.message : t('soso.loadError'))
    } finally {
      if (isCurrentRequest(request)) setLoading(false)
    }
  }, [language, t, startRequest, isCurrentRequest])

  useEffect(() => { void load() }, [load])

  const act = async (item: SosoMyItem, kind: 'submit' | 'delete') => {
    if (busy !== null) return
    const actions = personalSuggestionActions(item)
    if (kind === 'delete' ? !actions.delete : !actions.submit && !actions.resubmit) return
    if (kind === 'delete' && !window.confirm(t('soso.deleteConfirm'))) return
    setBusy(item.id)
    setActionError('')
    try {
      if (kind === 'submit') await submitSoso(item.id, language)
      else await deleteDraft(item.id)
      await load()
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : t('soso.actionError'))
    } finally {
      setBusy(null)
    }
  }

  const stats = personalSuggestionCounts(items)
  const submissionDate = new Intl.DateTimeFormat(language === 'mg' ? 'mg-MG' : 'fr-FR', {
    dateStyle: 'medium', timeZone: 'Indian/Antananarivo',
  })
  const shown = tab === 'all' ? items : items.filter(tab === 'drafts'
    ? isDraft
    : item => trackingIndicators.some(indicator => indicator.key !== 'drafts' && indicator.matches(item)))

  return (
    <section className="sk-list-page sk-mine sk-mine-dashboard soso-module-container">
      <SosoModuleHeading title={t('soso.mineComposition.title')} subtitle={t('soso.mineComposition.subtitle')} />

      {!loading && !loadError && <dl className="sk-mine-stats">
        {countIndicators.map(({ key, tone, icon: Icon, label }) => (
          <div key={key} data-tone={tone}>
            <span className="sk-mine-icon"><Icon size={24} aria-hidden="true" /></span>
            <div><dt>{t(label)}</dt><dd>{stats[key]}</dd><small>{t(key === "sent" ? "soso.mineComposition.sentHint" : key === "pending" ? "soso.mineComposition.pendingHint" : key === "accepted" ? "soso.mineComposition.acceptedHint" : "soso.mineComposition.refusedHint")}</small></div>
          </div>
        ))}
      </dl>}

      <div className="sk-mine-layout">
        <div className="sk-mine-primary-column">
          <section className="sk-mine-editor" aria-labelledby="sk-mine-editor-title">
            <header className="sk-mine-editor-heading"><span><Pencil size={23} aria-hidden="true" /></span><div><h2 id="sk-mine-editor-title">{t('soso.createTitle')}</h2><p>{t('soso.mineComposition.editorSubtitle')}</p></div></header>
            <SosoKevitraEditor key={editorVersion} stepped onCheckDrafts={() => void load()} onDone={() => {
              setEditorVersion(current => current + 1)
              void load()
            }} onCancel={() => {
              setEditorVersion(current => current + 1)
              void load()
            }} />
          </section>

        <section className="sk-mine-table-card">
          <header className="sk-mine-table-heading"><h2><ClipboardList size={21} aria-hidden="true" />{t('soso.minePage.tableTitle')}</h2>
            <label>{t('soso.mineComposition.show')}<select value={tab} onChange={event => setTab(event.target.value as Tab)}>{tabs.map(({ key }) => <option key={key} value={key}>{t(`soso.minePage.tabs.${key}`)}</option>)}</select></label>
          </header>
        <div id="sk-mine-results" className="sk-mine-results" aria-busy={loading}>
          {actionError && <p className="form-error" role="alert">{actionError}</p>}
          {loading ? <p className="sk-mine-state" role="status">{t('soso.loading')}</p>
            : loadError ? <div className="sk-mine-state">
              <p role="alert">{loadError}</p>
              <button className="sk-mine-primary" type="button" onClick={() => void load()}>{t('soso.list.retry')}</button>
            </div>
            : !shown.length ? <div className="sk-mine-state sk-mine-empty">
              <div className="sk-mine-empty-art" aria-hidden="true" />
              <h2>{t(items.length ? tab === 'drafts' ? 'soso.minePage.noDrafts' : 'soso.minePage.noProcessing' : 'soso.noMine')}</h2>
              {!items.length && <p>{t('soso.minePage.emptyHelp')}</p>}
              <Link className="sk-mine-primary" to={newSuggestionPath}><CirclePlus size={19} aria-hidden="true" />{t('soso.new')}</Link>
            </div>
            : <div className="sk-mine-table-scroll" role="region" aria-label={t('soso.minePage.tableTitle')} tabIndex={0}>
              <table className="sk-mine-table">
                <caption className="sk-mine-sr-only">{t('soso.minePage.tableTitle')}</caption>
                <thead><tr>
                  <th scope="col">{t('soso.fieldTitle')}</th>
                  <th scope="col">{t('soso.suggestionCategory')}</th>
                  <th scope="col">{t('soso.minePage.lastSubmission')}</th>
                  <th scope="col">{t('soso.list.status')}</th>
                  <th scope="col">{t('soso.minePage.rowActions')}</th>
                </tr></thead>
                <tbody>{shown.map(item => {
                  const detail = '/soso-kevitra/' + encodeURIComponent(item.id)
                  const actions = personalSuggestionActions(item)
                  return <tr key={item.id}>
                    <th scope="row"><Link to={detail}>{item.titre || '—'}</Link></th>
                    <td>{item.categorie_code ? <span className="sk-mine-category-badge" data-category={item.categorie_code}><SosoCategoryGlyph category={item.categorie_code} />{t(`soso.suggestionCategories.${item.categorie_code}`)}</span> : '—'}</td>
                    <td>{item.date_soumission
                      ? <time dateTime={item.date_soumission}>{submissionDate.format(new Date(item.date_soumission))}</time>
                      : '—'}</td>
                    <td><SosoListStatus code={item.statut.code} label={item.statut.libelle || item.statut.code} /></td>
                    <td><div className="sk-mine-row-actions">
                      <Link to={detail} title={t('soso.open')} aria-label={t('soso.open') + " · " + (item.titre || "—")}><Eye size={16} aria-hidden="true" /></Link>
                      {actions.edit && <button type="button" disabled={busy !== null} title={t('soso.edit')} aria-label={t('soso.edit')} onClick={() => navigate(detail + '/modifier')}><Pencil size={15} aria-hidden="true" /></button>}
                      {(actions.submit || actions.resubmit) && <button type="button" disabled={busy !== null} title={t(actions.resubmit ? 'soso.resubmit' : 'soso.submit')} aria-label={t(actions.resubmit ? 'soso.resubmit' : 'soso.submit')} onClick={() => void act(item, 'submit')}><Send size={15} aria-hidden="true" /></button>}
                      {actions.delete && <button type="button" className="sk-mine-delete" title={t('soso.delete')} aria-label={t('soso.delete')} disabled={busy !== null} onClick={() => void act(item, 'delete')}><Trash2 size={15} aria-hidden="true" /></button>}
                    </div></td>
                  </tr>
                })}</tbody>
              </table>
            </div>}
        </div>

          <nav className="sk-mine-table-links" aria-label={t('soso.moduleName')}><Link to="/soso-kevitra"><ArrowLeft size={14} aria-hidden="true" />{t('soso.all')}</Link><Link to={newSuggestionPath}>{t('soso.new')}</Link></nav>
        </section>
        </div>
        <aside className="sk-mine-information" aria-label={t('soso.mineComposition.information')}>
          <section className="sk-mine-info-card">
            <h2><Info size={22} aria-hidden="true" />{t('soso.mineComposition.information')}</h2>
            <p>{t('soso.mineComposition.reviewers')}</p>
            <ul className="sk-mine-checklist">
              {(['create', 'follow', 'decision', 'correct'] as const).map(key => (
                <li key={key}><CircleCheck size={17} aria-hidden="true" />{t(`soso.mineComposition.help.${key}`)}</li>
              ))}
            </ul>
          </section>
          <section className="sk-mine-info-card">
            <h2><Layers size={21} aria-hidden="true" />{t('soso.mineComposition.processTitle')}</h2>
            <p className="sk-mine-process-note">{t('soso.mineComposition.processIntro')}</p>
            <ul className="sk-mine-process">
              {([
                { key: 'pending', icon: Send },
                { key: 'correction', icon: Pencil },
                { key: 'consultation', icon: Users },
                { key: 'accepted', icon: CircleCheck },
                { key: 'refused', icon: CircleX },
              ] as const).map(({ key, icon: Icon }) => (
                <li key={key} data-stage={key}>
                  <span><Icon size={19} aria-hidden="true" /></span>
                  <div><h3>{t(`soso.mineComposition.process.${key}Title`)}</h3>
                    <p>{t(`soso.mineComposition.process.${key}Text`)}</p></div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </section>
  )
}
