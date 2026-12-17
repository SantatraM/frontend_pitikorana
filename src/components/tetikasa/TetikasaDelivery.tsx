import {Metric,Progress,useTetikasaUI} from './TetikasaUI'
import type {TranslationKey} from '../../i18n/types'
import {useAuth} from '../../hooks/useAuth'
import {useCallback,useEffect,useRef,useState} from 'react'
import type {FormEvent,ReactNode} from 'react'
import {Link} from 'react-router-dom'
import {ClipboardCheck,Camera,Package,Play,CheckCircle2,ShieldCheck,Target,Banknote,Gift,Wallet} from 'lucide-react'
import {ApiError} from '../../api/apiClient'
import {deliveryWrite,deliveryUpload,downloadDelivery,getDelivery,getDeliveryFile} from '../../api/tetikasaDelivery'
import {useLanguage} from '../../hooks/useLanguage'
import {deliveryFr,deliveryMg} from '../../i18n/tetikasaDelivery'
import type {Closure,DeliveryAction,DeliveryFinance,DeliveryOverview} from '../../types/tetikasaDelivery'
import {formatBudgetAmount} from '../../utils/tetikasaBudget'
import './TetikasaDelivery.css'

export function useDeliveryText(){const{language}=useLanguage();return language==='mg'?deliveryMg:deliveryFr}
export function DeliveryNumbers({data}:{data:DeliveryFinance}){
 const t=useDeliveryText(),amount=(v:string|null)=>v===null?'—':formatBudgetAmount(v,data.devise)
 const numbers:[string,string|null][]=[[t.pendingReceived,data.en_attente],[t.budget,data.budget],[t.historicalAllocation,data.affectations_historiques],[t.outgoingAllocation,data.reaffecte_sortant],[t.incomingAllocation,data.reaffecte_entrant],[t.money,data.monnaie],[t.other,data.valeur_non_monetaire],[t.need,data.besoin],[t.surplus,data.excedent],[t.trust,data.tahirim_affecte],[t.cash,data.soldes?.solde??null],[t.reserved,data.soldes?.reserve??null],[t.available,data.soldes?.disponible??null],[t.paid,data.soldes?.decaisse??null],[t.returns,data.retours],[t.net,data.sorties_nettes],[t.advances,data.avances]]
 return <><dl className="tet-ui-metrics"><Metric icon={Target} label={t.budget} value={amount(data.budget)}/><Metric icon={Banknote} label={t.money} value={amount(data.monnaie)} tone="green"/><Metric icon={Gift} label={t.other} value={amount(data.valeur_non_monetaire)}/><Metric icon={Wallet} label={t.need} value={amount(data.besoin)} tone="orange"/></dl><Progress label={t.coverage} value={data.pourcentage}/><details className="tet-ui-finance-details"><summary>{t.current}</summary><dl className="tet-d-numbers">{numbers.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{amount(value)}</dd></div>)}</dl><p>{t.coverage} : {data.pourcentage===null?t.unavailable:data.pourcentage+' %'} · {t.unknown} : {data.valeurs_inconnues}</p></details></>
}
function Field({label,children}:{label:string;children:ReactNode}){return <label className="tet-d-field"><span>{label}</span>{children}</label>}
const values=(e:FormEvent<HTMLFormElement>)=>Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string,string>
export function TetikasaDelivery({id,onClosed,onOverview,refreshKey}:{id:string;onClosed?:()=>void;onOverview?:(data:DeliveryOverview|null)=>void;refreshKey?:string}){
 const {user}=useAuth()
 const u=useTetikasaUI(),[panel,setPanel]=useState('actions')
 const {t:translate}=useLanguage(),t=useDeliveryText(),[data,setData]=useState<DeliveryOverview|null>(null),[error,setError]=useState(''),[success,setSuccess]=useState(''),[busy,setBusy]=useState(false)
 const running=useRef(false),pending=useRef<null|(()=>Promise<unknown>)>(null),[uncertain,setUncertain]=useState(false),alive=useRef(true)
 const closedCallback=useRef(onClosed);closedCallback.current=onClosed
 const overviewCallback=useRef(onOverview);overviewCallback.current=onOverview
 const loadSequence=useRef(0)
 const load=useCallback(async()=>{const sequence=++loadSequence.current;try{const r=await getDelivery(id);if(alive.current&&sequence===loadSequence.current){setData(r);overviewCallback.current?.(r);if(r.projet.cloture_etat==='CLOTURE')closedCallback.current?.()}}catch{if(alive.current&&sequence===loadSequence.current){setError(t.error);overviewCallback.current?.(null)}}},[id,t.error])
 useEffect(()=>{alive.current=true;void load();return()=>{alive.current=false}},[load,refreshKey])
 async function execute(work:()=>Promise<unknown>){
  if(running.current)return;running.current=true;setBusy(true);setError('');setSuccess('');
  try{await work();pending.current=null;setUncertain(false);setSuccess(t.success);await load();window.dispatchEvent(new Event('tetikasa-finance-refresh'))}
  catch(e){const unknown=!(e instanceof ApiError)||e.status>=500;pending.current=unknown?work:null;setUncertain(unknown);setError(unknown?t.uncertain:e instanceof ApiError&&e.status===409?t.conflict:t.error)}
  finally{running.current=false;if(alive.current)setBusy(false)}
 }
 function send(path:string,body:object,method='POST'){if(pending.current)return;const key=crypto.randomUUID();void execute(()=>deliveryWrite('/projets/'+encodeURIComponent(id)+path,body,key,method))}
 function form(path:string,body:(v:Record<string,string>)=>object,method='POST'){return(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();send(path,body(values(e)),method)}}
 const state=(v:string)=>t[v as 'NON_COMMENCE'|'EN_COURS'|'TERMINE'|'CLOTURE'|'OUVERT'|'PREPARATION'|'VALIDEE'|'REFUSEE'|'PROPOSEE']??v
 const date=()=>new Date().toLocaleDateString('en-CA'),pin=<Field label={t.pin}><input name="pin" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" required/></Field>
 const submit=(label=t.save,extraDisabled=false)=><button disabled={busy||uncertain||extraDisabled} type="submit">{label}</button>
 if(!data)return <section className="tet-d"><p role="status">{error||t.loading}</p>{error&&<button onClick={()=>void load()}>{t.reload}</button>}</section>
 const project=data.projet,edit=data.permissions.suivre,manager=data.permissions.gerer
 const baseReport=(v:Record<string,string>)=>({motif:v.motif,resultats:v.resultats,traitement_materiel:data.materiel.filter(m=>m.restant===null||!/^(0|0\.0+)$/.test(m.restant)).map(m=>({id:m.id,origine:m.origine,decision:'CONSERVATION_PROJET',motif:v.traitement}))})
 return <section className="tet-d" aria-label={t.title}>
  <header><h2><ClipboardCheck aria-hidden="true"/> {t.title}</h2><button disabled={busy||uncertain} onClick={()=>void load()}>{t.reload}</button><Link to={`/tetikasa/mangarahara/projets?projet=${id}`}>{t.transparency} →</Link></header>
  {error&&<p className="form-error" role="alert">{error}</p>}{success&&<p role="status">{success}</p>}
  {uncertain&&<button disabled={busy} onClick={()=>pending.current&&void execute(pending.current)}>{t.retry}</button>}
  <p><strong>{state(project.realisation_etat)}</strong> · {state(project.cloture_etat)} · {t.physical} : {data.avancement?.pourcentage??'—'} %</p>
  <dl className="tet-d-numbers"><div><dt>{t.start}</dt><dd>{project.date_debut_reelle??'—'}</dd></div><div><dt>{t.end}</dt><dd>{project.date_fin_reelle??'—'}</dd></div></dl>
  <h3>{t.current}</h3><DeliveryNumbers data={data.finances}/>
  {manager&&project.cloture_etat!=='CLOTURE'&&project.realisation_etat!=='TERMINE'&&<details className="tet-ui-action-details"><summary>{project.realisation_etat==='NON_COMMENCE'?t.begin:t.finish}</summary><form className="tet-d-inline" onSubmit={form('/realisation',v=>({action:project.realisation_etat==='NON_COMMENCE'?'COMMENCER':'TERMINER',revision:project.revision,date:v.date,commentaire:v.commentaire,pin:v.pin}))}>
   <h3>{project.realisation_etat==='NON_COMMENCE'?<><Play size={18}/>{t.begin}</>:<><CheckCircle2 size={18}/>{t.finish}</>}</h3>
   <Field label={t.date}><input name="date" type="date" required defaultValue={date()}/></Field><Field label={t.comment}><textarea name="commentaire" required={project.realisation_etat==='EN_COURS'}/></Field>{pin}{submit()}
  </form></details>}
  <nav className="tet-ui-section-nav" aria-label={t.title}>{[['actions',t.actions],['reports',t.reports],['photos',u.photos],['material',t.material],['closure',t.closure]].map(([key,label])=><button key={key} aria-pressed={panel===key} aria-controls={'tet-delivery-'+key} onClick={()=>setPanel(key)}>{label}</button>)}</nav>
  <div id="tet-delivery-actions" hidden={panel!=='actions'}><h3>{t.actions}</h3><div className="tet-d-grid">{data.actions.map(a=><Action key={a.id+':'+a.revision_realisation} action={a} editable={edit&&project.realisation_etat==='EN_COURS'} disabled={busy||uncertain} submit={(b)=>send('/actions/'+a.id,b,'PUT')}/>)}</div>
  {!data.actions.length&&<p>{t.unavailable}</p>}
  </div><section id="tet-delivery-reports" hidden={panel!=='reports'}><h3>{t.reports}</h3>{!data.rapports.length&&<p>{t.empty}</p>}{data.rapports.map(r=><article className="tet-d-card" key={r.id}><h4>{r.titre}</h4><time>{r.date_rapport.slice(0,10)}</time><p>{r.description}</p><p>{t.results} : {r.resultats||'—'}</p><p>{t.difficulties} : {r.difficultes||'—'}</p><p>{t.nextSteps} : {r.etapes_suivantes||'—'}</p></article>)}
   {edit&&<details className="tet-ui-action-details"><summary>{t.newReport}</summary><form onSubmit={e=>{e.preventDefault();const v=values(e);const selected=new FormData(e.currentTarget).getAll('actions').map(String);send('/rapports',{date:v.date,titre:v.titre,description:v.description,resultats:v.resultats,difficultes:v.difficultes,etapes_suivantes:v.etapes_suivantes,actions:selected})}}>
    <h4>{t.newReport}</h4><Field label={t.date}><input name="date" type="date" required defaultValue={date()}/></Field><Field label={t.titleField}><input name="titre" required maxLength={300}/></Field><Field label={t.description}><textarea name="description" required/></Field>
    <Field label={t.results}><textarea name="resultats"/></Field><Field label={t.difficulties}><textarea name="difficultes"/></Field><Field label={t.nextSteps}><textarea name="etapes_suivantes"/></Field>
    <fieldset><legend>{t.actions}</legend>{data.actions.map(a=><label key={a.id}><input type="checkbox" name="actions" value={a.id}/>{a.titre}</label>)}</fieldset>{submit()}
   </form></details>}
  </section>
  <section id="tet-delivery-photos" hidden={panel!=='photos'}><h3><Camera size={19}/> {t.photos}</h3><div className="tet-ui-photo-gallery">{(['AVANT','PENDANT','APRES'] as const).map(category=><section className="tet-ui-photo-category" key={category}><h4>{t[category]}</h4>{data.pieces.filter(p=>p.categorie===category).map(p=><article key={p.id}><FollowupImage id={p.id} caption={p.legende||p.nom}/><p>{p.legende}</p><time>{p.date_document.slice(0,10)}</time><button onClick={()=>void downloadDelivery(p.id,p.nom).catch(()=>setError(t.error))}>{t.download}</button></article>)}{!data.pieces.some(p=>p.categorie===category)&&<p>{t.empty}</p>}</section>)}</div>
   {data.pieces.some(p=>p.categorie==='JUSTIFICATIF')&&<details className="tet-ui-action-details"><summary>{t.JUSTIFICATIF}</summary>{data.pieces.filter(p=>p.categorie==='JUSTIFICATIF').map(p=><p key={p.id}>{p.nom}<button onClick={()=>void downloadDelivery(p.id,p.nom).catch(()=>setError(t.error))}>{t.download}</button></p>)}</details>}
   {(edit||manager)&&<details className="tet-ui-action-details"><summary>{t.upload}</summary><form onSubmit={e=>{e.preventDefault();if(pending.current)return;const v=values(e),f=new FormData(e.currentTarget).get('file');if(!(f instanceof File))return;const key=crypto.randomUUID();void execute(()=>deliveryUpload(id,f,{categorie:v.categorie,date:v.date,legende:v.legende,id_action:v.id_action||null,id_rapport:v.id_rapport||null},key))}}>
    <Field label={t.state}><select name="categorie">{(['AVANT','PENDANT','APRES','JUSTIFICATIF'] as const).filter(c=>project.cloture_etat!=='CLOTURE'||c==='JUSTIFICATIF').map(c=><option key={c} value={c}>{t[c]}</option>)}</select></Field><Field label={t.date}><input name="date" type="date" required defaultValue={date()}/></Field><Field label={t.caption}><input name="legende" maxLength={1000}/></Field>
    <Field label={t.actions}><select name="id_action"><option value="">—</option>{data.actions.map(a=><option key={a.id} value={a.id}>{a.titre}</option>)}</select></Field><Field label={t.reports}><select name="id_rapport"><option value="">—</option>{data.rapports.map(r=><option key={r.id} value={r.id}>{r.titre}</option>)}</select></Field>
    <Field label={t.file}><input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required/></Field>{submit(t.upload)}
   </form></details>}
  </section>
  <section id="tet-delivery-material" hidden={panel!=='material'}><h3><Package size={19}/> {t.material}</h3><p>{t.noFinancialEffect}</p><div className="tet-d-table"><table><thead><tr>{[t.origin,t.description,t.quantity,t.used,t.remaining].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{data.materiel.map(m=><tr key={m.origine+m.id}><td>{m.origine==='DON'?t.DON:t.ACHAT}<small>{m.reference}</small></td><td>{m.designation||'—'}</td><td>{m.quantite??'—'} {m.unite}</td><td>{m.utilise}</td><td>{m.restant??'—'}</td></tr>)}</tbody></table></div>
   {edit&&<details className="tet-ui-action-details"><summary>{t.use}</summary><form onSubmit={form('/utilisations',v=>{const m=data.materiel.find(x=>x.origine+':'+x.id===v.source)!;return{origine:m.origine,id_origine:m.id,quantite:v.quantite,unite:m.unite,date:v.date,id_action:v.id_action||null,id_piece:v.id_piece||null,commentaire:v.commentaire}})}>
    <Field label={t.origin}><select name="source" required><option value="">—</option>{data.materiel.filter(m=>m.quantite!==null).map(m=><option key={m.origine+m.id} value={m.origine+':'+m.id}>{m.designation} · {m.reference} · {m.restant} {m.unite}</option>)}</select></Field><Field label={t.quantity}><input name="quantite" inputMode="decimal" pattern="[0-9]+([.][0-9]{1,3})?" required/></Field><Field label={t.date}><input name="date" type="date" required defaultValue={date()}/></Field>
    <Field label={t.actions}><select name="id_action"><option value="">—</option>{data.actions.map(a=><option key={a.id} value={a.id}>{a.titre}</option>)}</select></Field><Field label={t.authorizationFile}><select name="id_piece"><option value="">—</option>{data.pieces.map(p=><option key={p.id} value={p.id}>{p.nom}</option>)}</select></Field><Field label={t.comment}><textarea name="commentaire" required/></Field>{submit(t.use)}
   </form></details>}
   {data.utilisations.map(u=><article className="tet-d-card" key={u.id+':'+u.revision}><p>{u.commentaire} — {u.quantite} {u.unite}</p>{edit&&<details className="tet-ui-action-details"><summary>{t.correct}</summary><form onSubmit={form('/utilisations/'+u.id,v=>({revision:u.revision,quantite:v.quantite,motif:v.motif}),'PUT')}><Field label={t.quantity}><input name="quantite" defaultValue={u.quantite} required inputMode="decimal"/></Field><Field label={t.reason}><input name="motif" required/></Field>{submit(t.correct)}</form></details>}</article>)}
  </section>
  <section id="tet-delivery-closure" hidden={panel!=='closure'}><h3><ShieldCheck size={19}/> {t.closure}</h3>
   {manager&&<><h4>{t.blocks}</h4>{data.blocages.map(b=><p key={b.code+b.detail}>{t.blockers[b.code as keyof typeof t.blockers]??b.code} · {b.detail}</p>)}
    {data.permissions.cloturer&&!data.clotures.some(c=>c.statut!=='REFUSEE')&&<details className="tet-ui-action-details"><summary>{t.requestClosure}</summary><form onSubmit={form('/clotures',v=>({...baseReport(v),revision:project.revision}))}><Field label={t.reason}><textarea name="motif" required/></Field><Field label={t.results}><textarea name="resultats" required/></Field><Field label={t.materialTreatment}><textarea name="traitement" required={data.materiel.some(m=>m.restant!=='0')}/></Field>{submit(t.requestClosure)}</form></details>}
   </>}
   {data.clotures.map(c=><article className="tet-d-card" key={c.id+':'+c.revision}><h4>{c.reference} · {state(c.statut)}</h4><p>{c.resultats}</p>{c.bilan&&<><h4>{t.initialReport}</h4><ClosureReport dossier={c}/><DeliveryNumbers data={c.bilan.finances}/></>}
    {manager&&c.statut==='PREPARATION'&&<><details className="tet-ui-action-details"><summary>{t.closure}</summary><form onSubmit={form('/clotures/'+c.id,v=>({...baseReport(v),revision:c.revision}),'PUT')}><Field label={t.reason}><textarea name="motif" defaultValue={c.motif} required/></Field><Field label={t.results}><textarea name="resultats" defaultValue={c.resultats} required/></Field><Field label={t.materialTreatment}><textarea name="traitement"/></Field>{submit(t.refreshClosure,c.personne_initiateur!==user?.personne.id)}</form></details>
     <details className="tet-ui-action-details"><summary>{t.closure}</summary><form onSubmit={e=>{e.preventDefault();const v=values(e),button=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;send('/clotures/'+c.id+'/decision',{revision:c.revision,action:button?.value??'VALIDER',motif:v.motif,pin:v.pin})}}>{pin}<Field label={t.reason}><textarea name="motif"/></Field><button disabled={busy||uncertain||c.personne_initiateur===user?.personne.id} value="VALIDER">{t.approve}</button><button disabled={busy||uncertain||c.personne_initiateur===user?.personne.id} value="REFUSER">{t.refuse}</button></form></details></>}
   </article>)}
   {manager&&project.realisation_etat==='TERMINE'&&<><h4>{t.transfer}</h4><details className="tet-ui-action-details"><summary>{t.proposeTransfer}</summary><form onSubmit={form('/reaffectations',v=>{const w=data.fonds_attente.find(x=>'ATTENTE:'+x.id===v.id_affectation);return{id_affectation:w?.id_affectation??v.id_affectation,id_destination:v.id_destination||null,...(w?{id_reaffectation_origine:w.id,revision_origine:w.revision}:{}),montant:v.montant,motif:v.motif,autorisation_destination:v.autorisation,id_piece_autorisation:v.piece,pin:v.pin}})}>
    <Field label={t.source}><select name="id_affectation" required><option value="">—</option>{data.lots.map(l=><option key={l.id} value={l.id}>{l.reference_origine} · {l.libre}</option>)}{data.fonds_attente.map(w=><option key={w.id} value={'ATTENTE:'+w.id}>{t.waiting} · {w.reference} · {w.disponible}</option>)}</select></Field><Field label={t.destination}><select name="id_destination"><option value="">{t.waiting}</option>{data.destinations.map(p=><option key={p.id} value={p.id}>{p.titre}</option>)}</select></Field><p>{t.waiting}</p><Field label={t.amount}><input name="montant" required inputMode="decimal"/></Field><Field label={t.reason}><textarea name="motif" required/></Field><Field label={t.authorization}><textarea name="autorisation" required/></Field><Field label={t.authorizationFile}><select name="piece" required><option value="">—</option>{data.pieces.filter(p=>p.categorie==='JUSTIFICATIF').map(p=><option key={p.id} value={p.id}>{p.nom}</option>)}</select></Field>{pin}{submit(t.proposeTransfer)}
   </form></details>{data.reaffectations.map(m=><article key={m.id+':'+m.revision} className="tet-d-card"><p>{m.reference} · {m.montant} · {state(m.statut)}</p>{m.statut==='PROPOSEE'&&<details className="tet-ui-action-details"><summary>{t.approve}</summary><form onSubmit={e=>{e.preventDefault();const v=values(e),button=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;send('/reaffectations/'+m.id+'/decision',{revision:m.revision,action:button?.value??'VALIDER',motif:v.motif,pin:v.pin})}}>{pin}<Field label={t.reason}><textarea name="motif"/></Field><button disabled={busy||uncertain||m.personne_initiateur===user?.personne.id} value="VALIDER">{t.approve}</button><button disabled={busy||uncertain||m.personne_initiateur===user?.personne.id} value="REFUSER">{t.refuse}</button></form></details>}</article>)}</>}
   {data.regularisations.length>0&&<section><h4>{t.regularizations}</h4>{data.regularisations.map(r=><p key={r.id}>{translate(('finance.events.'+r.action) as TranslationKey)} · {r.date_action}{r.montant!=null?' · '+formatBudgetAmount(r.montant,data.finances.devise):''}{r.quantite!=null?' · '+r.quantite:''}</p>)}</section>}
   {data.historique.length>0&&<details><summary>{t.history}</summary>{data.historique.map((h,i)=><article key={i} className="tet-d-card"><h4>{translate(('finance.events.'+h.action) as TranslationKey)}</h4><time>{h.date_action}</time><AuditFields value={h.donnees_avant} title={t.before}/><AuditFields value={h.donnees_apres} title={t.after}/></article>)}</details>}
   {data.clotures.some(c=>c.statut==='VALIDEE')&&<button onClick={()=>window.print()}>{t.print}</button>}
  </section>
 </section>
}
function Action({action:a,editable,disabled,submit}:{action:DeliveryAction;editable:boolean;disabled:boolean;submit:(body:object)=>void}){
 const t=useDeliveryText();return <article className="tet-d-card"><h4>{a.titre}</h4><p>{t[a.realisation_etat as 'NON_COMMENCE'|'EN_COURS'|'TERMINE']} · {a.avancement} %</p>{editable&&<details className="tet-ui-action-details"><summary>{t.save}</summary><form onSubmit={e=>{e.preventDefault();const v=values(e);submit({revision:a.revision_realisation,etat:v.etat,avancement:v.avancement,date_debut:v.date_debut||null,date_fin:v.date_fin||null,commentaire:v.commentaire,difficultes:v.difficultes})}}>
  <Field label={t.state}><select name="etat" defaultValue={a.realisation_etat}>{(['NON_COMMENCE','EN_COURS','TERMINE'] as const).map(x=><option key={x} value={x}>{t[x]}</option>)}</select></Field><Field label={t.progress}><input name="avancement" defaultValue={a.avancement} required inputMode="decimal"/></Field><Field label={t.start}><input name="date_debut" type="date" defaultValue={a.date_debut_reelle??''}/></Field><Field label={t.end}><input name="date_fin" type="date" defaultValue={a.date_fin_reelle??''}/></Field><Field label={t.comment}><textarea name="commentaire" defaultValue={a.commentaire_realisation??''}/></Field><Field label={t.difficulties}><textarea name="difficultes" defaultValue={a.difficultes??''}/></Field><button disabled={disabled}>{t.save}</button>
 </form></details>}</article>
}

function FollowupImage({id,caption}:{id:string;caption:string}){
 const t=useDeliveryText(),[url,setUrl]=useState(''),[failed,setFailed]=useState(false);
 useEffect(()=>{let active=true,objectUrl='';void getDeliveryFile(id).then(blob=>{if(!active)return;objectUrl=URL.createObjectURL(blob);setUrl(objectUrl)}).catch(()=>{if(active)setFailed(true)});return()=>{active=false;if(objectUrl)URL.revokeObjectURL(objectUrl)}},[id]);
 return url?<img className="tet-d-photo" src={url} alt={caption} loading="lazy"/>:<p role="status">{failed?t.unavailable:t.loading}</p>
}

function AuditFields({value,title}:{value:Record<string,unknown>|null;title:string}){
 const t=useDeliveryText();if(!value)return null;
 const labels:Record<string,string>={quantite:t.quantity,unite:t.unit,montant:t.amount,statut:t.state,etat:t.state,realisation_etat:t.state,avancement:t.progress,commentaire:t.comment,commentaire_realisation:t.comment,difficultes:t.difficulties,motif:t.reason,motif_correction:t.reason,date_debut_reelle:t.start,date_fin_reelle:t.end};
 return <section><h5>{title}</h5><dl>{Object.entries(value).filter(([k,v])=>labels[k]&&v!=null&&typeof v!=='object').map(([k,v])=><div key={k}><dt>{labels[k]}</dt><dd>{String(v)}</dd></div>)}</dl></section>
}

function ClosureReport({dossier:c}:{dossier:Closure}){
 const t=useDeliveryText(),{language}=useLanguage(),b=c.bilan;if(!b)return null;
 const stamp=(value:string|null)=>value?new Date(value).toLocaleString(language==='mg'?'mg-MG':'fr-FR'):'—';
 const budget=(label:string,lines:typeof b.budget|null)=><section><h5>{label}</h5>{lines?.length?<ul>{lines.map(l=><li key={l.id}>{l.designation} · {l.quantite} × {formatBudgetAmount(l.prix_unitaire_estime,b.finances.devise)}</li>)}</ul>:<p>{t.unavailable}</p>}</section>;
 return <><p><strong>{b.projet.titre}</strong></p><p>{t.objectives} : {b.projet.objectif||'—'}</p><p>{t.start} : {b.projet.date_debut_reelle?.slice(0,10)||'—'} · {t.end} : {b.projet.date_fin_reelle?.slice(0,10)||'—'}</p>
 <p>{t.responsibles} : {b.responsables.map(r=>[r.nom,r.prenom].filter(Boolean).join(' ')).join(', ')||'—'}</p>
 {budget(t.initialBudget,b.budget_initial)}{budget(t.referenceBudget,b.budget)}
 <h5>{t.actions}</h5><ul>{b.actions.map(a=><li key={a.id}>{a.titre} · {a.avancement} % · {t[a.realisation_etat as 'NON_COMMENCE'|'EN_COURS'|'TERMINE']}</li>)}</ul>
 <h5>{t.material}</h5><ul>{b.materiel.map(m=><li key={m.origine+m.id}>{m.designation} · {m.origine==='DON'?t.DON:t.ACHAT} · {t.quantity} : {m.quantite??'—'} {m.unite} · {t.used} : {m.utilise} · {t.remaining} : {m.restant??'—'}</li>)}</ul>
 <p>{t.initiator} : {[c.signatures?.initiateur?.nom,c.signatures?.initiateur?.prenom].filter(Boolean).join(' ')||'—'} · {stamp(c.date_creation)}</p><p>{t.validator} : {[c.signatures?.validateur?.nom,c.signatures?.validateur?.prenom].filter(Boolean).join(' ')||'—'} · {stamp(c.date_validation)}</p></>
}
