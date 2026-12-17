import {localParticipationDate,participationRecordsFr,participationRecordsMg} from '../../components/tetikasa/participationDisplay'
import {TetikasaHistoryDisplay} from '../../components/tetikasa/TetikasaHistoryDisplay'
import {historyText} from '../../components/tetikasa/tetikasaHistoryPresentation'
import {TetikasaSourceSuggestion} from '../../components/tetikasa/TetikasaSourceSuggestion'
import {useTetikasaUI} from '../../components/tetikasa/TetikasaUI'
import {ProjectFinancialScope} from '../../components/tetikasa/TetikasaFinancialSettings'
import {TetikasaDelivery} from '../../components/tetikasa/TetikasaDelivery'
import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ClipboardList, FileText, MapPin, Package, Pencil, Target, Users, WalletCards, Wrench, HandHelping, History, Truck, Layers } from 'lucide-react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { getTetikasa, transitionTetikasa } from '../../api/tetikasa'
import { ApiError } from '../../api/apiClient'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isBusinessManagerRole } from '../../types/auth'
import { TetikasaParticipationSection } from '../../components/tetikasa/TetikasaParticipationSection'
import {DetailPhoto,DetailIndicators,DetailBudget,DetailLedger,DetailGallery,DetailTransparency,projectPhotos,useDetailText} from '../../components/tetikasa/TetikasaDetailPresentation'
import {useDeliveryText} from '../../components/tetikasa/TetikasaDelivery'
import type {DeliveryOverview} from '../../types/tetikasaDelivery'
import type { TranslationKey } from '../../i18n/types'
import type { TetikasaDetail, TetikasaPerson, TetikasaTransitionAction } from '../../types/tetikasa'
import { calculateLineTotal, formatBudgetTotal, formatBudgetAmount, formatBudgetQuantity } from '../../utils/tetikasaBudget.ts'
import './Tetikasa.css'
import './TetikasaWorkflow.css'
import './TetikasaPlanning.css'


function TextCard({ icon: Icon, title, children }: { icon: typeof FileText; title: string; children: React.ReactNode }) {
  return <section className="tetikasa-text-card"><Icon aria-hidden="true" size={20} /><div><h2>{title}</h2><p>{children}</p></div></section>
}

export function TetikasaDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  return <TetikasaDetailContent key={JSON.stringify([id, user?.compte.id, user?.compte.role])} />
}

