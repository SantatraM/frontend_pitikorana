import {participationRecordsFr,participationRecordsMg} from '../../components/tetikasa/participationDisplay'
import {useUnsavedDraftWarning} from '../../components/tetikasa/useUnsavedDraftWarning'
import {useDraftEditText} from '../../components/tetikasa/TetikasaDraftEditText'
import {ModuleHeading} from '../../components/tetikasa/TetikasaUI'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, FileText, MapPin, Target } from 'lucide-react'
import { ApiError } from '../../api/apiClient'
import { getTetikasa, updateTetikasa } from '../../api/tetikasa'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import type { TetikasaDetail, TetikasaMainUpdatePayload } from '../../types/tetikasa'
import { TetikasaResponsablesEditor } from '../../components/tetikasa/TetikasaResponsablesEditor'
import { TetikasaActionsEditor } from '../../components/tetikasa/TetikasaActionsEditor'
import { TetikasaRessourcesEditor } from '../../components/tetikasa/TetikasaRessourcesEditor'
import { TetikasaBudgetEditor } from '../../components/tetikasa/TetikasaBudgetEditor'
import './Tetikasa.css'
import './TetikasaDraftEdit.css'

type FormValues = {
  titre: string; description: string; raison: string; objectif: string; beneficiaires: string
  lieu: string; lieu_non_defini: boolean; date_debut_prevue: string; date_fin_prevue: string
}

const toValues = (item: TetikasaDetail): FormValues => ({
  titre: item.titre ?? '', description: item.description ?? '', raison: item.raison ?? '',
  objectif: item.objectif ?? '', beneficiaires: item.beneficiaires ?? '', lieu: item.lieu ?? '',
  lieu_non_defini: item.lieu_non_defini, date_debut_prevue: item.date_debut_prevue ?? '',
  date_fin_prevue: item.date_fin_prevue ?? '',
})
const asNullable = (value: string) => value.trim() || null
function payloadFrom(values: FormValues, initial: FormValues): TetikasaMainUpdatePayload {
  const payload: TetikasaMainUpdatePayload = {}
  const textFields: Array<keyof Pick<FormValues, 'titre' | 'description' | 'raison' | 'objectif' | 'beneficiaires' | 'lieu'>> = ['titre', 'description', 'raison', 'objectif', 'beneficiaires', 'lieu']
  for (const field of textFields) {
    const next = asNullable(values[field]); const before = asNullable(initial[field])
    if (next !== before) payload[field] = next
  }
  if (values.lieu_non_defini !== initial.lieu_non_defini) payload.lieu_non_defini = values.lieu_non_defini
  for (const field of ['date_debut_prevue', 'date_fin_prevue'] as const) {
    const next = values[field] || null; const before = initial[field] || null
    if (next !== before) payload[field] = next
  }
  return payload
}

