import {useLanguage} from '../../hooks/useLanguage'
import {historyText,safeHistoryValue} from './tetikasaHistoryPresentation'
import {localParticipationDate,participationRecordsFr,participationRecordsMg,referenceLabel} from './participationDisplay'
import {useReceptionText} from './TetikasaReceptionFields'
import {isReceptionMode} from './receptionFormModel'
import {formatBudgetAmount,formatBudgetQuantity} from '../../utils/tetikasaBudget'
import type {TranslationKey} from '../../i18n/types'
import type {ParticipationDetail} from '../../types/tetikasaParticipation'
const record=(value:unknown):Record<string,unknown>=>value!=null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{}
export function ParticipationHistory({events,currency}:{events:ParticipationDetail['historique'];currency:string}){
 const{t,language}=useLanguage(),c=language==='mg'?participationRecordsMg:participationRecordsFr,h=historyText[language],mc=useReceptionText()
 const tr=(key:string)=>{const k=('finance.'+key) as TranslationKey,value=t(k);return value===k?c.unknown:value}
 const labels:Record<string,string>={reference:c.reference,reference_externe:c.externalReference,reference_externe_declaree:c.externalReference,nature:tr('nature'),mode:c.mode,montant:tr('actual'),montant_declare:tr('declared'),quantite:tr('quantity'),quantite_declaree:tr('quantity'),unite:tr('unit'),designation:tr('designation'),description:tr('description'),statut:c.status,date_declaree:c.declaredDate,date_reception:tr('date'),source_valeur:tr('source'),prix_unitaire:tr('unitPrice'),valeur_non_monetaire:tr('valuation'),motif_correction:tr('reason'),motif_decision:tr('reason'),annulation_rectificative:tr('annulationTotal'),nom:tr('file'),mime:tr('file')}
 const format=(key:string,v:unknown,row:Record<string,unknown>)=>{
 if(v==null||v==='')return h.absent
 if(['montant','montant_declare','prix_unitaire','valeur_non_monetaire'].includes(key)&&typeof v==='string')return formatBudgetAmount(v,currency)
 if(['quantite','quantite_declaree'].includes(key)&&typeof v==='string')return formatBudgetQuantity(v)
 if(['date_declaree','date_reception'].includes(key)&&typeof v==='string')return localParticipationDate(v,language)
 if(key==='mode')return typeof v==='string'&&isReceptionMode(v)?mc.modes[v]:c.unknown
 if(key==='statut'&&typeof v==='string')return tr('states.'+v)
 if(key==='nature'&&typeof v==='string'){const k=('tonona.natures.'+v) as TranslationKey,result=t(k);return result===k?c.unknown:result}
 if(key==='reference_externe'||key==='reference_externe_declaree')return safeHistoryValue(v,language)
 if(key==='source_valeur')return v==='INCONNUE'?tr('unknown'):v==='BUDGET'?tr('budget'):v==='MARCHE'?tr('market'):c.unknown
 void row;return safeHistoryValue(v,language)
 }
 return <div className="tet-part-history">{!events.length?<p>{tr('empty')}</p>:events.map((event,i)=>{const before=record(event.donnees_avant),after=record(event.donnees_apres),keys=Object.keys(labels).filter(k=>JSON.stringify(before[k]??null)!==JSON.stringify(after[k]??null)),eventKey=('finance.events.'+event.action) as TranslationKey,eventLabel=t(eventKey);return <article key={i}><h3>{eventLabel===eventKey?c.event:eventLabel}</h3><time dateTime={event.date_action}>{localParticipationDate(event.date_action,language,true)}</time><details><summary>{h.detail}</summary>{keys.length?<dl>{keys.map(k=><div key={k}><dt>{k==='reference_externe'||k==='reference_externe_declaree'?referenceLabel(String(after.mode??before.mode??''),c):labels[k]}</dt><dd><span>{h.before} : {format(k,before[k],before)}</span><span>{h.after} : {format(k,after[k],after)}</span></dd></div>)}</dl>:<p>{c.historyUnavailable}</p>}</details></article>})}</div>
}
