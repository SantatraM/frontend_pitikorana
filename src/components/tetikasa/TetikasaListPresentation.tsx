import {trustFr,trustMg} from './tetikasaTrustText'
import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowDownToLine,ArrowRight,ChevronRight,Gift,Handshake,HardHat,Info,Layers,Wallet} from 'lucide-react'
import {useLanguage} from '../../hooks/useLanguage'
import type {TransparencyPage,TransparencyRow} from '../../types/tetikasaDelivery'
import {formatBudgetAmount} from '../../utils/tetikasaBudget'
import {Progress} from './TetikasaUI'
import {useDeliveryText} from './TetikasaDelivery'
import type {ParticipationPath} from './tetikasaNavigationData'
import {listFr,listMg} from './tetikasaListData'
import './TetikasaListPresentation.css'

export function useProjectListText(){return useLanguage().language==='mg'?listMg:listFr}
const groupKey=(g:NonNullable<TransparencyPage['groupes']>[number])=>JSON.stringify([g.perimetre_financier,g.devise])

export function ListIndicators({data}:{data:TransparencyPage}){
 const c=useProjectListText(),[selection,setSelection]=useState(''),groups=data.groupes??[]
 const group=groups.find(g=>groupKey(g)===selection)??groups[0]
 if(!group)return null
 const metrics=[{Icon:Layers,value:String(group.projets),label:c.count,tone:'blue'},
  {Icon:Wallet,value:formatBudgetAmount(group.budget,group.devise),label:c.budget,tone:'budget'},
  {Icon:ArrowDownToLine,value:formatBudgetAmount(group.monetaire_affecte,group.devise),label:c.money,tone:'green'},
  {Icon:Gift,value:formatBudgetAmount(group.non_monetaire_affecte,group.devise),label:c.nonMoney,tone:'orange'}]
 return <section className="tet-list-indicators" aria-label={c.group}>
  <div className="tet-list-group"><label>{c.group}<select value={groupKey(group)} onChange={e=>setSelection(e.target.value)}>{groups.map(g=><option key={groupKey(g)} value={groupKey(g)}>{g.perimetre_financier||c.unassigned} · {g.devise}</option>)}</select></label></div>
  <dl>{metrics.map(({Icon,value,label,tone})=><div key={label} className={'tet-list-metric tet-list-tone-'+tone}><span className="tet-list-icon"><Icon aria-hidden="true"/></span><div><dd>{value}</dd><dt>{label}</dt></div></div>)}</dl>
 </section>
}

export function ListParticipation({onChoose}:{onChoose:(path:ParticipationPath)=>void}){
 const c=useProjectListText(),{language}=useLanguage(),tc=language==='mg'?trustMg:trustFr
 return <section className="tet-list-card tet-list-participation"><h2><Handshake aria-hidden="true"/>{c.participate}</h2><p>{c.participateHelp}</p>
  <button type="button" className="tet-list-action tet-list-action-money" onClick={()=>onChoose('money')}><span className="tet-list-icon"><Wallet aria-hidden="true"/></span><span><strong>{c.moneyTitle}</strong><small>{c.moneyHelp}</small></span><ChevronRight aria-hidden="true"/></button>
  <button type="button" className="tet-list-action tet-list-action-other" onClick={()=>onChoose('other')}><span className="tet-list-icon"><Gift aria-hidden="true"/></span><span><strong>{c.otherTitle}</strong><small>{c.otherHelp}</small></span><ChevronRight aria-hidden="true"/></button>
  <button type="button" className="tet-list-action tet-list-action-promise" onClick={()=>onChoose('promise')}><span className="tet-list-icon"><Handshake aria-hidden="true"/></span><span><strong>{c.promise} <em>({c.promiseTag})</em></strong><small>{c.promiseHelp}</small></span><ChevronRight aria-hidden="true"/></button>
  <Link to="/tetikasa/participations?tahirim=1" className="tet-list-action tet-list-action-trust"><span className="tet-list-icon"><Wallet aria-hidden="true"/></span><span><strong>{tc.title}</strong><small>{tc.cardHelp}</small></span><ChevronRight aria-hidden="true"/></Link>
  <small className="tet-list-choose-help">{c.choose}</small>
 </section>
}

export function ListOpenProjects({projects,onViewAll}:{projects:TransparencyRow[];onViewAll:()=>void}){
 const c=useProjectListText(),shown=projects.slice(0,3)
 return <section className="tet-list-card tet-list-open"><h2><Layers aria-hidden="true"/>{c.openedTitle}</h2><p>{c.openedHelp}</p>
  {shown.length?<ul>{shown.map(p=><li key={p.id}><span className="tet-list-open-dot" aria-hidden="true"/><Link to={'/tetikasa/'+p.id}>{p.titre}</Link><span>{c.need}<strong>{p.finances?formatBudgetAmount(p.finances.besoin,p.finances.devise):c.unavailable}</strong></span></li>)}</ul>:<p className="tet-list-empty">{c.noOpen}</p>}
  {projects.length>shown.length&&<><small>{c.shown} : {shown.length} / {projects.length}</small><a href="#tet-project-list" onClick={onViewAll}>{c.viewOpen}<ArrowRight aria-hidden="true" size={15}/></a></>}
 </section>
}

export function ListEducation(){
 const c=useProjectListText()
 return <aside className="tet-list-education"><div><Info aria-hidden="true"/><strong>{c.remember}</strong></div><div><span className="tet-list-badge tet-list-badge-open">MISOKATRA</span><p>{c.openHelp}</p></div><div><HardHat aria-hidden="true"/><p>{c.workHelp}</p></div><div><Handshake aria-hidden="true"/><p>{c.promiseNote}</p></div><small>{c.validated}</small></aside>
}

export function ListCoverage({project}:{project:TransparencyRow|undefined}){
 const c=useProjectListText()
 return project?.finances?<Progress label={c.coverage} value={project.finances.pourcentage}/>:<span>{c.unavailable}</span>
}
export function ListState({project,administrative}:{project:TransparencyRow|undefined;administrative:string}){
 const c=useProjectListText(),d=useDeliveryText()
 return <div className="tet-list-states"><span className={'tet-list-badge'+(project?.statut==='MISOKATRA'&&project.cloture_etat!=='CLOTURE'?' tet-list-badge-open':'')}>{administrative}</span>
  {project?.cloture_etat==='CLOTURE'?<span className="tet-list-badge">{d.CLOTURE}</span>:project?.realisation_etat&&<span className={'tet-list-physical'+(project.realisation_etat==='TERMINE'?' tet-list-complete':'')}>{c.physical} : {d[project.realisation_etat as 'NON_COMMENCE'|'EN_COURS'|'TERMINE']}</span>}
  {!project&&<small>{c.neutral}</small>}
 </div>
}
