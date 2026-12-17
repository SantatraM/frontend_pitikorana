import {Banknote,Package,HardHat,Truck,MoreHorizontal,Target,Handshake} from 'lucide-react'
import {useLanguage} from '../../hooks/useLanguage'
import type {Tonona,TononaNature} from '../../types/tonona'
import type {TetikasaDetail} from '../../types/tetikasa'
import {ProjectPhoto} from './TetikasaUI'
import {TetikasaFunding} from './TetikasaFunding'
import {formatBudgetAmount,formatBudgetQuantity} from '../../utils/tetikasaBudget'

const icons={LELA_VOLA:Banknote,FITAOVANA_ZAVATRA:Package,ASA_FAHAIZA_MANAO:HardHat,FITATERANA:Truck,HAFA:MoreHorizontal}
export const tononaViewFr={project:'Projet',budget:'Budget total',list:'Vos promesses',pageHelp:'Le total porte sur vos promesses ; les réalisations et reliquats affichés proviennent du registre officiel.',pledge:'TONONA · Promesse de participation',guide:'Une promesse peut être réalisée en plusieurs réceptions validées. Son engagement initial reste conservé après la première réalisation.',dates:'La date prévue est une échéance indicative, sans expiration automatique.',listHelp:'Consultez une promesse pour retrouver son engagement initial et son historique.'}
export const tononaViewMg:typeof tononaViewFr={project:'Tetikasa',budget:'Teti-bola manontolo',list:'Ny TONONA-ko',pageHelp:'Ny totaly dia an’ny fampanantenanao ; avy amin’ny rejisitra ofisialy ny zava-bita sy ny ambiny aseho.',pledge:'TONONA · Fampanantenana',guide:'Azo tanterahina amin’ny fandraisana voamarina maromaro ny fampanantenana. Voatahiry ny fanomezan-toky voalohany aorian’ny fanatanterahana voalohany.',dates:'Daty vinavinaina ny daty kasaina, fa tsy manafoana ho azy ny fampanantenana.',listHelp:'Sokafy ny TONONA hahitana ny fanomezan-toky voalohany sy ny tantarany.'}
export function useTononaViewText(){return useLanguage().language==='mg'?tononaViewMg:tononaViewFr}
export function TononaNatureCards({value,natures,label,onChange}:{value:TononaNature;natures:TononaNature[];label:(n:TononaNature)=>string;onChange:(n:TononaNature)=>void}){
 const{t}=useLanguage()
 return <div className="tonona-nature-field" role="group" aria-label={t('tonona.nature')}><strong>{t('tonona.nature')}</strong><div className="tonona-nature-cards">{natures.map(n=>{const Icon=icons[n];return <label className={'tonona-nature-card'+(value===n?' is-selected':'')} key={n}><input type="radio" name="tonona-nature" value={n} checked={value===n} onChange={()=>onChange(n)}/><Icon aria-hidden="true"/><span>{label(n)}</span></label>})}</div></div>
}
export function TononaProjectSummary({project}:{project:TetikasaDetail}){
 const c=useTononaViewText()
 return <section className="tonona-project-summary" aria-label={c.project}><div className="tonona-project-name"><ProjectPhoto id={project.id}/><div><span>{c.project}</span><h3>{project.titre}</h3><p>{project.lieu}</p></div></div><div className="tonona-project-official"><dl className="tonona-project-budget"><dt><Target size={17} aria-hidden="true"/>{c.budget}</dt><dd>{formatBudgetAmount(project.total_budget_calcule,project.devise)}</dd></dl><TetikasaFunding id={project.id} budget={project.total_budget_calcule} currency={project.devise}/></div></section>
}
export function TononaRealization({item,remaining=false}:{item:Tonona;remaining?:boolean}){
 const{t}=useLanguage(),money=item.nature==='LELA_VOLA',value=remaining?item.reliquat:money?item.realise_montant:item.realise_quantite
 return <>{value==null?'—':money?formatBudgetAmount(value,item.devise??'MGA'):<>{formatBudgetQuantity(value)} {item.unite}</>}{remaining&&item.reliquat_annule&&<small className="tonona-remainder-cancelled">{t('tonona.remainderCancelled')}</small>}</>
}
export function TononaAdvice(){const c=useTononaViewText();return <div className="tonona-advice"><Handshake aria-hidden="true"/><div><h3>{c.pledge}</h3><p>{c.guide}</p><p>{c.dates}</p></div></div>}
