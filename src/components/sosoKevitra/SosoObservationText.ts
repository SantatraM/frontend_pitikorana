// Presentation only: the server remains authoritative for permissions and status.
export const consultationDateTime=(value:string|null|undefined,language:'fr'|'mg')=>{
 if(!value||!Number.isFinite(Date.parse(value)))return '—'
 return new Intl.DateTimeFormat(language==='mg'?'mg-MG':'fr-FR',{dateStyle:'medium',timeStyle:'medium',timeZone:'Indian/Antananarivo'}).format(new Date(value))
}
export const awaitingDecision=(item:{statut:{code:string};date_fin_consultation?:string|null;consultation_ouverte?:boolean;decision_finale?:unknown})=>
 ['EN_CONSULTATION','A_L_ETUDE'].includes(item.statut.code)&&!item.decision_finale&&Boolean(item.date_fin_consultation)&&Date.parse(item.date_fin_consultation!)<=Date.now()&&item.consultation_ouverte!==true
export const awaitingLabel=(language:'fr'|'mg')=>language==='fr'?'En attente de décision finale':'Miandry fanapahan-kevitra farany'
export const supportCountLabel=(count:number,language:'fr'|'mg')=>language==='fr'?(count===1?'soutien':'soutiens'):'fanohanana'
export const contributionCountLabel=(count:number,language:'fr'|'mg')=>language==='fr'?(count===1?'contribution':'contributions'):'fandraisana anjara'
