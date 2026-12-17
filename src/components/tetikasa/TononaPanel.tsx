import {TononaNatureCards,TononaProjectSummary,TononaRealization,TononaAdvice,useTononaViewText} from './TononaPresentation'
import {Handshake,ClipboardList} from 'lucide-react'
import {Metric,ParticipationGuide,useTetikasaUI} from './TetikasaUI'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createTonona, getMyTonona, getTonona, updateTonona, cancelTonona } from '../../api/tonona'
import { getTetikasa } from '../../api/tetikasa'
import { ApiError } from '../../api/apiClient'
import { useLanguage } from '../../hooks/useLanguage'
import type { Tonona, TononaDetail, TononaNature, TononaValues } from '../../types/tonona'
import type { TetikasaDetail } from '../../types/tetikasa'
import { formatBudgetAmount, formatBudgetQuantity, isDecimalWithin } from '../../utils/tetikasaBudget.ts'
import './Tonona.css'
import './TononaPresentation.css'

const natures:TononaNature[]=['LELA_VOLA','FITAOVANA_ZAVATRA','ASA_FAHAIZA_MANAO','FITATERANA','HAFA']
const empty=():TononaValues=>({nature:'LELA_VOLA',montant:null,designation:null,quantite:null,unite:null,description:null,date_prevue:null,id_ressource:null,id_ligne_budget:null})
const payload=(v:TononaValues):TononaValues=>({nature:v.nature,montant:v.nature==='LELA_VOLA'?v.montant:null,designation:v.nature==='LELA_VOLA'?null:v.designation,quantite:v.nature==='LELA_VOLA'?null:v.quantite,unite:v.nature==='LELA_VOLA'?null:v.unite,description:v.description,date_prevue:v.date_prevue,id_ressource:v.id_ressource,id_ligne_budget:v.id_ligne_budget})

