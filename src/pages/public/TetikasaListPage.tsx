import {TetikasaSpaceLinks} from '../../components/tetikasa/TetikasaNavigation'
import {TetikasaProjectPicker} from '../../components/tetikasa/TetikasaProjectPicker'
import type {ParticipationPath} from '../../components/tetikasa/tetikasaNavigationData'
import {useCallback,useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {ChevronLeft,ChevronRight,Church,FolderKanban,Layers,Plus,RefreshCw} from 'lucide-react'
import {listTetikasa} from '../../api/tetikasa'
import {getTransparency} from '../../api/tetikasaDelivery'
import {useLanguage} from '../../hooks/useLanguage'
import {useAuth} from '../../hooks/useAuth'
import {isBusinessManagerRole} from '../../types/auth'
import type {TetikasaListItem} from '../../types/tetikasa'
import type {TransparencyPage,TransparencyRow} from '../../types/tetikasaDelivery'
import {ModuleHeading,ProjectPhoto,useTetikasaUI} from '../../components/tetikasa/TetikasaUI'
import {ListCoverage,ListEducation,ListIndicators,ListOpenProjects,ListParticipation,ListState,useProjectListText} from '../../components/tetikasa/TetikasaListPresentation'
import {collectProjectPages,isListedProjectOpen,matchesProjectFilter} from '../../components/tetikasa/tetikasaListData'
import type {ProjectFilter} from '../../components/tetikasa/tetikasaListData'
import {useDeliveryText} from '../../components/tetikasa/TetikasaDelivery'
import {formatBudgetAmount} from '../../utils/tetikasaBudget'
import './Tetikasa.css'

const PAGE_SIZE=10
export function TetikasaListPage(){const{user}=useAuth();return <TetikasaListContent key={JSON.stringify([user?.compte.id,user?.compte.role])}/>}
function TetikasaListContent(){
 const{t}=useLanguage(),{user}=useAuth(),u=useTetikasaUI(),d=useDeliveryText(),c=useProjectListText()
 const[items,setItems]=useState<TetikasaListItem[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[page,setPage]=useState(1),[filter,setFilter]=useState<ProjectFilter>('all')
 const[picker,setPicker]=useState<ParticipationPath|null>(null)
 const[catalogue,setCatalogue]=useState<TransparencyPage|null>(null),[indicatorError,setIndicatorError]=useState(false),[reload,setReload]=useState(0)
 const load=useCallback(()=>{let active=true;setLoading(true);setError('');void listTetikasa().then(r=>{if(active){setItems(r.data??[]);setPage(1)}}).catch(()=>{if(active)setError(t('tetikasa.listLoadError'))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[t]);useEffect(()=>load(),[load])
 useEffect(()=>{let active=true;setCatalogue(null);setIndicatorError(false);void collectProjectPages(query=>getTransparency('projets',query)).then(data=>{if(active)setCatalogue(data)}).catch(()=>{if(active)setIndicatorError(true)});return()=>{active=false}},[reload])
 const metadata=new Map(catalogue?.items.map(p=>[p.id,p])??[])
 const filtered=items.filter(item=>matchesProjectFilter(metadata.get(item.id),filter)),count=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE)),current=Math.min(page,count),rows=filtered.slice((current-1)*PAGE_SIZE,current*PAGE_SIZE)
 const openProjects=items.map(item=>metadata.get(item.id)).filter((p):p is TransparencyRow=>p!==undefined&&isListedProjectOpen(p))
 const labels:Record<string,string>={DRAFITRA:t('tetikasa.statusDraft'),EN_ATTENTE_VALIDATION:t('tetikasaWorkflow.pending'),VALIDE:t('tetikasaWorkflow.valid'),REFUSE:t('tetikasaWorkflow.refused'),MISOKATRA: t('tetikasaWorkflow.openStatus')}
 const chooseOpen=()=>{setFilter(catalogue?'open':'all');setPage(1)}
 return <main className="tetikasa-page tetikasa-list-page tet-ui tet-list-page">
  <ModuleHeading icon={Church} title={c.title} subtitle={c.subtitle} actions={user&&isBusinessManagerRole(user.compte.role)?<Link className="primary" to="/tetikasa/nouveau"><Plus size={17}/>{u.newProject}</Link>:null}/>
  {!loading&&!error&&catalogue&&<ListIndicators data={catalogue}/>}
  {!loading&&!error&&!catalogue&&<div className="tet-list-indicator-state" role="status">{indicatorError?c.unavailable:c.loading}{indicatorError&&<button onClick={()=>setReload(v=>v+1)}><RefreshCw size={14}/>{c.retry}</button>}</div>}
  {loading&&<p role="status">{t('tetikasa.listLoading')}</p>}{error&&<div role="alert"><p>{error}</p><button onClick={()=>void load()}><RefreshCw size={17}/>{t('tetikasa.retry')}</button></div>}
  {!loading&&!error&&<>
   <div className="tet-list-layout"><section id="tet-project-list" className="tet-list-card tet-list-projects"><h2><Layers aria-hidden="true"/>{c.table}</h2>
    <nav className="tet-list-filters" aria-label={t('tetikasa.filterStatus')}>{(['all','open','notOpen','finished'] as const).map(value=><button key={value} disabled={value!=='all'&&!catalogue} aria-pressed={filter===value} onClick={()=>{setFilter(value);setPage(1)}}>{c[value]}</button>)}</nav>
    <p className="tet-list-catalogue-caption">{c.allProjects}</p>
    {!catalogue&&filter!=='all'?<p role="status">{indicatorError?c.unavailable:c.loading}</p>:!rows.length?<div className="tet-list-empty"><FolderKanban aria-hidden="true"/><h3>{c.empty}</h3><p>{c.emptyHelp}</p></div>:<div className="tet-list-table-scroll"><table className="tet-list-table"><colgroup><col className="tet-list-col-project"/><col className="tet-list-col-budget"/><col className="tet-list-col-received"/><col className="tet-list-col-need"/><col className="tet-list-col-coverage"/><col className="tet-list-col-state"/></colgroup><thead><tr>{[c.project,d.budget,c.received,c.need,c.coverage,c.state].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{rows.map(item=>{
     const info=metadata.get(item.id),finance=info?.finances
     return <tr key={item.id}><td><div className="tet-list-project"><ProjectPhoto id={item.id}/><Link to={'/tetikasa/'+item.id} title={item.titre??u.details}>{item.titre||t('tetikasa.untitled')}</Link></div></td>
      <td className="tet-list-amount">{formatBudgetAmount(item.total_budget_calcule,item.devise)}</td>
      <td className="tet-list-amount tet-list-received">{finance?<><strong>{formatBudgetAmount(finance.monnaie,finance.devise)}</strong><small>Fanomezana hafa<br/>{formatBudgetAmount(finance.valeur_non_monetaire,finance.devise)}</small>{finance.valeurs_inconnues>0&&<small>{d.unknown} : {finance.valeurs_inconnues}</small>}</>:c.unavailable}</td>
      <td className="tet-list-amount tet-list-need">{finance?formatBudgetAmount(finance.besoin,finance.devise):c.unavailable}</td>
      <td><ListCoverage project={info}/></td><td><ListState project={info} administrative={labels[item.statut.code]??item.statut.code}/></td>
     </tr>
    })}</tbody></table></div>}
    <footer className="tet-list-pagination"><span>{filtered.length} {t('tetikasa.listCount')}</span><div><button disabled={current===1} onClick={()=>setPage(current-1)} aria-label={d.previous}><ChevronLeft size={16}/></button><span>{current} / {count}</span><button disabled={current===count} onClick={()=>setPage(current+1)} aria-label={d.next}><ChevronRight size={16}/></button></div></footer>
   </section><aside className="tet-list-aside"><ListParticipation onChoose={setPicker}/>{catalogue?<ListOpenProjects projects={openProjects} onViewAll={chooseOpen}/>:<section className="tet-list-card"><h2><Layers aria-hidden="true"/>{c.openedTitle}</h2><p role="status">{indicatorError?c.unavailable:c.loading}</p></section>}</aside></div>
   <TetikasaSpaceLinks className="tet-list-shortcuts"/>
   <ListEducation/>
  </>}
  {picker&&<TetikasaProjectPicker mode={picker} projects={openProjects} ready={!!catalogue} error={indicatorError} onClose={()=>setPicker(null)} onRetry={()=>setReload(v=>v+1)}/>}
 </main>
}
