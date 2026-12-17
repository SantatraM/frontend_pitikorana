import {receptionModes,type ReceptionMode,type ReceptionMean,type ReceptionDestination,type ReceptionProposal} from '../../types/tetikasaReception'
export const isReceptionMode=(v:string):v is ReceptionMode=>(receptionModes as readonly string[]).includes(v)
export const canConfigureReception=(role?:string,status?:string)=>status==='ACTIF'&&(role==='ADMIN'||role==='PASTEUR')
export const canDecideReceptionProposal=(p:ReceptionProposal,account?:string,person?:string)=>p.statut==='A_VALIDER'&&!!account&&!!person&&p.id_auteur!==account&&p.personne_auteur!==person
export const compatibleDestinations=(rows:ReceptionDestination[],mode:string,currency:string)=>rows.filter(c=>c.mode===mode&&(!c.devise||c.devise===currency))
export const publishedCoordinates=(rows:ReceptionDestination[],mode:string,currency:string)=>compatibleDestinations(rows,mode,currency).filter(c=>c.publie&&!!c.coordonnees_publiques)
export const modeAllowed=(rows:ReceptionMean[],mode:string,historical:string[]=[])=>rows.some(m=>m.mode===mode&&m.actif)||historical.includes(mode)
export const creditMode=(mode:string)=>['MVOLA','ORANGE_MONEY','AIRTEL_MONEY','VIREMENT_BANCAIRE'].includes(mode)
export function monetaryFormReady(status:string,means:ReceptionMean[],values:Record<string,string>,confirmation=false,historical:string[]=[],correction=false){
 if(!isReceptionMode(values.mode??''))return false
 if(!correction&&(status!=='ready'||!modeAllowed(means,values.mode,historical)))return false
 if(confirmation&&values.mode!=='ESPECES'&&!values.id_compte_reception)return false
 return values.mode!=='AUTRE'||!!values.precision_moyen?.trim()
}
