import type {TetikasaDetail} from '../../types/tetikasa'
import {historyChanges,historyText,safeHistoryValue} from './tetikasaHistoryPresentation'
export function TetikasaHistoryDisplay({event,language,label}:{event:TetikasaDetail['historique'][number];language:'fr'|'mg';label:string}){
 const c=historyText[language],changes=historyChanges(event.donnees_avant,event.donnees_apres,language)
 return <><strong>{label}</strong><p>{event.action==='CREATION_DRAFT'?label:event.commentaire?safeHistoryValue(event.commentaire,language):changes.length?`${changes.length} ${c.changes}`:c.recorded}</p>
 <small>{[event.acteur.nom,event.acteur.prenom].filter(Boolean).join(' ')||c.absent} · {new Intl.DateTimeFormat(language==='mg'?'mg-MG':'fr-FR',{dateStyle:'medium',timeStyle:'medium',timeZone:'Indian/Antananarivo'}).format(new Date(event.date_creation))}</small>
 {(event.donnees_avant!=null||event.donnees_apres!=null)&&<details><summary>{c.detail}</summary>{changes.length?<ul className="tet-history-changes">{changes.map((change,i)=><li key={i}><strong>{change.label}</strong><span>{c.before} : {change.before}</span><span>{c.after} : {change.after}</span></li>)}</ul>:<p>{c.unavailable}</p>}</details>}</>
}