export function TononaPanel({project}:{project?:TetikasaDetail}) {
  const {t}=useLanguage(),u=useTetikasaUI(),c=useTononaViewText()
  const [items,setItems]=useState<Tonona[]>([]),[page,setPage]=useState(1),[total,setTotal]=useState(0),[refresh,setRefresh]=useState(0)
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
  const [values,setValues]=useState<TononaValues>(empty),[formProject,setFormProject]=useState(project),[editing,setEditing]=useState<Tonona|null>(null)
  const [detail,setDetail]=useState<TononaDetail|null>(null),[cancelling,setCancelling]=useState<Tonona|null>(null),[reason,setReason]=useState(''),[review,setReview]=useState(false)
  const [uncertain,setUncertain]=useState(false)
  const lock=useRef(false),attempt=useRef<{key:string;data:TononaValues}|null>(null)
  const natureLabel=(n:TononaNature)=>t(`tonona.natures.${n}`)
  const errorMessage=(e:unknown)=>e instanceof ApiError && (e.response?.code==='TONONA_REVISION_CONFLICT'||e.response?.code==='TONONA_STATE_INVALID')?t('tonona.conflict')
    :e instanceof ApiError && e.response?.code==='TETIKASA_PARTICIPATION_CLOSED'?t('tonona.closed')
    :e instanceof ApiError && e.status===400?t('tonona.invalid'):t('tonona.error')
  useEffect(()=>{
    let active=true;setLoading(true);setError('')
    void getMyTonona(project?.id,page).then(r=>{if(active&&r.data){setItems(r.data.items);setTotal(r.data.pagination.total)}}).catch(e=>{if(active)setError(errorMessage(e))}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[project?.id,page,refresh,t])
  const run=async(work:()=>Promise<void>)=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await work()}catch(e){setError(errorMessage(e))}finally{lock.current=false;setBusy(false)}}
  const showDetail=(item:Tonona)=>void run(async()=>{const r=await getTonona(item.id);setDetail(r.data??null)})
  const edit=(item:Tonona)=>void run(async()=>{
    const [promise,p]=await Promise.all([getTonona(item.id),getTetikasa(item.id_tetikasa)])
    if(!promise.data||!p.data)throw Error('Missing data')
    setEditing(promise.data);setFormProject(p.data);setValues(payload(promise.data));setReview(false);setDetail(null);attempt.current=null;setUncertain(false)
  })
  const set=<K extends keyof TononaValues>(key:K,value:TononaValues[K])=>{setValues(v=>({...v,[key]:value}));setReview(false);setError('')}
  const valid=()=>!!values.date_prevue && (values.nature==='LELA_VOLA'?isDecimalWithin(values.montant??'',18,2,true)
    :(!values.quantite&&!values.unite)||(isDecimalWithin(values.quantite??'',12,3,true)&&!!values.unite?.trim()))
  const save=()=>void run(async()=>{
    if(!formProject||!valid()){setError(t('tonona.invalid'));return}
    if(!review){setReview(true);return}
    if(editing){
      const result=await updateTonona(editing.id,payload(values),editing.revision)
      setNotice(`${t('tonona.saved')} ${result.data?.reference??editing.reference}`)
    }else{
      attempt.current??={key:crypto.randomUUID(),data:payload(values)}
      try {
        const result=await createTonona(formProject.id,attempt.current.data,attempt.current.key)
        if(!result.data)throw Error('Missing response')
        setNotice(`${t('tonona.saved')} ${result.data.tonona.reference}`)
      }catch(e){
        if(e instanceof ApiError&&e.status===400){attempt.current=null;setReview(false)}else setUncertain(true)
        throw e
      }
    }
    attempt.current=null;setUncertain(false);setValues(empty());setEditing(null);setFormProject(project);setReview(false);setRefresh(x=>x+1)
  })
  const cancel=()=>void run(async()=>{if(!cancelling||!reason.trim()){setError(t('tonona.reasonRequired'));return}await cancelTonona(cancelling.id,reason.trim(),cancelling.revision);setCancelling(null);setDetail(null);setReason('');setRefresh(x=>x+1);setNotice(t('tonona.cancelled'))})
  const summary=(v:TononaValues & Partial<Tonona>)=><dl className="tonona-summary">
    <div><dt>{t('tonona.nature')}</dt><dd>{natureLabel(v.nature)}</dd></div>
    {v.nature==='LELA_VOLA'?<div><dt>{t('tonona.amount')}</dt><dd>{formatBudgetAmount(v.montant??'',v.devise??formProject?.devise??'MGA')}</dd></div>:<>
      <div><dt>{t('tonona.designation')}</dt><dd>{v.designation||'—'}</dd></div><div><dt>{t('tonona.quantity')}</dt><dd>{v.quantite?formatBudgetQuantity(v.quantite):'—'} {v.unite}</dd></div></>}
    <div><dt>{t('tonona.expected')}</dt><dd>{v.date_prevue||'—'}</dd></div><div><dt>{t('tonona.description')}</dt><dd>{v.description||'—'}</dd></div>
    {(v.id_ressource||v.id_ligne_budget)&&<div><dt>{t('tonona.need')}</dt><dd>{formProject?.ressources.find(x=>x.id===v.id_ressource)?.description||formProject?.budget.find(x=>x.id===v.id_ligne_budget)?.designation||t('tonona.linkedNeed')}</dd></div>}
    {v.motif_annulation&&<div><dt>{t('tonona.reason')}</dt><dd>{v.motif_annulation}</dd></div>}
    {(v.realise_montant!=null||v.realise_quantite!=null)&&<div><dt>{t('tonona.realized')}</dt><dd>{v.nature==='LELA_VOLA'?(v.realise_montant!=null?formatBudgetAmount(v.realise_montant,v.devise??'MGA'):'—'):v.realise_quantite!=null?formatBudgetQuantity(v.realise_quantite):'—'} {v.unite}</dd></div>}
    {v.reliquat!=null&&<div><dt>{v.reliquat_annule?t('tonona.remainderCancelled'):t('tonona.remainder')}</dt><dd>{v.nature==='LELA_VOLA'?formatBudgetAmount(v.reliquat,v.devise??'MGA'):formatBudgetQuantity(v.reliquat)}</dd></div>}
  </dl>
  return <section className="tonona-panel tonona-m5">
    <div className="tonona-intro"><span className="tonona-heading-icon"><Handshake size={28} aria-hidden="true"/></span><div><h2>{project?'TONONA':t('tonona.mine')}</h2><p>{t('tonona.promiseOnly')}</p></div></div><dl className="tet-ui-metrics tet-ui-tonona-count"><Metric icon={ClipboardList} label={t('tonona.mine')} value={loading?'…':error?u.unavailable:total} tone="orange"/></dl><p className="tonona-caption">{c.pageHelp}</p>
    {project&&<Link to="/tetikasa/tononako">{t('tonona.allMine')}</Link>}
    {error&&<p role="alert" className="form-error">{error}</p>}{notice&&<p role="status">{notice}</p>}
    {formProject?.participations_ouvertes&&<><TononaProjectSummary project={formProject}/><div className="tet-ui-grid tonona-editor-grid"><form onSubmit={e=>{e.preventDefault();save()}} className="tonona-form">
      <h3>{editing?t('tonona.edit'):t('tonona.create')}</h3><p>{formProject.titre}</p>
      <fieldset disabled={busy||uncertain||review}>
        <TononaNatureCards value={values.nature} natures={natures} label={natureLabel} onChange={nature=>{setValues(v=>({...v,nature,montant:null,designation:null,quantite:null,unite:null}));setReview(false)}}/>
        <label>{t('tonona.need')}<select value={values.id_ressource?`r:${values.id_ressource}`:values.id_ligne_budget?`b:${values.id_ligne_budget}`:''} onChange={e=>{const[k,id]=e.target.value.split(':');setValues(v=>({...v,id_ressource:k==='r'?id:null,id_ligne_budget:k==='b'?id:null}));setReview(false)}}>
          <option value="">{t('tonona.general')}</option>{formProject.ressources.map(r=><option key={r.id} value={`r:${r.id}`}>{r.description}</option>)}{formProject.budget.map(b=><option key={b.id} value={`b:${b.id}`}>{b.designation}</option>)}</select></label>
        {values.nature==='LELA_VOLA'?<label>{t('tonona.amount')} ({formProject.devise})<input required inputMode="decimal" value={values.montant??''} onChange={e=>set('montant',e.target.value)}/></label>:<>
          <label>{t('tonona.designation')}<input maxLength={300} value={values.designation??''} onChange={e=>set('designation',e.target.value)}/></label>
          <label>{t('tonona.quantity')}<input inputMode="decimal" value={values.quantite??''} onChange={e=>set('quantite',e.target.value||null)}/></label><label>{t('tonona.unit')}<input maxLength={100} value={values.unite??''} onChange={e=>set('unite',e.target.value||null)}/></label></>}
        <label>{t('tonona.description')}<textarea maxLength={10000} value={values.description??''} onChange={e=>set('description',e.target.value)}/></label>
        <label>{t('tonona.expected')}<input required type="date" value={values.date_prevue??''} onChange={e=>set('date_prevue',e.target.value||null)}/></label>
      </fieldset>
      {review&&<section aria-label={t('tonona.review')}><h3>{t('tonona.review')}</h3>{summary(values)}</section>}
      {uncertain&&<p role="status">{t('tonona.uncertain')}</p>}
      <div className="tonona-actions"><button type="submit" disabled={busy}>{busy?t('tonona.saving'):review?t('tonona.confirm'):t('tonona.review')}</button>
        {review&&!uncertain&&<button type="button" disabled={busy} onClick={()=>setReview(false)}>{t('tonona.edit')}</button>}
        {editing&&<button type="button" disabled={busy} onClick={()=>{setEditing(null);setValues(empty());setFormProject(project);setReview(false)}}>{t('tonona.back')}</button>}</div>
    </form><ParticipationGuide><TononaAdvice/></ParticipationGuide></div></>}
    <div className="tonona-list-heading"><h3><ClipboardList size={20} aria-hidden="true"/>{c.list}</h3><p>{c.listHelp}</p></div>
    {loading?<p role="status">{t('tonona.loading')}</p>:items.length===0?<p>{t('tonona.empty')}</p>:<div className="tonona-table-wrap"><table><thead><tr>{['reference','project','nature','promised','realized','remainder','expected','status','actions'].map(k=><th key={k}>{t(`tonona.${k}` as 'tonona.reference')}</th>)}</tr></thead>
      <tbody>{items.map(item=><tr key={item.id} className={!item.reliquat_annule&&(item.statut==='EN_ATTENTE'||item.statut==='PARTIELLEMENT_REALISE')?'tonona-promise-open':undefined}><td>{item.reference}<small>{t('tonona.created')} : {item.date_creation?.slice(0,10)}</small></td><td><Link to={`/tetikasa/${item.id_tetikasa}`}>{item.projet.titre||'—'}</Link></td><td>{natureLabel(item.nature)}</td><td>{item.nature==='LELA_VOLA'?formatBudgetAmount(item.montant??'',item.devise??'MGA'):`${item.quantite?formatBudgetQuantity(item.quantite):'—'} ${item.unite??''}`}</td><td className="tonona-official-amount"><TononaRealization item={item}/></td><td className="tonona-official-amount"><TononaRealization item={item} remaining/></td><td className="tonona-expected">{item.date_prevue||'—'}</td><td><span className={item.statut==='REALISE'?'tet-d-positive':item.statut==='ANNULE'?'tetikasa-status':'tet-d-pending'}>{t(`tonona.states.${item.statut}`)}</span></td><td><div className="tonona-actions"><button type="button" disabled={busy||uncertain} onClick={()=>showDetail(item)}>{t('tonona.view')}</button>
        {(item.peut_modifier??item.statut==='EN_ATTENTE')&&item.projet.statut==='MISOKATRA'&&<button type="button" disabled={busy||uncertain} onClick={()=>edit(item)}>{t('tonona.edit')}</button>}
        {(item.peut_annuler??item.statut==='EN_ATTENTE')&&<button type="button" disabled={busy||uncertain} onClick={()=>{setCancelling(item);setReason('')}}>{t('tonona.cancel')}</button>}
        {item.projet.statut==='MISOKATRA'&&item.statut!=='ANNULE'&&!item.reliquat_annule&&<Link to={`/tetikasa/${item.id_tetikasa}/participer?tonona=${item.id}&nature=${item.nature}`}>{t('finance.declare')}</Link>}

        </div></td></tr>)}</tbody></table></div>}
    <div className="tonona-actions"><button type="button" disabled={busy||page===1} onClick={()=>setPage(x=>x-1)}>{t('tonona.previous')}</button><span>{page} / {Math.max(1,Math.ceil(total/20))}</span><button type="button" disabled={busy||page*20>=total} onClick={()=>setPage(x=>x+1)}>{t('tonona.next')}</button></div>
    {cancelling&&<form className="tonona-form" onSubmit={e=>{e.preventDefault();cancel()}}><h3>{t('tonona.cancel')} — {cancelling.reference}</h3><label>{t('tonona.reason')}<textarea required maxLength={10000} value={reason} onChange={e=>setReason(e.target.value)}/></label><div className="tonona-actions"><button disabled={busy}>{t('tonona.confirmCancel')}</button><button type="button" disabled={busy} onClick={()=>setCancelling(null)}>{t('tonona.back')}</button></div></form>}
    {detail&&<section className="tonona-form"><h3>{detail.reference} — {t(`tonona.states.${detail.statut}`)}</h3>{summary(detail)}<h3>{t('tonona.history')}</h3><ol>{detail.historique.map(h=><li key={h.revision}><strong>{t(`tonona.events.${h.action}`)}</strong> · {h.date_action} · {t('tonona.you')}<details><summary>{t('tonona.changes')}</summary>{h.donnees_avant&&<><h4>{t('tonona.before')}</h4>{summary(h.donnees_avant)}</>}<h4>{t('tonona.after')}</h4>{summary(h.donnees_apres)}</details></li>)}</ol><button type="button" onClick={()=>setDetail(null)}>{t('tonona.back')}</button></section>}
  </section>
}
