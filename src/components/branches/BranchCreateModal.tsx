import { useEffect, useRef, useState } from 'react'
import { UserPlus, Info } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { useAuth } from '../../hooks/useAuth'
import { apiClient, ApiError } from '../../api/apiClient'
import type { ApiSuccess } from '../../types/api'
import { TreePin, Failure } from '../tetiarana/Shared'
import type { ElementReference, TypeElementReference } from '../../api/referentielsInscription'
export type BranchType = 'RAZAMBE' | 'TARANAKA' | 'SAMPANA'
export interface FamilyProposal { operation_id: string; element: {type: BranchType; nom: string; parent_id: string | null} }
interface Props { open: boolean; elements: ElementReference[]; typesElement: TypeElementReference[]; initialType: BranchType; initialRazambeId?: string; initialTaranakaId?: string; onClose: () => void; onCreated: (element: ElementReference, metadata?: {filiation_differee:boolean}) => Promise<void> | void; currentPersonId?: string; onProposed?: (proposal: FamilyProposal) => void }
export function BranchCreateModal(props: Props) {
  if (!props.open) return null
  return <FamilyCreationDialog {...props} />
}
function FamilyCreationDialog({ elements,typesElement,initialType,initialRazambeId='',initialTaranakaId='',onClose,onCreated,currentPersonId,onProposed }: Props) {
  const {t}=useLanguage();const {user}=useAuth();const [name,setName]=useState('');const [self,setSelf]=useState(false);const [pin,setPin]=useState('');const [busy,setBusy]=useState(false);const [uncertain,setUncertain]=useState(false);const [error,setError]=useState<unknown>();const [saved,setSaved]=useState(false);const [deferred,setDeferred]=useState(false)
  const [identityConfirmed,setIdentityConfirmed]=useState(false)
  const dialog=useRef<HTMLElement>(null),active=useRef(false),command=useRef<{operation_id:string;element:FamilyProposal['element'];representant:{mode:string;id?:string;identite_confirmee?:boolean}}|null>(null)
  const allowed=Boolean(user&&['MEMBRE','ADMIN','PASTEUR'].includes(user.compte.role));const existingProtected=Boolean(self&&currentPersonId);const existingAllowed=!existingProtected||Boolean(user&&['ADMIN','PASTEUR'].includes(user.compte.role));const locked=busy||uncertain||saved
  useEffect(()=>{const previous=document.activeElement as HTMLElement|null;dialog.current?.querySelector<HTMLInputElement>('input')?.focus();return()=>previous?.focus()},[])
  useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(busy||uncertain){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[busy,uncertain])
  const parentId=initialType==='RAZAMBE'?null:initialType==='TARANAKA'?initialRazambeId:initialTaranakaId
  async function submit(e:React.FormEvent){
    e.preventDefault();if(active.current||saved||!allowed||!existingAllowed)return
    if(!name.trim()||(initialType!=='RAZAMBE'&&!parentId)||(existingProtected&&(!identityConfirmed||pin.length!==6))){setError(new Error(t('tetiarana.invalid')));return}
    if(self&&!currentPersonId&&onProposed){onProposed({operation_id:crypto.randomUUID(),element:{type:initialType,nom:name.trim(),parent_id:parentId}});onClose();return}
    if(!command.current)command.current={operation_id:crypto.randomUUID(),element:{type:initialType,nom:name.trim(),parent_id:parentId},representant:existingProtected?{mode:'EXISTANTE',id:currentPersonId,identite_confirmee:true}:{mode:'NOUVELLE'}}
    active.current=true;setBusy(true);setError(undefined)
    try{
      const response=await apiClient<ApiSuccess<{element_id:string;filiation_differee:boolean}>>('/api/elements/avec-representant',{method:'POST',body:{...command.current,...(existingProtected?{pin}:{})},retryAfterRefresh:false})
      if(!response.data)throw Error('Missing result')
      const type=typesElement.find(v=>v.code===initialType)??null
      await onCreated({id:response.data.element_id,nom:command.current.element.nom,id_type_element:type?.id??null,type_element:type,parent:parentId?{id:parentId,nom:elements.find(v=>v.id===parentId)?.nom??''}:null},{filiation_differee:response.data.filiation_differee})
      setSaved(true);setUncertain(false);setDeferred(response.data.filiation_differee);onClose()
    }catch(e){setError(e);const unknown=!(e instanceof ApiError)||e.status>=500;setUncertain(unknown);if(!unknown)command.current=null}
    finally{active.current=false;setBusy(false);setPin('')}
  }
  return <div className="tet tet-dialog-backdrop"><section ref={dialog} className="tet-dialog tet-reference tet-integrated-family" role="dialog" aria-modal="true" aria-labelledby="family-create-title" onKeyDown={e=>{if(e.key==='Escape'&&!locked)onClose();if(e.key==='Tab'){const nodes=[...(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),a[href]')??[])];if(!nodes.length)return;const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}}}>
    <h2 id="family-create-title"><UserPlus size={24} aria-hidden="true" />{t('tetiarana.newElement')}</h2>
    {!allowed?<p role="alert">{t('tetiarana.denied')}</p>:saved?<><p className="tet-success" role="status">{t('tetiarana.familyCreated')}</p>{deferred&&<p className="tet-notice">{t('tetiarana.filiationDeferred')}</p>}<button onClick={onClose}>{t('tetiarana.closeDialog')}</button></>:<form onSubmit={e=>void submit(e)}>
      <fieldset disabled={locked}><p>{initialType}{parentId?` · ${elements.find(v=>v.id===parentId)?.nom??''}`:''}</p><label>{t('tetiarana.label')}<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} /></label>
      {(currentPersonId||onProposed)&&<label className="tet-check"><input type="checkbox" checked={self} onChange={e=>{setSelf(e.target.checked);setPin('')}} /><span>{t('tetiarana.currentPersonRepresentative')}<br/><small>{t('tetiarana.currentPersonRepresentativeHelp')}</small></span></label>}
      {existingProtected&&<p className="tet-notice">{t(existingAllowed?'tetiarana.existingRepresentativeProtected':'tetiarana.existingRepresentativeBlocked')}</p>}
      {existingAllowed&&<p className="tet-notice"><Info size={17} aria-hidden="true" />{t(!self?'tetiarana.familyCreationPermanent':currentPersonId?'tetiarana.familyCreationWithExistingPerson':'tetiarana.familyCreationWithCurrentDraft')}</p>}</fieldset>
      {existingProtected&&existingAllowed&&<><label className="tet-check"><input type="checkbox" disabled={locked} checked={identityConfirmed} onChange={e=>setIdentityConfirmed(e.target.checked)} />{t('tetiarana.identityConfirm')}</label><TreePin value={pin} change={setPin} /></>}
      {error instanceof ApiError && error.response?.code==='ELEMENT_DUPLICATE'?<p role="alert">{t('tetiarana.familyElementDuplicate')}</p>:error instanceof Error&&!(error instanceof ApiError)?<p role="alert">{uncertain?t('tetiarana.uncertain'):error.message}</p>:error?<Failure error={error} />:null}
      <div className="tet-actions"><button className="tet-primary" disabled={busy||!existingAllowed}>{t(uncertain?'tetiarana.resume':self&&!currentPersonId?'tetiarana.keepProposal':'tetiarana.save')}</button><button type="button" disabled={locked} onClick={onClose}>{t('tetiarana.cancel')}</button></div>
    </form>}
  </section></div>
}
