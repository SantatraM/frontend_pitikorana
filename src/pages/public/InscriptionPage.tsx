import {getPublicFamilyReferences as getElements} from '../../api/registrationPrivacy'
import {useGen009} from '../../components/tetiarana/gen009R'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Barcode, Check, ClipboardList, Copy, Eye, FileText, Info, Search, UserRound } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { creerDemandeInscription, uploadPhotoTemporaireDemande } from '../../api/demandesInscription'
import { getSexes, getStatuts, getLiensFalimanjaka, getPays, getRegions, getVilles, type SexeReference, type StatutReference, type LienReference, type ElementReference, type PaysReference, type RegionReference, type VilleReference } from '../../api/referentielsInscription'
import { ApiError } from '../../api/apiClient'
import { useAuth } from '../../hooks/useAuth'
import { isBusinessManagerRole } from '../../types/auth'
import { useLanguage } from '../../hooks/useLanguage'
import type { DemandeCreationResult, NouvellePersonneDonnees, PersonneRecherchee } from '../../types/demandeInscription'
import { DeclaredOriginField, emptyDeclaredOrigin } from '../../components/registration/DeclaredOriginField'

import './AccueilPublicPages.css'
import './RegistrationSearch.css'
import './RegistrationForms.css'
import './RegistrationConfirmation.css'

type SearchState = 'initial' | 'searching' | 'found' | 'empty' | 'error'

const empty = (value: string) => value.trim() || null
const personName = (person: PersonneRecherchee) => [person.prenom, person.nom].filter(Boolean).join(' ') || person.nom

export function InscriptionPage(){
 const {user,isLoading}=useAuth(),navigate=useNavigate(),copy=useGen009(),[result,setResult]=useState<DemandeCreationResult|null>(null)
 if(!isLoading&&user)return <Navigate to={isBusinessManagerRole(user.compte.role)?'/admin':'/membre'} replace/>
 if(result)return <RegistrationConfirmation result={result}/>
 return <><p className="form-intro" role="note">{copy.publicIntro}</p><NouvelleFicheForm onCancel={()=>navigate('/connexion')} onSuccess={setResult}/></>
}

