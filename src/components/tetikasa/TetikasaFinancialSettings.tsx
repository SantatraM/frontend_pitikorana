import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {ShieldCheck} from 'lucide-react'
import {ApiError} from '../../api/apiClient'
import {getTetikasa} from '../../api/tetikasa'
import {financeGet,financeWrite} from '../../api/tetikasaParticipation'
import {useLanguage} from '../../hooks/useLanguage'
import type {TranslationKey} from '../../i18n/types'
import type {TetikasaDetail} from '../../types/tetikasa'
import {useTetikasaNavigationText} from './TetikasaNavigation'

// The same stable idempotency/uncertainty mechanism as the relocated forms.
export function useFinancialSettingsWrite(){
 const{t}=useLanguage(),tr=(k:string)=>t(('finance.'+k) as TranslationKey),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const lock=useRef(false),attempt=useRef<{path:string;body:Record<string,unknown>;method:string;key:string}|null>(null)
 async function write(path:string,body:Record<string,unknown>,method='POST'){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('')
  const{pin,mot_de_passe,...safe}=body;attempt.current??={path,body:safe,method,key:crypto.randomUUID()}
  try{const pending=attempt.current;const result=await financeWrite<Record<string,unknown>>(pending.path,{...pending.body,...(pin!==undefined?{pin}:{}),...(mot_de_passe!==undefined?{mot_de_passe}:{})},pending.key,pending.method);attempt.current=null;setUncertain(false);setNotice(tr('done'));return result}
  catch(e){if(e instanceof ApiError&&e.status<500){attempt.current=null;setUncertain(false)}else setUncertain(true);setError(e instanceof ApiError?(e.status===409?tr('conflict'):e.status===503?tr('unavailable'):tr('error')):tr('error'))}
  finally{lock.current=false;setBusy(false)}
 }
 const retry=(secrets:Record<string,unknown>)=>attempt.current?write(attempt.current.path,secrets,attempt.current.method):Promise.resolve(undefined)
 return{write,retry,busy,uncertain,error,notice}
}
export function FinancialPinInput({value,onChange}:{value:string;onChange:(v:string)=>void}){const{t}=useLanguage();return <label>{t('finance.pin')}<input required type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" value={value} onChange={e=>onChange(e.target.value.replace(/\D/g,''))}/></label>}
export function FinancialPinSettings({open=false}:{open?:boolean}){
 const{t}=useLanguage(),c=useTetikasaNavigationText(),[configured,setConfigured]=useState<boolean|null>(null),[loadError,setLoadError]=useState(false),[password,setPassword]=useState(''),[pin,setPin]=useState(''),op=useFinancialSettingsWrite()
 useEffect(()=>{let active=true;void financeGet<{configured:boolean}>('/pin').then(r=>{if(active)setConfigured(r.configured)}).catch(()=>{if(active)setLoadError(true)});return()=>{active=false}},[])
 return <details className="tet-financial-settings" open={open||undefined}><summary><ShieldCheck size={16}/>{c.pinSettings}</summary>{loadError?<p role="alert">{t('finance.unavailable')}</p>:configured===null?<p role="status">{t('finance.loading')}</p>:configured?<p>{t('finance.pinReady')}</p>:<form onSubmit={async e=>{e.preventDefault();const result=await op.write('/pin',{pin,mot_de_passe:password});setPassword('');setPin('');if(result)setConfigured(true)}}><fieldset disabled={op.busy||op.uncertain}><label>{t('finance.password')}<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label></fieldset>{op.uncertain&&<label>{t('finance.password')}<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>}<FinancialPinInput value={pin} onChange={setPin}/><button disabled={op.busy}>{t(op.uncertain?'finance.retry':'finance.enroll')}</button></form>}{op.error&&<p role="alert">{op.error}</p>}{op.uncertain&&<p role="alert">{t('finance.uncertain')}</p>}{op.notice&&<p role="status">{op.notice}</p>}</details>
}
export function ProjectFinancialScope({project,onUpdated}:{project:TetikasaDetail;onUpdated:(p:TetikasaDetail)=>void}){
 const{t}=useLanguage(),c=useTetikasaNavigationText(),[scope,setScope]=useState(project.perimetre_financier??''),[reloadFailed,setReloadFailed]=useState(false),op=useFinancialSettingsWrite()
 return <details className="tet-financial-settings"><summary>{c.scope} : {project.perimetre_financier??t('finance.scopeMissing')}</summary><form onSubmit={async e=>{e.preventDefault();if(!['EGLISE','ZA'].includes(scope))return;const result=await op.write('/projets/'+project.id+'/perimetre',{revision:project.revision,perimetre:scope},'PUT');if(result){try{const response=await getTetikasa(project.id);if(response.data)onUpdated(response.data);else setReloadFailed(true)}catch{setReloadFailed(true)}}}}><fieldset disabled={op.busy||op.uncertain}><label>{c.scope}<select required value={scope} onChange={e=>setScope(e.target.value)}><option value="">{c.selectScope}</option><option value="EGLISE">{t('finance.church')}</option><option value="ZA">{t('finance.za')}</option></select></label></fieldset><button disabled={op.busy}>{t(op.uncertain?'finance.retry':'finance.scopeSave')}</button></form>{op.error&&<p role="alert">{op.error}</p>}{op.uncertain&&<p role="alert">{t('finance.uncertain')}</p>}{op.notice&&<p role="status">{op.notice}</p>}{reloadFailed&&<p role="alert">{t('finance.unavailable')} <button onClick={()=>void getTetikasa(project.id).then(r=>{if(r.data){onUpdated(r.data);setReloadFailed(false)}}).catch(()=>setReloadFailed(true))}>{t('tetikasaWorkflow.reload')}</button></p>}</details>
}
export function FinancialPinLink(){const c=useTetikasaNavigationText();return <Link to="/tetikasa/finances?securite=pin">{c.pinSettings}</Link>}
