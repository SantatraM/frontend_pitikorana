import {useCallback,useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {ShieldCheck} from 'lucide-react'
import {useAuth} from '../../hooks/useAuth'
import {useLanguage} from '../../hooks/useLanguage'
import {financeGet,getFinanceContext} from '../../api/tetikasaParticipation'
import type {FinanceContext} from '../../types/tetikasaParticipation'
import type {TranslationKey} from '../../i18n/types'
import {ModuleHeading} from '../../components/tetikasa/TetikasaUI'
import {useTetikasaNavigationText} from '../../components/tetikasa/TetikasaNavigation'
import {FinancialPinInput,FinancialPinLink,useFinancialSettingsWrite} from '../../components/tetikasa/TetikasaFinancialSettings'

export function TetikasaHabilitationsPage(){const{user}=useAuth(),c=useTetikasaNavigationText();return user?.compte.statut==='ACTIF'&&['ADMIN','PASTEUR'].includes(user.compte.role)?<HabilitationsContent key={user.compte.id}/>:<main className="tet-ui tet-space-page"><p role="alert">{c.forbidden}</p></main>}
function HabilitationsContent(){
 const{t}=useLanguage(),c=useTetikasaNavigationText(),tr=(k:string)=>t(('finance.'+k) as TranslationKey),[context,setContext]=useState<FinanceContext|null>(null),[accounts,setAccounts]=useState<Array<{id:string;nom:string;prenom:string|null}>>([]),[search,setSearch]=useState(''),[account,setAccount]=useState(''),[scope,setScope]=useState(''),[reason,setReason]=useState(''),[pin,setPin]=useState(''),[error,setError]=useState(''),op=useFinancialSettingsWrite()
 const load=useCallback(async()=>{try{setContext(await getFinanceContext());setError('')}catch{setError(t('finance.unavailable'))}},[t]);useEffect(()=>{void load()},[load])
 async function write(path:string,body:Record<string,unknown>){const result=await op.write(path,{...body,pin});setPin('');if(result)await load()}
 return <main className="tet-ui tet-space-page"><Link to="/tetikasa">← {c.back}</Link><ModuleHeading icon={ShieldCheck} title={c.grants} subtitle={tr('function')}/><FinancialPinLink/>{(error||op.error)&&<p role="alert">{error||op.error}</p>}{op.notice&&<p role="status">{op.notice}</p>}{!context&&!error&&<p role="status">{tr('loading')}</p>}
  {context?.gestionnaire&&<><div className="tet-space-grid"><section><h2>{tr('grant')}</h2><form onSubmit={e=>{e.preventDefault();void financeGet<Array<{id:string;nom:string;prenom:string|null}>>('/comptes?q='+encodeURIComponent(search)).then(setAccounts).catch(()=>setError(tr('error')))}}><label>{tr('account')}<input minLength={2} required value={search} onChange={e=>setSearch(e.target.value)}/></label><button disabled={op.busy||op.uncertain}>{tr('search')}</button></form>
   <form onSubmit={e=>{e.preventDefault();void write('/habilitations',{id_compte:account,perimetre:scope})}}><fieldset disabled={op.busy||op.uncertain}><label>{tr('account')}<select required value={account} onChange={e=>setAccount(e.target.value)}><option value="">{tr('choose')}</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.nom} {a.prenom}</option>)}</select></label><label>{c.scope}<select required value={scope} onChange={e=>setScope(e.target.value)}><option value="">{c.selectScope}</option><option value="EGLISE">{tr('church')}</option><option value="ZA">{tr('za')}</option></select></label></fieldset><FinancialPinInput value={pin} onChange={setPin}/><button disabled={op.busy||op.uncertain}>{tr('grant')}</button></form></section>
   <section><h2>{tr('function')}</h2><label>{tr('reason')}<textarea disabled={op.busy||op.uncertain} value={reason} onChange={e=>setReason(e.target.value)}/></label>{context.habilitations.map(h=><article key={h.id}><strong>{h.nom} {h.prenom}</strong><p>{tr('function')} · {h.perimetre} · {tr(h.etat==='ACTIF'?'active':'revoked')}</p>{'date_attribution' in h&&typeof h.date_attribution==='string'&&<time>{h.date_attribution}</time>}{h.etat==='ACTIF'&&<button disabled={op.busy||op.uncertain||!reason.trim()||pin.length!==6} onClick={()=>void write('/habilitations/'+h.id+'/revoquer',{revision:h.revision,motif:reason})}>{tr('revoke')}</button>}</article>)}</section></div>
   {op.uncertain&&<div role="alert"><p>{tr('uncertain')}</p><FinancialPinInput value={pin} onChange={setPin}/><button disabled={op.busy||pin.length!==6} onClick={()=>void op.retry({pin}).then(async result=>{setPin('');if(result)await load()})}>{tr('retry')}</button></div>}
   <details><summary>{tr('history')}</summary>{context.historique_habilitations.map((h,i)=><article key={i}><h3>{tr('events.'+h.action)}</h3><time>{h.date_action}</time><pre>{JSON.stringify({avant:h.donnees_avant,apres:h.donnees_apres},null,2)}</pre></article>)}</details>
  </>}{context&&!context.gestionnaire&&<p role="alert">{c.forbidden}</p>}
 </main>
}