function TetikasaDetailContent() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { t, language } = useLanguage()
  const [searchParams]=useSearchParams()
  const u=useTetikasaUI(),c=useDetailText(),d=useDeliveryText(),[view,setView]=useState(()=>searchParams.get('section')==='participation'?'participation':'overview')
  const [overview,setOverview]=useState<DeliveryOverview|null|undefined>(undefined)
  useEffect(()=>{if(searchParams.get('section')==='participation')setView('participation')},[searchParams])
  const location = useLocation()
  const [item, setItem] = useState<TetikasaDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pendingAction, setPendingAction] = useState<TetikasaTransitionAction | null>(null)
  const [comment, setComment] = useState('')
  const [workflowError, setWorkflowError] = useState<TranslationKey | null>(null)
  const [missingFields, setMissingFields] = useState<string[]>([])
  const [needsReload, setNeedsReload] = useState(false)
  const [workflowSuccess, setWorkflowSuccess] = useState<TetikasaTransitionAction | null>(null)
  const [working, setWorking] = useState(false)
  const busy = useRef(false)
  const confirmationHeading = useRef<HTMLHeadingElement>(null)
  const commentInput = useRef<HTMLTextAreaElement>(null)
  const actionTrigger = useRef<HTMLButtonElement | null>(null)
  const locale = language === 'mg' ? 'mg-MG' : 'fr-FR'
  const personName = (person: TetikasaPerson) => [person.nom, person.prenom].filter(Boolean).join(' ') || t('tetikasa.noPerson')
  const civilDate = (value: string | null) => value ? localParticipationDate(value,language) : t('tetikasa.notProvidedF')
  const resourceCopy=language==='mg'?participationRecordsMg:participationRecordsFr
  const dateTime = (value: string) => {
    try { return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }
    catch { return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }
  }
  const resourceIcons = { OLONA: Users, FAHAIZA_MANAO: Wrench, FITAOVANA_ZAVATRA: Package, FITATERANA: Truck, TOERANA: MapPin, HAFA: Layers }
  const resourceType: Record<TetikasaDetail['ressources'][number]['type_ressource'], string> = {
    OLONA: t('tetikasa.people'), FAHAIZA_MANAO: t('tetikasa.skills'), FITAOVANA_ZAVATRA: t('tetikasa.equipment'),
    FITATERANA: t('tetikasa.transport'), TOERANA: t('tetikasa.place'), HAFA: t('tetikasa.other'),
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    void getTetikasa(id).then((response) => {
      if (active) setItem(response.data ?? null)
    }).catch((reason: unknown) => {
      if (!active) return
      console.error(reason)
      setItem(null)
      setError(reason instanceof ApiError && reason.status === 404 ? t('tetikasa.notFound') : t('tetikasa.loadError'))
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, location.key, language, t])

  useEffect(() => {
    if (!pendingAction) return
    if (pendingAction === 'REFUS' || pendingAction === 'RETOUR_CORRECTION') commentInput.current?.focus()
    else confirmationHeading.current?.focus()
  }, [pendingAction])

  const actionLabels: Record<TetikasaTransitionAction, string> = {
    SOUMISSION_VALIDATION: t('tetikasaWorkflow.submit'), VALIDATION: t('tetikasaWorkflow.validate'),
    REFUS: t('tetikasaWorkflow.refuse'), RETOUR_CORRECTION: t('tetikasaWorkflow.returnCorrection'), OUVRIR: t('tetikasaWorkflow.open'),
  }
  const actionConfirmations: Record<TetikasaTransitionAction, string> = {
    SOUMISSION_VALIDATION: t('tetikasaWorkflow.submitConfirm'), VALIDATION: t('tetikasaWorkflow.validateConfirm'),
    REFUS: t('tetikasaWorkflow.refuseConfirm'), RETOUR_CORRECTION: t('tetikasaWorkflow.returnConfirm'), OUVRIR: t('tetikasaWorkflow.openConfirm'),
  }
  const actionSuccess: Record<TetikasaTransitionAction, TranslationKey> = {
    SOUMISSION_VALIDATION: 'tetikasaWorkflow.submitSuccess', VALIDATION: 'tetikasaWorkflow.validateSuccess',
    REFUS: 'tetikasaWorkflow.refuseSuccess', RETOUR_CORRECTION: 'tetikasaWorkflow.returnSuccess', OUVRIR: 'tetikasaWorkflow.openSuccess',
  }
  const historyLabels: Record<string, string> = {
    CREATION_DRAFT: t('tetikasa.historyCreated'), CREATION_MANUELLE_DRAFT: t('tetikasa.historyCreated'), MODIFICATION_DRAFT: t('tetikasa.historyModified'),
    SOUMISSION_VALIDATION: t('tetikasaWorkflow.historySubmit'), VALIDATION: t('tetikasaWorkflow.historyValidation'),
    REFUS: t('tetikasaWorkflow.historyRefusal'), RETOUR_CORRECTION: t('tetikasaWorkflow.historyReturn'), OUVERTURE_PROJET: t('tetikasaWorkflow.historyOpen'),
  }
  const missingLabels: Record<string, string> = {
    titre: t('tetikasaWorkflow.fieldTitle'), description: t('tetikasaWorkflow.fieldDescription'), objectif: t('tetikasaWorkflow.fieldObjective'),
    beneficiaires: t('tetikasaWorkflow.fieldBeneficiaries'), lieu: t('tetikasaWorkflow.fieldLocation'),
    date_debut_prevue: t('tetikasaWorkflow.fieldStart'), date_fin_prevue: t('tetikasaWorkflow.fieldEnd'),
    responsables: t('tetikasaWorkflow.fieldResponsible'), actions: t('tetikasaWorkflow.fieldActions'),
  }
  const reloadWorkflow = async () => {
    if (busy.current) return
    busy.current = true
    setWorking(true)
    try {
      const response = await getTetikasa(id)
      if (!response.data) throw new Error('Missing project')
      setItem(response.data)
      setNeedsReload(false)
      setWorkflowError(null)
      setMissingFields([])
      setPendingAction(null)
    } catch (reason) {
      console.error(reason)
      setItem(null)
      setError(reason instanceof ApiError && reason.status === 404 ? t('tetikasa.notFound') : t('tetikasa.loadError'))
      setWorkflowError('tetikasaWorkflow.reloadError')
      setNeedsReload(true)
    } finally {
      busy.current = false
      setWorking(false)
    }
  }
  const performTransition = async () => {
    if (!item || !pendingAction || busy.current || needsReload) return
    const required = pendingAction === 'REFUS' || pendingAction === 'RETOUR_CORRECTION'
    if (required && !comment.trim()) {
      setWorkflowError('tetikasaWorkflow.reasonRequired')
      commentInput.current?.focus()
      return
    }
    busy.current = true
    setWorking(true)
    setWorkflowError(null)
    setWorkflowSuccess(null)
    setMissingFields([])
    try {
      await transitionTetikasa(id, pendingAction, item.revision, required ? comment.trim() : null)
      setWorkflowSuccess(pendingAction)
      setPendingAction(null)
      setComment('')
      try {
        const response = await getTetikasa(id)
        if (!response.data) throw new Error('Missing project')
        setItem(response.data)
      } catch (reason) {
        console.error(reason)
        setItem(null)
        setError(reason instanceof ApiError && reason.status === 404 ? t('tetikasa.notFound') : t('tetikasa.loadError'))
        setNeedsReload(true)
        setWorkflowError('tetikasaWorkflow.reloadError')
      }
    } catch (reason) {
      if (reason instanceof ApiError) {
        const response = reason.response as (typeof reason.response & { fields?: unknown })
        if (reason.status === 409 && response?.code === 'TETIKASA_INCOMPLETE') {
          setWorkflowError('tetikasaWorkflow.incomplete')
          setMissingFields(Array.isArray(response.fields) ? response.fields.filter((field): field is string => typeof field === 'string') : [])
        } else if (reason.status === 409 && response?.code === 'TETIKASA_REVISION_CONFLICT') {
          setWorkflowError('tetikasaWorkflow.conflict')
          setNeedsReload(true)
        } else if (reason.status === 409 && response?.code === 'TETIKASA_STATE_INVALID') {
          setWorkflowError('tetikasaWorkflow.invalidState')
          setNeedsReload(true)
        } else if (reason.status === 403) setWorkflowError('tetikasaWorkflow.forbidden')
        else setWorkflowError('tetikasaWorkflow.error')
      } else {
        setNeedsReload(true)
        setWorkflowError('tetikasaWorkflow.networkUncertain')
      }
      console.error(reason)
    } finally {
      busy.current = false
      setWorking(false)
    }
  }

  if (loading) return <main className="tetikasa-page tet-ui tet-detail-page"><p role="status">{t('tetikasa.loading')}</p></main>
  if (!item) return <section className="tetikasa-page tet-ui tet-detail-page"><Link to="/tetikasa">← {t('tetikasaWorkflow.backProjects')}</Link><p className="form-error">{error || t('tetikasa.notFound')}</p>{needsReload && <button type="button" disabled={working} onClick={() => void reloadWorkflow()}>{t('tetikasaWorkflow.reload')}</button>}</section>

  const canEdit = user?.compte.role === 'ADMIN' || user?.compte.role === 'PASTEUR' || user?.compte.role === 'BUREAU_ZANAKA_AMPIELEZANA'
  const canDecide = user?.compte.role === 'ADMIN' || user?.compte.role === 'PASTEUR'
  const statusLabels: Record<string, string> = {
    DRAFITRA: t('tetikasa.statusDraft'), EN_ATTENTE_VALIDATION: t('tetikasaWorkflow.pending'),
    VALIDE: t('tetikasaWorkflow.valid'), REFUSE: t('tetikasaWorkflow.refused'), MISOKATRA: t('tetikasaWorkflow.openStatus'),
  }
  const availableActions: TetikasaTransitionAction[] = item.statut.code === 'DRAFITRA' && canEdit
    ? ['SOUMISSION_VALIDATION']
    : item.statut.code === 'EN_ATTENTE_VALIDATION' && canDecide ? ['VALIDATION', 'REFUS', 'RETOUR_CORRECTION'] : item.statut.code === 'VALIDE' && canDecide ? ['OUVRIR'] : []
  const responsables = item.responsables.filter((row) => row.type_responsabilite === 'ASSOCIE')
  const principal = item.responsables.find((row) => row.type_responsabilite === 'PRINCIPAL')
  const personsById = new Map(item.responsables.map((row) => [row.personne.id, row.personne]))
  const groupedResources = item.ressources.reduce<Record<string, TetikasaDetail['ressources']>>((groups, resource) => {
    ;(groups[resource.type_ressource] ??= []).push(resource)
    return groups
  }, {})
  const displayLocation = item.lieu?.trim() || (item.lieu_non_defini ? t('tetikasa.locationUnknown') : t('tetikasa.notProvidedF'))

  return <main className="tetikasa-page tet-ui tet-detail-page">
    <Link className="tetikasa-back" to="/tetikasa">← {t('tetikasaWorkflow.backProjects')}</Link>
    <header className="tet-detail-hero"><div className="tet-detail-identity"><DetailPhoto piece={projectPhotos(overview?.pieces??[])[0]} loading={overview===undefined} unavailable={overview===null}/>
      <div><h1>{item.titre || t('tetikasa.untitled')}</h1><p className="tet-detail-meta"><CalendarDays size={13}/>{c.created} : {dateTime(item.date_creation)} <span className="tetikasa-status">{statusLabels[item.statut.code] ?? item.statut.code}</span></p><p className="tet-detail-short-description">{item.description||t('tetikasa.notProvidedF')}</p>
      {overview&&<small>{d[overview.projet.realisation_etat as 'NON_COMMENCE'|'EN_COURS'|'TERMINE']} · {d[overview.projet.cloture_etat as 'OUVERT'|'PREPARATION'|'CLOTURE']}</small>}
      {(overview?.projet.date_debut_reelle||overview?.projet.date_fin_reelle)&&<small>{d.start} : {overview.projet.date_debut_reelle??'—'} · {d.end} : {overview.projet.date_fin_reelle??'—'}</small>}</div></div>
      <DetailIndicators item={item} data={overview}/>
      <div className="tet-detail-hero-actions">{user?.compte.statut==='ACTIF'&&item.participations_ouvertes&&overview?.projet.cloture_etat!=='CLOTURE'?<button className="primary" onClick={()=>setView('participation')}><HandHelping size={22}/>{c.participate}</button>:<p>{c.closed}</p>}
      {canEdit && item.statut.code === 'DRAFITRA' && !needsReload && !working && <Link className="tet-detail-edit" to={`/tetikasa/${id}/modifier`}><Pencil size={15}/>{t('tetikasa.edit')}</Link>}</div>
    </header>
    <nav className="tet-ui-section-nav" aria-label={u.overview}>{[['overview',c.overview],['planning',c.planning],['participation',c.participation],['delivery',c.delivery]].map(([key,label])=><button key={key} aria-pressed={view===key} aria-controls={'tet-project-'+key} onClick={()=>setView(key)}>{label}</button>)}</nav>

    {typeof location.state === 'object' && location.state !== null && 'message' in location.state && typeof location.state.message === 'string' && <p className="tetikasa-confirmation" role="status">{location.state.message}</p>}
    {workflowSuccess && <p className="tetikasa-confirmation" role="status">{t(actionSuccess[workflowSuccess])}</p>}
    {(availableActions.length > 0 || workflowError || needsReload) && <section className="tetikasa-workflow">
      <div className="tetikasa-workflow-actions">{availableActions.map((action) => <button key={action} type="button" disabled={working || needsReload} className={action === 'REFUS' ? 'tetikasa-workflow-danger' : ''} onClick={(event) => { actionTrigger.current = event.currentTarget; setPendingAction(action); setComment(''); setWorkflowError(null); setMissingFields([]) }}>{actionLabels[action]}</button>)}</div>
      {pendingAction && <div className={`tetikasa-workflow-confirm${pendingAction === 'REFUS' ? ' tetikasa-workflow-confirm-danger' : ''}`} role="region" aria-labelledby="tetikasa-confirm-title" aria-describedby="tetikasa-confirm-description" onKeyDown={(event) => { if (event.key === 'Escape' && !working) { event.preventDefault(); setPendingAction(null); if (!needsReload) setWorkflowError(null); setMissingFields([]); actionTrigger.current?.focus() } }}>
        <h3 id="tetikasa-confirm-title" ref={confirmationHeading} tabIndex={-1}>{pendingAction === 'OUVRIR' ? t('tetikasaWorkflow.openTitle') : actionLabels[pendingAction]}</h3><p id="tetikasa-confirm-description">{actionConfirmations[pendingAction]}</p>
        {(pendingAction === 'REFUS' || pendingAction === 'RETOUR_CORRECTION') && <label>{t('tetikasaWorkflow.reason')}<textarea ref={commentInput} required aria-invalid={workflowError === 'tetikasaWorkflow.reasonRequired'} value={comment} disabled={working} onChange={(event) => setComment(event.target.value)} /></label>}
        <div className="tetikasa-workflow-actions"><button type="button" className={pendingAction === 'REFUS' ? 'tetikasa-workflow-danger' : ''} disabled={working || needsReload} onClick={() => void performTransition()}>{working ? t('tetikasaWorkflow.sending') : pendingAction === 'OUVRIR' ? t('tetikasaWorkflow.openAccept') : t('tetikasaWorkflow.confirm')}</button><button type="button" disabled={working} onClick={() => { setPendingAction(null); if (!needsReload) setWorkflowError(null); setMissingFields([]); actionTrigger.current?.focus() }}>{pendingAction === 'OUVRIR' ? t('tetikasaWorkflow.openCancel') : t('tetikasaWorkflow.cancel')}</button></div>
      </div>}
      {workflowError && <div className="tetikasa-workflow-error" role="alert"><p>{t(workflowError)}</p>{missingFields.length > 0 && <ul>{missingFields.map((field) => <li key={field}>{missingLabels[field] ?? field}</li>)}</ul>}</div>}
      {needsReload && <button type="button" disabled={working} onClick={() => void reloadWorkflow()}>{t('tetikasaWorkflow.reload')}</button>}
    </section>}
    <div id="tet-project-overview" hidden={view!=='overview'}><section className="tetikasa-overview">
      <TextCard icon={FileText} title={t('tetikasa.description')}>{item.description || t('tetikasa.notProvidedF')}</TextCard>
      <TextCard icon={Target} title={t('tetikasa.objective')}>{item.objectif || t('tetikasa.notProvided')}</TextCard>
      <TextCard icon={Users} title={t('tetikasa.beneficiaries')}>{item.beneficiaires || t('tetikasa.notProvidedPlural')}</TextCard>
      <TextCard icon={MapPin} title={t('tetikasa.location')}>{displayLocation}</TextCard>
      <TextCard icon={CalendarDays} title={t('tetikasa.plannedPeriod')}>{!item.date_debut_prevue&&!item.date_fin_prevue&&item.periode_source_soso?item.periode_source_soso:<>{civilDate(item.date_debut_prevue)} — {civilDate(item.date_fin_prevue)}</>}</TextCard>
      <TextCard icon={ClipboardList} title={t('tetikasa.reason')}>{item.raison || t('tetikasa.notProvidedF')}</TextCard>
    </section>

    <div className="tet-detail-pair tet-detail-people-history">
    <section className="tetikasa-panel"><h2><Users size={20} />{t('tetikasa.responsables')}</h2>
      {principal ? <div className="tetikasa-principal"><strong>{t('tetikasa.principal')}</strong><span>{personName(principal.personne)}</span></div> : <p className="tetikasa-empty">{t('tetikasa.noPrincipal')}</p>}
      {responsables.length > 0 && <ul className="tetikasa-people">{responsables.map((row) => <li key={row.id}>{personName(row.personne)}</li>)}</ul>}
      <p className="tet-detail-caption">{t('tetikasa.createdBy')} {personName(item.created_by)}</p>
    </section>


    {isBusinessManagerRole(user?.compte.role) && <section className="tetikasa-panel tet-detail-history"><h2><History size={20}/>{t('tetikasa.history')}</h2><p className="tet-detail-caption">{c.historyPreview}</p><ol className="tet-detail-timeline">{item.historique.slice().sort((a,b)=>b.date_creation.localeCompare(a.date_creation)).slice(0,3).map(event=><li key={event.id}><TetikasaHistoryDisplay event={event} language={language} label={historyLabels[event.action]??historyText[language].event}/></li>)}</ol><details className="tet-ui-action-details"><summary>{c.historyFull}</summary>
      {item.historique.length ? <ol className="tetikasa-history">{item.historique.map(event=><li key={event.id}><TetikasaHistoryDisplay event={event} language={language} label={historyLabels[event.action]??historyText[language].event}/></li>)}</ol> : <p className="tetikasa-empty">{t('tetikasa.noHistory')}</p>}
    </details></section>}
    {!isBusinessManagerRole(user?.compte.role)&&<section className="tet-detail-card"><h2><History size={20}/>{t('tetikasa.history')}</h2><p>{c.historyRestricted}</p></section>}
    </div>
    <div className="tet-detail-pair"><DetailBudget item={item} onFull={()=>setView('planning')}/><DetailLedger id={item.id} kind="entrees" data={overview}/></div>
    <div className="tet-detail-pair tet-detail-bottom"><DetailLedger id={item.id} kind="sorties" data={overview}/><DetailGallery data={overview} onFull={()=>setView('delivery')}/></div>
    </div>
    {view==='overview'&&item.id_soso_kevitra_source&&<TetikasaSourceSuggestion key={item.id_soso_kevitra_source} id={item.id_soso_kevitra_source}/>}
    <div id="tet-project-participation" hidden={view!=='participation'}>{item.participations_ouvertes && <TetikasaParticipationSection project={item} promiseOpen={searchParams.get('tonona')==='1'}/>} {!item.participations_ouvertes&&<section className="tetikasa-panel"><h2>{u.participate}</h2><p>{u.closed}</p></section>}</div>
    <div id="tet-project-delivery" hidden={view!=='delivery'}><TetikasaDelivery id={item.id} refreshKey={item.revision} onOverview={setOverview} onClosed={()=>setItem(old=>old?.participations_ouvertes?{...old,participations_ouvertes:false}:old)}/></div>
    <div id="tet-project-planning" className="tet-plan-section" hidden={view!=='planning'}>
    {canDecide&&<ProjectFinancialScope key={item.perimetre_financier??'unassigned'} project={item} onUpdated={setItem}/>}
    <section className="tetikasa-panel"><h2><ClipboardList size={20} />{t('tetikasa.actions')}</h2>
      {item.actions.length ? <ol className="tetikasa-actions">{item.actions.map((action) => <li key={action.id}><span>{String(action.ordre).padStart(2, '0')}</span><div><strong>{action.titre}</strong>{action.description && <p>{action.description}</p>}{action.id_responsable && <small className="tet-plan-assignee"><Users size={13} aria-hidden="true"/>{t('tetikasa.actionResponsible')} : {personsById.get(action.id_responsable) ? personName(personsById.get(action.id_responsable)!) : t('tetikasa.noResponsibleProvided')}</small>}{(action.date_debut_prevue || action.date_fin_prevue) && <small>{t('tetikasa.dates')} : {civilDate(action.date_debut_prevue)} — {civilDate(action.date_fin_prevue)}</small>}</div></li>)}</ol> : <p className="tetikasa-empty">{t('tetikasa.noAction')}</p>}
    </section>

    <section className="tetikasa-panel"><h2><Package size={20} />{resourceCopy.resources}</h2><p className="tet-detail-caption">{resourceCopy.resourcesHelp}</p>
      {item.ressources.length ? <div className="tet-plan-resources">{Object.entries(groupedResources).flatMap(([type, resources]) => { const ResourceIcon=resourceIcons[type as keyof typeof resourceIcons]; return resources.map((resource) => <article key={resource.id} className="tet-plan-resource" data-resource-type={resource.type_ressource}><h3><ResourceIcon size={17} aria-hidden="true"/>{resourceType[type as keyof typeof resourceType]}</h3><strong>{resource.description}</strong>{(resource.quantite !== null || resource.unite) && <p>{resource.quantite !== null ? formatBudgetQuantity(resource.quantite) : '—'}{resource.unite ? ` ${resource.unite}` : ''}</p>}{resource.observation && <small>{resource.observation}</small>}</article>)})}</div> : <p className="tetikasa-empty">{t('tetikasa.noResource')} {item.ressources_source_soso ? t('tetikasa.sourceResources') : ''}</p>}
    </section>

    <section className="tetikasa-panel tet-plan-budget"><h2><WalletCards size={20} />{t('tetikasa.budget')}</h2><p className="tet-detail-caption">{resourceCopy.budgetHelp}</p>
      {item.budget.length ? <><div className="tetikasa-budget-wrap"><table><colgroup><col className="tet-plan-col-description"/><col className="tet-plan-col-quantity"/><col className="tet-plan-col-price"/><col className="tet-plan-col-price"/></colgroup><thead><tr><th>{t('tetikasa.designation')}</th><th>{t('tetikasa.quantity')}</th><th>{t('tetikasa.unitPrice')}</th><th>{t('tetikasa.subtotal')}</th></tr></thead><tbody>{item.budget.map((line) => <tr key={line.id}><td>{line.designation}</td><td>{formatBudgetQuantity(line.quantite)}</td><td>{formatBudgetAmount(line.prix_unitaire_estime, item.devise)}</td><td>{formatBudgetTotal(calculateLineTotal(line.quantite, line.prix_unitaire_estime), item.devise)}</td></tr>)}</tbody><tfoot><tr><th colSpan={3} scope="row">{t('tetikasa.total')}</th><td><strong>{formatBudgetAmount(item.total_budget_calcule, item.devise)}</strong></td></tr></tfoot></table></div></> : <p className="tetikasa-empty">{t('tetikasa.noBudget')}</p>}
    </section>

    </div>



    <DetailTransparency id={item.id}/>
  </main>
}
