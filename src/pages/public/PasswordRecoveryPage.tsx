import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { KeyRound, Mail, Eye, EyeOff, ShieldCheck, FileText, Send, Clock, UserRound, ContactRound, Phone, MessageCircle, Search, Lock, List, RotateCcw, CircleArrowRight, Shield, Settings } from 'lucide-react'
import { AUTH_SESSION_EXPIRED_EVENT, ApiError } from '../../api/apiClient'
import { createRecovery,recoveryConfiguration,recoveryErrorText,recoveryPost,recoveryStatus } from '../../api/passwordRecovery'
import { useLanguage } from '../../hooks/useLanguage'
import type { RecoveryStatus,RecoveryTicket,RecoveryOperation } from '../../types/passwordRecovery'
import type { TranslationKey } from '../../i18n/types'
import { PublicNavigation } from '../../components/layout/PublicNavigation'
import './PasswordRecovery.css'
import './PasswordRecoveryPublic.css'
export function PasswordRecoveryPage(){
 const {pathname,hash,search}=useLocation();const navigate=useNavigate();const {t}=useLanguage()
 const [busy,setBusy]=useState(false);const pending=useRef(false);const [error,setError]=useState<unknown>(null);const [done,setDone]=useState(false)
 const [ticket,setTicket]=useState<RecoveryTicket|null>(null);const [status,setStatus]=useState<RecoveryStatus|null>(null);const [emailActive,setEmailActive]=useState<boolean|null>(null)
 const [reference,setReference]=useState('');const [secret,setSecret]=useState('');const [code,setCode]=useState('');const [password,setPassword]=useState('');const [confirmation,setConfirmation]=useState('')
 const [showPassword,setShowPassword]=useState(false)
 const [operation,setOperation]=useState<string|null>(null);const [uncertain,setUncertain]=useState(false);const [needsProof,setNeedsProof]=useState(false);const [copied,setCopied]=useState(false)
 const emailToken=useMemo(()=>{const fragment=new URLSearchParams(hash.slice(1));const query=new URLSearchParams(search);const params=fragment.has('token_hash')?fragment:query;return params.has('type')&&params.get('type')!=='recovery'?'':params.get('token_hash')??''},[hash,search])
 const isNew=pathname==='/nouveau-mot-de-passe';const isRequest=pathname==='/recuperation/demande';const isStatus=pathname==='/recuperation/statut';const isCode=pathname==='/recuperation/code';const isEmail=pathname==='/recuperation/email'
 useEffect(()=>{if(pathname==='/recuperation/email')history.replaceState(history.state,'',pathname);const controller=new AbortController();void recoveryConfiguration(controller.signal).then(r=>setEmailActive(r.data?.email_active??false)).catch(()=>{if(!controller.signal.aborted)setEmailActive(false)});return()=>controller.abort()},[pathname,hash,search])
 async function act(work:()=>Promise<void>){if(pending.current)return;pending.current=true;setBusy(true);setError(null);try{await work()}catch(cause){setError(cause)}finally{pending.current=false;setBusy(false)}}
 function success(){setDone(true);setUncertain(false);setPassword('');setConfirmation('');window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT))}
 async function finish(event:FormEvent){event.preventDefault();if(pending.current)return;if(password!==confirmation||password.length<8||password.length>128){setError(new ApiError(400,{success:false,code:'RECOVERY_PASSWORD_INVALID',message:''}));return}const id=operation??crypto.randomUUID();setOperation(id);await act(async()=>{try{const r=await recoveryPost<RecoveryOperation>('/finaliser',{operation:id,mot_de_passe:password,confirmation});if(r.data?.etat!=='TERMINEE')throw new Error('uncertain');success()}catch(cause){setPassword('');setConfirmation('');if(cause instanceof ApiError&&cause.response?.code==='RECOVERY_PASSWORD_POLICY')setNeedsProof(true);else if(!(cause instanceof ApiError)||cause.status>=500)setUncertain(true);throw cause}})}
 async function checkOperation(){if(!operation)return;await act(async()=>{const result=await recoveryPost<RecoveryOperation>('/operation/statut',{operation});if(result.data?.etat==='TERMINEE')success();else if(result.data?.etat==='REFUSEE'){setNeedsProof(true);setUncertain(false);setError(new ApiError(400,{success:false,code:'RECOVERY_PASSWORD_POLICY',message:''}))}else setError(new ApiError(503,{success:false,code:'RECOVERY_UNCERTAIN',message:''}))})}
 async function copy(value:string){try{await navigator.clipboard.writeText(value);setCopied(true)}catch{setError(new Error('copy'))}}
 const HeadingIcon = isStatus ? Search : isEmail ? Mail : KeyRound
 const heading=isNew?'newPassword':isRequest?'assisted':isStatus?'statusTitle':isCode?'codeTitle':isEmail?'emailVerify':'title'
 return <div className="public-entry recovery-public"><PublicNavigation /><main className="recovery-page" data-recovery-page={pathname}><header className="recovery-tools"><Link to="/connexion">← {t('recovery.back')}</Link></header><div className="recovery-heading"><HeadingIcon aria-hidden="true"/><h1>{t(heading==='title'?'recovery.public.title':heading==='assisted'?'recovery.public.requestTitle':`recovery.${heading}` as TranslationKey)}</h1><p>{t(`recovery.public.${isRequest?'requestIntro':isStatus?'statusIntro':isCode?'codeIntro':isNew?'passwordIntro':isEmail?'emailIntro':'intro'}` as TranslationKey)}</p></div><section className={`recovery-card${!isNew&&!isRequest&&!isStatus&&!isCode&&!isEmail&&!ticket&&!done?' recovery-choice':''}`} aria-busy={busy}>
 {done?<div role="status" className="recovery-success"><h2>{t(isNew?'recovery.passwordChanged':'recovery.accepted')}</h2><p>{t(isNew?'recovery.loginAgain':'recovery.emailAccepted')}</p><Link className="recovery-primary" to="/connexion">{t('recovery.login')}</Link></div>:ticket?<div role="status" data-recovery-ticket><h2>{t('recovery.accepted')}</h2><p>{t('recovery.ticketHelp')}</p><dl><dt>{t('recovery.reference')}</dt><dd><code>{ticket.reference}</code></dd><dt>{t('recovery.statusSecret')}</dt><dd><code>{ticket.suivi}</code></dd></dl><button type="button" onClick={()=>void copy(ticket.reference+'\n'+ticket.suivi)}>{t(copied?'recovery.copied':'recovery.copy')}</button><Link to="/recuperation/statut">{t('recovery.checkStatus')}</Link></div>:isNew?<form onSubmit={e=>void finish(e)} data-recovery-password><p>{t('recovery.passwordHelp')}</p><label>{t('recovery.password')}<input type={showPassword?'text':'password'} autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy||uncertain||needsProof}/></label><label>{t('recovery.confirmation')}<input type={showPassword?'text':'password'} autoComplete="new-password" minLength={8} maxLength={128} value={confirmation} onChange={e=>setConfirmation(e.target.value)} required disabled={busy||uncertain||needsProof}/></label><button className="recovery-visibility" type="button" aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={16} aria-hidden="true"/>:<Eye size={16} aria-hidden="true"/>}{t(showPassword?'recovery.public.hidePassword':'recovery.public.showPassword')}</button>{confirmation&&<p className={`recovery-password-feedback${password===confirmation?' is-match':''}`} role="status">{t(password===confirmation?'recovery.public.passwordMatch':'recovery.public.passwordMismatch')}</p>}{needsProof?<Link className="recovery-primary" to="/mot-de-passe-oublie">{t('recovery.newProof')}</Link>:uncertain?<button type="button" disabled={busy} onClick={()=>void checkOperation()}>{t('recovery.checkOperation')}</button>:<button className="recovery-primary" disabled={busy}>{t(busy?'recovery.working':'recovery.savePassword')}</button>}</form>:isRequest?<div className="recovery-request-panels"><RequestAssistance /><form data-recovery-request onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);void act(async()=>{const result=await createRecovery(Object.fromEntries(data));if(!result.data)throw new Error('unconfirmed');setTicket(result.data)})}}><h2><FileText aria-hidden="true"/>{t('recovery.public.requestForm')}</h2><div className="recovery-grid">{(['nom','prenom','identifiant','contact'] as const).map(name=><label key={name}>{t(name==='identifiant'?'recovery.public.identifier':name==='contact'?'recovery.public.contact':`recovery.${name}`)}<span className="recovery-request-field">{name==='identifiant'?<ContactRound aria-hidden="true"/>:name==='contact'?<Phone aria-hidden="true"/>:<UserRound aria-hidden="true"/>}<input name={name} placeholder={t(`recovery.public.${name}Placeholder`)} autoComplete={name==='nom'?'family-name':name==='prenom'?'given-name':name==='contact'?'tel':'username'} required={name!=='identifiant'} maxLength={name==='nom'||name==='prenom'?100:255} disabled={busy}/></span></label>)}</div><label>{t('recovery.public.optionalMessage')}<span className="recovery-request-field"><MessageCircle aria-hidden="true"/><textarea placeholder={t('recovery.public.messagePlaceholder')} name="message" maxLength={1000} disabled={busy}/></span></label><button className="recovery-primary" disabled={busy}><Send aria-hidden="true"/>{t(busy?'recovery.working':'recovery.public.sendRequest')}</button></form></div>:isStatus?<div className="recovery-request-panels recovery-status-panels"><StatusAssistance /><form data-recovery-status onSubmit={e=>{e.preventDefault();void act(async()=>{setStatus(null);const result=await recoveryStatus(reference,secret);setStatus(result.data??null)})}}><h2><FileText aria-hidden="true"/>{t('recovery.checkStatus')}</h2><label>{t('recovery.reference')}<span className="recovery-request-field"><UserRound aria-hidden="true"/><input value={reference} onChange={e=>setReference(e.target.value)} maxLength={36} required autoComplete="off"/></span></label><label>{t('recovery.statusSecret')}<span className="recovery-request-field"><Lock aria-hidden="true"/><input type="password" value={secret} onChange={e=>setSecret(e.target.value)} maxLength={43} required autoComplete="off"/></span></label><button className="recovery-primary" disabled={busy}><Search aria-hidden="true"/>{t('recovery.checkStatus')}</button></form></div>:isCode?<div className="recovery-request-panels recovery-code-panels"><CodeAssistance /><form data-recovery-code onSubmit={e=>{e.preventDefault();void act(async()=>{await recoveryPost('/code/verifier',{reference,code});setCode('');navigate('/nouveau-mot-de-passe')})}}><h2><FileText aria-hidden="true"/>{t('recovery.public.codeFormTitle')}</h2><label>{t('recovery.reference')}<span className="recovery-request-field"><UserRound aria-hidden="true"/><input value={reference} onChange={e=>setReference(e.target.value)} maxLength={36} required autoComplete="off"/></span></label><label>{t('recovery.code')}<span className="recovery-request-field"><Lock aria-hidden="true"/><input value={code} onChange={e=>setCode(e.target.value)} maxLength={24} required autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false}/></span></label><button className="recovery-primary" disabled={busy}><CircleArrowRight aria-hidden="true"/>{t('recovery.continue')}</button></form></div>:isEmail?<form data-recovery-email-verify onSubmit={e=>{e.preventDefault();void act(async()=>{await recoveryPost('/email/verifier',{token_hash:emailToken});navigate('/nouveau-mot-de-passe')})}}><p>{t('recovery.emailVerifyHelp')}</p><button className="recovery-primary" disabled={busy||!emailToken}>{t('recovery.continue')}</button><Link to="/mot-de-passe-oublie">{t('recovery.newLink')}</Link></form>:<><article className="recovery-email-method"><span className="recovery-method-icon"><Mail size={21} aria-hidden="true"/></span><h2>{t('recovery.email')}</h2><p>{t('recovery.public.emailHelp')}</p>{emailActive===null?<p role="status" className="recovery-availability">{t('recovery.loading')}</p>:emailActive===false?<p role="status" className="recovery-availability">{t('recovery.public.soon')}</p>:<form data-recovery-email onSubmit={e=>{e.preventDefault();const email=String(new FormData(e.currentTarget).get('email'));void act(async()=>{await recoveryPost('/email',{email});setDone(true)})}}><label>{t('recovery.emailAddress')}<input name="email" type="email" maxLength={255} required autoComplete="email" placeholder="nom@exemple.com"/></label><button className="recovery-primary" disabled={busy}>{t(busy?'recovery.working':'recovery.sendEmail')}</button></form>}</article><article className="recovery-method"><span className="recovery-method-icon"><ShieldCheck size={21} aria-hidden="true"/></span><span className="recovery-availability is-available">{t('recovery.public.available')}</span><h2>{t('recovery.public.assistedTitle')}</h2><p>{t('recovery.assistedHelp')}</p><Link className="recovery-primary" to="/recuperation/demande">{t('recovery.public.requestTitle')}</Link></article></>}

 {status&&<section className="recovery-status-result"><h2><List aria-hidden="true"/>{t('recovery.public.statusResult')}</h2><div className="recovery-status" data-state={status.etat} role="status"><strong>{t(`recovery.states.${status.etat}`)}</strong><p>{t('recovery.statusHelp')}</p></div></section>}{error!==null&&<p className="recovery-error" role="alert">{recoveryErrorText(error,t)}</p>}</section>{!done&&!ticket&&!isNew&&!isEmail&&<nav className="recovery-links" aria-label={t('recovery.navigation')}>{(isRequest||isStatus||isCode)&&<Link to="/mot-de-passe-oublie">{isStatus&&<RotateCcw aria-hidden="true"/>}{isCode&&<Settings aria-hidden="true"/>}{t('recovery.public.methods')}</Link>}{!isStatus&&<Link to="/recuperation/statut">{(isRequest||isCode)&&<Search aria-hidden="true"/>}{t('recovery.checkStatus')}</Link>}{!isCode&&<Link to="/recuperation/code">{(isRequest||isStatus)&&<KeyRound aria-hidden="true"/>}{t('recovery.haveCode')}</Link>}</nav>}<p className="recovery-privacy">{t('recovery.privacy')}</p></main></div>
}

