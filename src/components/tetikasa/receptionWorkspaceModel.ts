import {isDecimalWithin} from '../../utils/tetikasaBudget'
import {monetaryFormReady} from './receptionFormModel'
import type {ReceptionMean} from '../../types/tetikasaReception'
import type {ParticipationDetail} from '../../types/tetikasaParticipation'
export function missingConfirmation(p:{selected:ParticipationDetail;values:Record<string,string>;piece:string;pin:string;checked:boolean;applicable:boolean;reason:string;correction:boolean;zero:boolean;status:string;means:ReceptionMean[];historical:string[];account?:string}){
 const {selected,values,piece,pin,checked,applicable,reason,correction,zero,status,means,historical,account}=p,missing:string[]=[],money=selected.nature==='LELA_VOLA'
 if(money&&!monetaryFormReady(status,means,values,true,historical,correction))missing.push('means')
 if(money&&!isDecimalWithin(values.montant??'',18,2,!correction))missing.push('amount')
 if(!money&&!zero){const q=values.quantite??'',u=values.unite??'';if(!!q!==!!u||q&&!isDecimalWithin(q,12,3,!correction))missing.push('quantity')
 if(values.source_valeur==='BUDGET'&&(!selected.id_ligne_budget||!applicable||!q))missing.push('budget')
 if(values.source_valeur==='MARCHE'&&(!q||!isDecimalWithin(values.prix_unitaire??'',18,2,false)||!values.justification_valeur?.trim()))missing.push('valuation')
 if(selected.id_ligne_budget&&values.source_valeur!=='BUDGET'&&!values.justification_valeur?.trim())missing.push('valuation')}
 if(money&&!values.reference_externe?.trim())missing.push('reference')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(values.date_reception??''))missing.push('date')
 if(!selected.pieces.some(p=>p.id===piece&&p.id_auteur===account))missing.push('piece')
 if(!checked)missing.push('attestation')
 if((money||correction)&&!/^\d{6}$/.test(pin))missing.push('pin')
 if(correction&&!reason.trim())missing.push('reason')
 return [...new Set(missing)]
}
export function ordinaryReceptionOpen(p:ParticipationDetail){if(p.statut&&p.statut!=='DECLAREE')return false;return !p.id_projet||p.objet_flux&&p.objet_flux!=='DON'||(p.projet.statut==null||p.projet.statut==='MISOKATRA')&&p.projet.cloture_etat!=='CLOTURE'}