export function TetikasaEditPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t,language } = useLanguage(), c=useDraftEditText(), resourceCopy=language==='mg'?participationRecordsMg:participationRecordsFr
  const [item, setItem] = useState<TetikasaDetail | null>(null)
  const [values, setValues] = useState<FormValues | null>(null)
  const [initial, setInitial] = useState<FormValues | null>(null)
  const [revision, setRevision] = useState('')
  const endDateRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [tab,setTab]=useState('general')
  const [collectionDirty,setCollectionDirty]=useState<Record<string,boolean>>({})
  const dirtyObservers=useMemo(()=>Object.fromEntries(['responsibles','actions','resources','budget'].map(key=>[key,(changed:boolean)=>setCollectionDirty(old=>old[key]===changed?old:{...old,[key]:changed})])),[])

  useEffect(() => {
    let active = true
    void getTetikasa(id).then((response) => {
      if (!active || !response.data) return
      const next = toValues(response.data)
      setItem(response.data); setValues(next); setInitial(next); setRevision(response.data.revision)
    }).catch((reason: unknown) => {
      if (active) { console.error(reason); setError(reason instanceof ApiError && reason.status === 404 ? t('tetikasa.notFound') : t('tetikasa.loadError')) }
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, t])

  const payload = useMemo(() => values && initial ? payloadFrom(values, initial) : {}, [values, initial])
  const dirty = Object.keys(payload).length > 0
  useUnsavedDraftWarning(dirty||Object.values(collectionDirty).some(Boolean),t('tetikasa.cancelConfirm'))
  const allowed = (user?.compte.role === 'ADMIN' || user?.compte.role === 'PASTEUR' || user?.compte.role === 'BUREAU_ZANAKA_AMPIELEZANA') && item?.statut.code === 'DRAFITRA'
  const set = (field: keyof FormValues, value: string | boolean) => setValues((current) => current ? { ...current, [field]: value } : current)
  const datesInvalid = Boolean(values?.date_debut_prevue && values.date_fin_prevue && values.date_fin_prevue < values.date_debut_prevue)
  const setDate = (field: 'date_debut_prevue' | 'date_fin_prevue', value: string) => { set(field, value); if (error === t('tetikasa.dateRangeError')) setError('') }
  const confirmCancel = () => !(dirty||Object.values(collectionDirty).some(Boolean)) || window.confirm(t('tetikasa.cancelConfirm'))
  const cancel = () => { if (confirmCancel()) navigate('/tetikasa/' + id) }
  const onContentUpdated = (updated: TetikasaDetail) => {
    setItem(updated)
    // Adopt a newer collection revision only if the server's main fields still
    // match this form's baseline. Never rebase an old form over remote edits.
    if (initial && JSON.stringify(toValues(updated)) === JSON.stringify(initial)) setRevision(updated.revision)
  }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!values || !item || saving) return
    if (!values.titre.trim()) { setError(t('tetikasa.titleRequired')); return }
    if (datesInvalid) { setError(t('tetikasa.dateRangeError')); endDateRef.current?.focus(); return }
    if (!dirty) { setError(t('tetikasa.noChanges')); return }
    setSaving(true); setError('')
    try {
      await updateTetikasa(id, payload, revision)
      navigate('/tetikasa/' + id, { state: { message: t('tetikasa.saveSuccess') } })
    } catch (reason) {
      console.error(reason)
      setError(reason instanceof ApiError && reason.status === 409 ? t('tetikasa.conflict') : t('tetikasa.apiError'))
    } finally { setSaving(false) }
  }

  if (loading) return <main className="tetikasa-page tet-ui tet-draft-edit"><p role="status">{t('tetikasa.loading')}</p></main>
  if (!item || !values) return <section className="tetikasa-page tet-ui tet-draft-edit"><Link to="/soso-kevitra">← {t('tetikasa.backSuggestions')}</Link><p className="form-error">{error || t('tetikasa.notFound')}</p></section>
  if (!allowed) return <section className="tetikasa-page tet-ui tet-draft-edit"><Link className="tetikasa-back" to={'/tetikasa/' + id}>← {t('tetikasa.backDraft')}</Link><section className="tetikasa-panel"><h1>{t('tetikasa.editUnavailable')}</h1><p className="tetikasa-empty">{t('tetikasa.editUnavailableHelp')}</p></section></section>

  return <main className="tetikasa-page tetikasa-edit-page tet-ui tet-draft-edit">
    <Link data-draft-back className="tetikasa-back" to={'/tetikasa/' + id} onClick={(event) => { if (!confirmCancel()) event.preventDefault() }}>← {t('tetikasa.backDraft')}</Link>
    <ModuleHeading icon={FileText} title={t('tetikasa.editTitle')} subtitle={t('tetikasa.editSubtitle')} actions={<span className="tetikasa-status">{t('tetikasa.statusDraft')}</span>}/>
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="tet-draft-help">{c.help}</p>
    <nav className="tet-draft-tabs" role="tablist" aria-label={c.tabs}>{(['general','responsibles','actions','resources','budget'] as const).map(key=><button type="button" role="tab" key={key} id={'draft-tab-'+key} aria-controls={'draft-panel-'+key} aria-selected={tab===key} onClick={()=>setTab(key)}>{c[key]}{(key==='general'?dirty:collectionDirty[key])&&<span className="tet-draft-dirty" title={c.unsaved}> · {c.unsaved}</span>}</button>)}</nav>
    <div role="tabpanel" id="draft-panel-general" aria-labelledby="draft-tab-general" hidden={tab!=='general'}>
    <form className="tetikasa-form" onSubmit={(event) => void submit(event)}>
      <section className="tetikasa-form-section"><h2><FileText size={20} />{t('tetikasa.mainInfo')}</h2><label>{t('tetikasa.title')} *<input required maxLength={200} value={values.titre} onChange={(event) => set('titre', event.target.value)} /></label><label>{t('tetikasa.description')}<textarea value={values.description} onChange={(event) => set('description', event.target.value)} /></label></section>
      <section className="tetikasa-form-section"><h2><Target size={20} />{t('tetikasa.purpose')}</h2><div className="tetikasa-form-grid"><label>{t('tetikasa.reason')}<textarea value={values.raison} onChange={(event) => set('raison', event.target.value)} /></label><label>{t('tetikasa.objective')}<textarea value={values.objectif} onChange={(event) => set('objectif', event.target.value)} /></label><label>{t('tetikasa.beneficiaries')}<textarea value={values.beneficiaires} onChange={(event) => set('beneficiaires', event.target.value)} /></label></div></section>
      <section className="tetikasa-form-section"><h2><MapPin size={20} />{t('tetikasa.locationPeriod')}</h2><div className="tetikasa-form-grid"><label>{t('tetikasa.location')}<input disabled={values.lieu_non_defini} value={values.lieu} onChange={(event) => setValues((current) => current ? { ...current, lieu: event.target.value, lieu_non_defini: event.target.value.trim() ? false : current.lieu_non_defini } : current)} /></label><label className="tetikasa-checkbox"><input type="checkbox" checked={values.lieu_non_defini} onChange={(event) => set('lieu_non_defini', event.target.checked)} />{t('tetikasa.locationToDefine')}</label><label><CalendarDays size={16} />{t('tetikasa.startDate')}<input type="date" value={values.date_debut_prevue} aria-invalid={datesInvalid} aria-describedby={datesInvalid ? 'tetikasa-date-range-error' : undefined} onChange={(event) => setDate('date_debut_prevue', event.target.value)} /></label><label><CalendarDays size={16} />{t('tetikasa.endDate')}<input ref={endDateRef} type="date" value={values.date_fin_prevue} aria-invalid={datesInvalid} aria-describedby={datesInvalid ? 'tetikasa-date-range-error' : undefined} onChange={(event) => setDate('date_fin_prevue', event.target.value)} /></label>{datesInvalid && <p id="tetikasa-date-range-error" className="tetikasa-date-error" role="alert">{t('tetikasa.dateRangeError')}</p>}</div></section>
      {Object.values(collectionDirty).some(Boolean)&&<p className="tet-draft-warning" role="status">{c.otherSections}</p>}
      {dirty&&<p className="tet-draft-warning" role="status">{c.unsaved}</p>}
      <footer className="tetikasa-form-actions"><button type="button" onClick={cancel} disabled={saving}>{t('tetikasa.cancel')}</button><button className="primary" disabled={saving || !dirty}>{saving ? t('tetikasa.saving') : t('tetikasa.saveChanges')}</button></footer>
    </form></div>
    <div role="tabpanel" id="draft-panel-responsibles" aria-labelledby="draft-tab-responsibles" hidden={tab!=='responsibles'}><TetikasaResponsablesEditor id={id} item={item} enabled={allowed} onUpdated={onContentUpdated} onDirtyChange={dirtyObservers.responsibles} /></div>
    <div role="tabpanel" id="draft-panel-actions" aria-labelledby="draft-tab-actions" hidden={tab!=='actions'}><TetikasaActionsEditor id={id} item={item} enabled={allowed} onUpdated={onContentUpdated} onDirtyChange={dirtyObservers.actions} /></div>
    <div role="tabpanel" id="draft-panel-resources" aria-labelledby="draft-tab-resources" hidden={tab!=='resources'}><p className="tet-draft-help"><strong>{resourceCopy.resources}</strong> — {resourceCopy.resourcesHelp}</p>{item.ressources_source_soso&&<aside className="tet-draft-source"><h2>{c.imported}</h2><p>{c.importedHelp}</p><div>{item.ressources_source_soso}</div></aside>}<TetikasaRessourcesEditor id={id} item={item} enabled={allowed} onUpdated={onContentUpdated} onDirtyChange={dirtyObservers.resources} compact /></div>
    <div role="tabpanel" id="draft-panel-budget" aria-labelledby="draft-tab-budget" hidden={tab!=='budget'}><p className="tet-draft-help">{resourceCopy.budgetHelp}</p><TetikasaBudgetEditor id={id} item={item} enabled={allowed} onUpdated={onContentUpdated} onDirtyChange={dirtyObservers.budget} presentation="table" /></div>
  </main>
}