function RequestAssistance() {
  const { t } = useLanguage()
  const steps = [
    { Icon: FileText, title: 'recovery.public.requestFill', text: 'recovery.identityHelp' },
    { Icon: Send, title: 'recovery.public.sendRequest', text: 'recovery.public.requestReview' },
    { Icon: Clock, title: 'recovery.checkStatus', text: 'recovery.public.requestFollow' },
  ] as const

  return (
    <aside className="recovery-request-assistance">
      <h2><ShieldCheck aria-hidden="true" />{t('recovery.public.assistedTitle')}</h2>
      <p>{t('recovery.assistedHelp')}</p>
      <ul>
        {steps.map(({ Icon, title, text }) => (
          <li key={title}>
            <span className="recovery-request-step-icon"><Icon aria-hidden="true" /></span>
            <div><strong>{t(title)}</strong><p>{t(text)}</p></div>
          </li>
        ))}
      </ul>
    </aside>
  )
}

function StatusAssistance() {
  const { t } = useLanguage()

  return (
    <aside className="recovery-request-assistance">
      <h2><ShieldCheck aria-hidden="true" />{t('recovery.public.statusSecurity')}</h2>
      <p>{t('recovery.public.statusCredentialsHelp')}</p>
      <ul>
        <li>
          <span className="recovery-request-step-icon"><FileText aria-hidden="true" /></span>
          <div><strong>{t('recovery.reference')}</strong><p>{t('recovery.public.statusReferenceHelp')}</p></div>
        </li>
        <li>
          <span className="recovery-request-step-icon"><Lock aria-hidden="true" /></span>
          <div><strong>{t('recovery.statusSecret')}</strong><p>{t('recovery.public.statusSecretHelp')}</p></div>
        </li>
      </ul>
    </aside>
  )
}

function CodeAssistance() {
  const { t } = useLanguage()
  return (
    <aside className="recovery-request-assistance">
      <h2><span className="recovery-code-shield" aria-hidden="true"><Shield /><Lock /></span>{t('recovery.public.codeSecurity')}</h2>
      <p>{t('recovery.public.codeCredentials')}</p>
      <ul>
        <li>
          <span className="recovery-request-step-icon"><Clock aria-hidden="true" /></span>
          <div><strong>{t('recovery.public.codeValidity')}</strong><p>{t('recovery.public.codeValidityHelp')}</p></div>
        </li>
        <li>
          <span className="recovery-request-step-icon"><RotateCcw aria-hidden="true" /></span>
          <div><strong>{t('recovery.public.codeAttempts')}</strong><p>{t('recovery.public.codeAttemptsHelp')}</p></div>
        </li>
      </ul>
      <p className="recovery-code-note">{t('recovery.public.codeRegistrationHelp')}</p>
    </aside>
  )
}