export function RegistrationSearchStep({ search, setSearch, searchState, results, selected, searchError, onSearch, onSelect, onContinue, onCreateNew, onRestart }: { search: string; setSearch: (value: string) => void; searchState: SearchState; results: PersonneRecherchee[]; selected: PersonneRecherchee | null; searchError: string | null; onSearch: () => void; onSelect: (person: PersonneRecherchee) => void; onContinue: () => void; onCreateNew: () => void; onRestart: () => void }) {
  const { t } = useLanguage()
  return (
    <section className="public-entry registration-search-page">
      <main className="registration-entry registration-search-layout">
        <Link className="registration-back-link" to="/connexion">← <span>{t('registration.search.backToLogin')}</span></Link>
        <div className="registration-search-intro">
          <h1 id="registration-title">{t('registration.search.title')}</h1>
          <p>{t('registration.search.subtitle')}</p>
          <aside className="registration-privacy-note">
            <Info aria-hidden="true" />
            <p><strong>{t('registration.search.privacyTitle')}</strong><span>{t('registration.search.privacy')}</span></p>
          </aside>
        </div>
        <section className="registration-card" aria-labelledby="registration-title">
          <form className="registration-search-form" onSubmit={(event) => { event.preventDefault(); onSearch() }} noValidate>
            <label htmlFor="person-search">{t('registration.search.label')}</label>
            <div>
              <div className="registration-search-input">
                <Search aria-hidden="true" />
                <input id="person-search" value={search} onChange={(event) => setSearch(event.target.value)} disabled={searchState === 'searching'} aria-describedby="registration-search-help" />
              </div>
              <small id="registration-search-help" className="registration-search-help">{t('registration.search.searchHelp')}</small>
              <button type="submit" disabled={searchState === 'searching'}>
                {searchState === 'searching' ? t('registration.search.searching') : <>{t('registration.search.action')} <ArrowRight aria-hidden="true" /></>}
              </button>
            </div>
          </form>
          {searchState === 'error' && <section className="registration-search-error" role="alert"><p>{searchError ?? t('registration.search.unavailable')}</p><button type="button" onClick={onSearch}>{t('registration.search.retry')}</button></section>}
          {searchState === 'found' && <section className="registration-results" aria-labelledby="registration-results-title"><h2 id="registration-results-title">{t('registration.search.resultsTitle')}</h2><div className="registration-results-list">{results.map((person) => <PersonResult key={person.id} person={person} selected={selected?.id === person.id} onSelect={() => onSelect(person)} />)}</div>{selected && <><aside className="registration-found-note"><span aria-hidden="true">i</span><p><strong>{t('registration.search.foundNoteTitle')}</strong>{t('registration.search.foundNote')}</p></aside><button className="registration-primary-action" type="button" onClick={onContinue}>{t('registration.search.continueExisting')} <span aria-hidden="true">→</span></button><button className="registration-secondary-action" type="button" onClick={onRestart}>{t('registration.search.notMe')}</button></>}</section>}
          {searchState === 'empty' && <section className="registration-results registration-empty-state" aria-labelledby="registration-results-title"><h2 id="registration-results-title">{t('registration.search.resultsTitle')}</h2><div className="registration-empty-card"><span aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M5 3h9l4 4v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm8 0v5h5M10 11h4m-4 3h2m5.5 1.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm2.1 2.1 2.4 2.4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg></span><h3>{t('registration.search.emptyTitle')}</h3><p>{t('registration.search.emptyDescription')}</p><div className="registration-empty-actions"><button className="registration-primary-action" type="button" onClick={onCreateNew}><span aria-hidden="true">+</span>{t('registration.search.createNew')} <span aria-hidden="true">→</span></button><button className="registration-secondary-action" type="button" onClick={onRestart}><span aria-hidden="true">↻</span>{t('registration.search.newSearch')}</button></div></div></section>}
        </section>
      </main>
    </section>
  )
}


function RegistrationConfirmation({ result }: { result: DemandeCreationResult }) {
  const { t } = useLanguage()
  const [copied, setCopied] = useState<'reference' | 'tracking' | null>(null)
  async function copyValue(value: string, target: 'reference' | 'tracking') {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(target)
    } catch {
      setCopied(null)
    }
  }
  const values = [
    { target: 'reference', label: t('registration.newForm.referenceLabel'), value: result.reference, Icon: FileText },
    { target: 'tracking', label: t('registration.newForm.trackingCodeLabel'), value: result.code_suivi, Icon: Barcode },
  ] as const

  return (
    <section className="public-entry registration-confirmation-page">
      <main className="registration-confirmation" aria-labelledby="demande-envoyee">
        <header className="registration-confirmation-heading">
          <span className="registration-confirmation-icon" aria-hidden="true"><Check strokeWidth={3.5} /></span>
          <div>
            <h1 id="demande-envoyee">{t('registration.newForm.requestSentTitle')}</h1>
            <p>{t('registration.newForm.requestSentDescription')}</p>
          </div>
        </header>
        <div className="registration-confirmation-values">
          {values.map(({ target, label, value, Icon }) => (
            <section key={target}>
              <span className="confirmation-value-icon" aria-hidden="true"><Icon /></span>
              <strong>{label}</strong>
              <div>
                <code>{value}</code>
                <button type="button" onClick={() => void copyValue(value, target)}>
                  <Copy aria-hidden="true" />
                  {copied === target ? t('registration.newForm.copied') : t('registration.newForm.copy')}
                </button>
              </div>
            </section>
          ))}
        </div>
        <aside className="registration-confirmation-warning">
          <span aria-hidden="true">i</span>
          <p>{t('registration.newForm.trackingWarning')}</p>
        </aside>
        <Link className="registration-follow-action" to="/suivi-inscription" state={{ reference: result.reference }}>
          <Eye aria-hidden="true" />{t('auth.login.followRequest')}<ArrowRight aria-hidden="true" />
        </Link>
      </main>
    </section>
  )
}
function PhotoDemandeField({ photo, onChange }: { photo: File | null; onChange: (file: File | null) => void }) {
  const previewRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    if (!photo || !previewRef.current) return
    const url = URL.createObjectURL(photo)
    previewRef.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [photo])

  return <fieldset className="registration-photo-field">
    <legend>Photo *</legend>
    <div className="registration-photo-content">
      <div className="registration-photo-preview">
        {photo
          ? <img ref={previewRef} alt="Aperçu de la photo" />
          : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>}
      </div>
      <div className="registration-photo-actions">
        <strong>{photo ? 'Photo sélectionnée' : 'Photo de profil'}</strong>
        <p>JPG, PNG ou WebP · 5 Mo max</p>
        <label className="registration-photo-picker">
          {photo ? 'Remplacer' : 'Choisir une photo'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => onChange(event.target.files?.[0] ?? null)} />
        </label>
        {photo && <button className="registration-photo-remove" type="button" onClick={() => onChange(null)}>Retirer</button>}
      </div>
    </div>
  </fieldset>
}
function PersonResult({ person, selected, onSelect }: { person: PersonneRecherchee; selected: boolean; onSelect: () => void }) { const { t } = useLanguage(); const details = [person.annee_naissance ? `${t('registration.search.birthYear')} ${person.annee_naissance}` : null, person.lieu_naissance ? `${t('registration.search.birthPlace')} ${person.lieu_naissance}` : null].filter(Boolean); return <button type="button" className={`registration-person-result${selected ? ' selected' : ''}`} onClick={onSelect} aria-pressed={selected}><span className="registration-person-avatar" aria-hidden="true">●</span><span className="registration-person-content"><strong>{personName(person)}</strong>{person.nom_usage && <small>{person.nom_usage}</small>}{details.length > 0 && <small>{details.join(' · ')}</small>}</span><span className="registration-found-badge">{selected ? t('registration.search.selected') : t('registration.search.foundBadge')}</span></button> }

