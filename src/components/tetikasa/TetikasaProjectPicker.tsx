import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {Search,X} from 'lucide-react'
import type {TransparencyRow} from '../../types/tetikasaDelivery'
import {formatBudgetAmount} from '../../utils/tetikasaBudget'
import {isListedProjectOpen} from './tetikasaListData'
import {participationPath,type ParticipationPath} from './tetikasaNavigationData'
import {useTetikasaNavigationText} from './TetikasaNavigation'
import './TetikasaProjectPicker.css'

export function TetikasaProjectPicker({mode,projects,ready,error,onClose,onRetry}:{mode:ParticipationPath;projects:TransparencyRow[];ready:boolean;error:boolean;onClose:()=>void;onRetry:()=>void}){
 const c=useTetikasaNavigationText(),[search,setSearch]=useState(''),dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const element=dialog.current,previous=document.activeElement;if(element&&!element.open)element.showModal();return()=>{element?.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus()}},[])
 const rows=projects.filter(isListedProjectOpen).filter(p=>(p.titre??'').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
 return <dialog ref={dialog} className="tet-project-picker" aria-labelledby="tet-project-picker-title" onCancel={e=>{e.preventDefault();onClose()}}><header><h2 id="tet-project-picker-title">{c.chooseProject}</h2><button type="button" onClick={onClose} aria-label={c.close}><X size={20}/></button></header><label><Search size={17} aria-hidden="true"/>{c.search}<input autoFocus value={search} onChange={e=>setSearch(e.target.value)}/></label>
  {error?<p role="alert">{c.unavailable} <button onClick={onRetry}>{c.retry}</button></p>:!ready?<p role="status">{c.loading}</p>:rows.length?<ul>{rows.map(p=><li key={p.id}><Link to={participationPath(p.id,mode)} onClick={onClose}><strong>{p.titre}</strong><span>{c.need} : {p.finances?formatBudgetAmount(p.finances.besoin,p.finances.devise):'—'}</span></Link></li>)}</ul>:<p>{c.empty}</p>}
 </dialog>
}