type EntryMode='guided'|'sheet';type Draft={nom:string;prenom:string;nom_usage:string;autres_appellations:string;id_sexe:string;id_statut:string;date_naissance:string;annee_naissance:string;lieu_naissance:string;date_deces:string;annee_deces:string;id_lien:string;id_element:string;adresse:string;id_ville:string;email:string;telephone:string;whatsapp:string;facebook:string;lien_facebook:string;confidentialite:Record<string,'PRIVE'|'MEMBRES'>;origine_declaree:import('../../types/demandeInscription').DeclaredOrigin};const blankDraft:Draft={nom:'',prenom:'',nom_usage:'',autres_appellations:'',id_sexe:'',id_statut:'',date_naissance:'',annee_naissance:'',lieu_naissance:'',date_deces:'',annee_deces:'',id_lien:'',id_element:'',adresse:'',id_ville:'',email:'',telephone:'',whatsapp:'',facebook:'',lien_facebook:'',confidentialite:{},origine_declaree:emptyDeclaredOrigin};
function NouvelleFicheForm({onCancel,onSuccess}:{onCancel:()=>void;onSuccess:(result:DemandeCreationResult)=>void}){const {language,t}=useLanguage();const copy=useGen009();const [view,setView]=useState<EntryMode>('guided'),[step,setStep]=useState(1),[d,setD]=useState(blankDraft),[sex,setSex]=useState<SexeReference[]>([]),[statuts,setStatuts]=useState<StatutReference[]>([]),[liens,setLiens]=useState<LienReference[]>([]),[elements,setElements]=useState<ElementReference[]>([]),[pays,setPays]=useState<PaysReference[]>([]),[regions,setRegions]=useState<RegionReference[]>([]),[villes,setVilles]=useState<VilleReference[]>([]),[country,setCountry]=useState(''),[region,setRegion]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[photo,setPhoto]=useState<File|null>(null);const submitInProgress=useRef(false);const text=(x:{traductions:{libelle:string;code_langue?:string}[]})=>x.traductions.find(t=>t.code_langue===language)?.libelle??x.traductions.find(t=>t.code_langue==='fr')?.libelle??x.traductions[0]?.libelle??'—';const put=(k:keyof Draft,v:string)=>setD(x=>({...x,[k]:v}));useEffect(()=>{let active=true;void Promise.allSettled([getSexes(),getStatuts(),getLiensFalimanjaka(),getElements(),getPays(),getRegions(),getVilles()] as const).then(results=>{if(!active)return;const[a,b,c,e,f,g,h]=results;if(a.status==='fulfilled')setSex(a.value.data??[]);if(b.status==='fulfilled')setStatuts(b.value.data??[]);if(c.status==='fulfilled')setLiens(c.value.data??[]);if(e.status==='fulfilled')setElements(e.value.data??[]);if(f.status==='fulfilled')setPays(f.value.data??[]);if(g.status==='fulfilled')setRegions(g.value.data??[]);if(h.status==='fulfilled')setVilles(h.value.data??[]);if(results.some(r=>r.status==='rejected'))setError(copy.referencesPartial)});return()=>{active=false}},[copy]);const deceased=statuts.find(s=>s.id===d.id_statut)?.code==='DECEDE';const valid=(n:number)=>{if(n===1&&!d.nom.trim()){setError(t('registration.newForm.requiredName'));return false}if(n===1&&d.date_deces&&d.annee_deces&&d.date_deces.slice(0,4)!==d.annee_deces){setError(t('registration.newForm.dateMismatch'));return false}setError('');return true};const handleFinalSubmit=async()=>{if(submitInProgress.current||busy)return;if(!photo){setError('La photo est obligatoire.');return}if(!['image/jpeg','image/png','image/webp'].includes(photo.type)){setError('Format de photo non accepté.');return}if(photo.size>5*1024*1024){setError('La photo ne doit pas dépasser 5 Mo.');return}if(!valid(1)||(!d.email&&!d.telephone)){if(!d.email&&!d.telephone)setError(t('registration.newForm.contactRequired'));return}setBusy(true);submitInProgress.current=true;try{const uploaded=await uploadPhotoTemporaireDemande(photo);const photo_temporaire=uploaded.data?.chemin_photo_temporaire;if(!photo_temporaire)throw new Error('La photo est obligatoire.');const donnees:NouvellePersonneDonnees={personne:{nom:d.nom.trim(),prenom:empty(d.prenom),nom_usage:empty(d.nom_usage),autres_appellations:empty(d.autres_appellations),id_sexe:empty(d.id_sexe),id_statut:empty(d.id_statut),date_naissance:empty(d.date_naissance),annee_naissance:d.annee_naissance?Number(d.annee_naissance):null,lieu_naissance:empty(d.lieu_naissance),date_deces:deceased?empty(d.date_deces):null,annee_deces:deceased&&d.annee_deces?Number(d.annee_deces):null,adresse:empty(d.adresse),id_ville:empty(d.id_ville),id_lien:empty(d.id_lien),id_element:empty(d.id_element)},contact:{whatsapp:empty(d.whatsapp),facebook:empty(d.facebook),lien_facebook:empty(d.lien_facebook)},confidentialite:d.confidentialite,photo_temporaire,origine_declaree:d.origine_declaree};const response=await creerDemandeInscription({id_personne:null,email:empty(d.email),telephone:empty(d.telephone),donnees});if(response.data)onSuccess(response.data)}catch(x){setError(x instanceof ApiError?x.message:t('registration.newForm.submitError'))}finally{submitInProgress.current=false;setBusy(false)}};const identity=<><fieldset><legend>{t('registration.newForm.identity')}</legend><div className="form-grid">{(['nom','prenom','nom_usage','autres_appellations','date_naissance','annee_naissance','lieu_naissance'] as const).map(k=><label key={k}>{({nom:t('registration.newForm.name'),prenom:t('registration.newForm.firstName'),nom_usage:t('registration.newForm.usageName'),autres_appellations:t('registration.newForm.aliases'),date_naissance:t('registration.newForm.birthDate'),annee_naissance:t('registration.newForm.birthYear'),lieu_naissance:t('registration.newForm.birthPlace')} as Record<string,string>)[k]}<input required={k==='nom'} type={k==='date_naissance'?'date':k==='annee_naissance'?'number':'text'} min={k==='annee_naissance'?'1800':undefined} max={k==='annee_naissance'?'2100':undefined} value={d[k]} onChange={e=>put(k,e.target.value)}/></label>)}<label>{t('registration.newForm.sex')}<select value={d.id_sexe} onChange={e=>put('id_sexe',e.target.value)}><option value="">{t('registration.newForm.unspecified')}</option>{sex.map(x=><option key={x.id} value={x.id}>{text(x)}</option>)}</select></label><label>{t('registration.newForm.status')}<select value={d.id_statut} onChange={e=>{const id=e.target.value;setD(x=>({...x,id_statut:id,date_deces:statuts.find(s=>s.id===id)?.code==='DECEDE'?x.date_deces:'',annee_deces:statuts.find(s=>s.id===id)?.code==='DECEDE'?x.annee_deces:''}))}}><option value="">{t('registration.newForm.defaultLiving')}</option>{statuts.map(x=><option key={x.id} value={x.id}>{text(x)}</option>)}</select></label>{deceased&&<><label>{t('registration.newForm.deathDate')}<input type="date" value={d.date_deces} onChange={e=>put('date_deces',e.target.value)}/></label><label>{t('registration.newForm.deathYear')}<input type="number" min="1800" max="2100" value={d.annee_deces} onChange={e=>put('annee_deces',e.target.value)}/><small>{t('registration.newForm.deathHelp')}</small></label></>}</div></fieldset><label>{t('registration.newForm.link')}<select value={d.id_lien} onChange={e=>put('id_lien',e.target.value)}><option value="">{t('registration.newForm.unspecified')}</option>{liens.map(x=><option key={x.id} value={x.id}>{text(x)}</option>)}</select></label><DeclaredOriginField elements={elements} value={d.origine_declaree} onChange={origine_declaree=>setD(x=>({...x,origine_declaree,id_element:origine_declaree.sampana.id??origine_declaree.taranaka.id??origine_declaree.razambe.id??''}))}/></>;const location=<><fieldset><legend>{t('registration.newForm.location')}</legend><div className="form-grid"><label>{t('registration.newForm.address')}<input value={d.adresse} onChange={e=>put('adresse',e.target.value)}/></label><label>{t('registration.newForm.country')}<select value={country} onChange={e=>{setCountry(e.target.value);setRegion('');put('id_ville','')}}><option value="">{t('registration.newForm.select')}</option>{pays.map(x=><option key={x.id} value={x.id}>{x.nom}</option>)}</select></label><label>{t('registration.newForm.region')}<select value={region} disabled={!country} onChange={e=>{setRegion(e.target.value);put('id_ville','')}}><option value="">{t('registration.newForm.select')}</option>{regions.filter(x=>x.id_pays===country).map(x=><option key={x.id} value={x.id}>{x.nom}</option>)}</select></label><label>{t('registration.newForm.city')}<select value={d.id_ville} disabled={!region} onChange={e=>put('id_ville',e.target.value)}><option value="">{t('registration.newForm.select')}</option>{villes.filter(x=>x.id_region===region).map(x=><option key={x.id} value={x.id}>{x.nom}</option>)}</select></label></div></fieldset><fieldset><legend>{t('registration.newForm.contact')}</legend><div className="form-grid">{(['telephone','whatsapp','email','facebook','lien_facebook'] as const).map(k=><label key={k}>{({telephone:t('registration.newForm.phone'),whatsapp:t('registration.newForm.whatsapp'),email:t('registration.newForm.email'),facebook:t('registration.newForm.facebook'),lien_facebook:t('registration.newForm.facebookLink')} as Record<string,string>)[k]}<input type={k==='email'?'email':'text'} value={d[k]} onChange={e=>put(k,e.target.value)}/></label>)}</div></fieldset></>;const profile=<><PhotoDemandeField photo={photo} onChange={setPhoto}/><fieldset><legend>{t('registration.newForm.privacy')}</legend><p>{t('registration.newForm.privacyHelp')}</p>{[['EMAIL',t('registration.newForm.email')],['TELEPHONE',t('registration.newForm.phone')],['WHATSAPP',t('registration.newForm.whatsapp')],['FACEBOOK',t('registration.newForm.facebook')],['ADRESSE',t('registration.newForm.address')]].map(([k,l])=><label key={k}>{l}<select value={d.confidentialite[k]??'PRIVE'} onChange={e=>setD(x=>({...x,confidentialite:{...x.confidentialite,[k]:e.target.value as 'PRIVE'|'MEMBRES'}}))}><option value="PRIVE">{t('registration.newForm.private')}</option><option value="MEMBRES">{t('registration.newForm.members')}</option></select></label>)}<small>{t('registration.newForm.photoHelp')}</small></fieldset></>;return (
  <section className="public-entry registration-guided-screen">
    <div className="registration-guided-layout">
      <aside className="registration-guided-aside" aria-hidden="true">
        <img src="/images/eglise-falimanjaka.png" alt="" width="1368" height="912" />
        <div className="registration-guided-aside-copy">
          <span className="registration-guided-icon"><UserRound aria-hidden="true" /></span>
          <strong>{t('registration.search.title')}</strong>
          <p>{t('registration.search.subtitle')}</p>
        </div>
        <ClipboardList className="registration-guided-watermark" aria-hidden="true" />
      </aside>
      <div className="form-page registration-request-form registration-guided-main"><div className="new-form-panel"><button className="new-form-internal-back" type="button" onClick={onCancel}>← {t('registration.newForm.back')}</button><div className="new-form-heading"><span className="new-form-heading-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M15 19c0-2.2-2.7-4-6-4s-6 1.8-6 4v1h12v-1Zm-6-6a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10-5v3m-1.5-1.5h3" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" /></svg></span><h1>{t('registration.search.title')}</h1><p>{t('registration.search.subtitle')}</p></div><div className="entry-modes"><button type="button" className={view==='guided'?'active':''} onClick={()=>setView('guided')}><span className="mode-copy"><strong>{t('registration.newForm.guided')}</strong><small>{t('registration.newForm.guidedHelp')}</small></span></button><button type="button" className={view==='sheet'?'active':''} onClick={()=>setView('sheet')}><span className="mode-copy"><strong>{t('registration.newForm.sheet')}</strong><small>{t('registration.newForm.sheetHelp')}</small></span></button></div><form className={`inscription-form registration-new-form ${view}`} onSubmit={event=>event.preventDefault()} onKeyDown={event=>{if(event.key==='Enter'&&event.target instanceof HTMLInputElement&&!['checkbox','radio','button','submit'].includes(event.target.type))event.preventDefault()}}>{view==='guided'&&<nav aria-label={t('registration.newForm.stepsAria')}>{[1,2,3].map(n=><span key={n} aria-current={n===step?'step':undefined} className={n===step?'active':n<step?'done':''}><i aria-hidden="true">{n<step?'✓':n}</i><b>{[t('registration.newForm.step1'),t('registration.newForm.step2'),t('registration.newForm.step3')][n-1]}</b></span>)}</nav>}{(view==='sheet'||step===1)&&identity}{(view==='sheet'||step===2)&&<>{location}</>}{(view==='sheet'||step===3)&&profile}{error&&<p className="form-error" role="alert">{error}</p>}<div className="registration-request-actions"><button type="button" onClick={()=>step===1?onCancel():setStep(step-1)}>{step===1?t('registration.newForm.cancel'):t('registration.newForm.previous')}</button>{view==='guided'&&step<3?<button type="button" onClick={()=>valid(step)&&setStep(step+1)}>{t('registration.newForm.next')}</button>:<button type="button" disabled={busy} onClick={()=>void handleFinalSubmit()}>{busy?t('registration.newForm.sending'):t('registration.newForm.send')}</button>}</div></form></div>
      </div>
    </div>
  </section>
)}
