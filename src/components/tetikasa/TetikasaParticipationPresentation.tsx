import {localParticipationDate} from './participationDisplay'
import {Banknote,Gift,Package,HardHat,Truck,MoreHorizontal,Target,CalendarDays,ClipboardCheck,Info} from 'lucide-react'
import {useLanguage} from '../../hooks/useLanguage'
import type {TononaNature} from '../../types/tonona'
import type {TetikasaDetail} from '../../types/tetikasa'
import {ProjectPhoto} from './TetikasaUI'
import {TetikasaFunding} from './TetikasaFunding'
import {formatBudgetAmount,formatBudgetQuantity} from '../../utils/tetikasaBudget'

export const participationFr={money:'Lela-vola',other:'Fanomezana hafa',moneyIntro:'Déclarez une participation monétaire au projet choisi.',otherIntro:'Déclarez du matériel, un service, du transport ou un autre apport au projet.',formMoney:'Déclaration de participation monétaire',formOther:'Détail de votre apport non monétaire',project:'Projet',budget:'Budget total',created:'Créé le',recap:'Votre déclaration en bref',announced:'Montant annoncé',quantity:'Quantité annoncée',nature:'Nature',pending:'Cette déclaration sera vérifiée avant toute réception officielle.',unknown:'Non renseigné',valuation:'La valorisation sera constatée lors de la réception. Une valeur inconnue reste distincte de zéro.',categories:'Nature de votre apport',switchMoney:'Déclarer une participation monétaire',switchOther:'Déclarer un apport non monétaire'}
export const participationMg:typeof participationFr={money:'Lela-vola',other:'Fanomezana hafa',moneyIntro:'Ambarao ny fandraisana anjara ara-bola amin’ny tetikasa voafidy.',otherIntro:'Ambarao ny fitaovana, asa, fitaterana na fanampiana hafa ho an’ny tetikasa.',formMoney:'Fanambarana fandraisana anjara ara-bola',formOther:'Antsipirihan’ny fanomezana hafa',project:'Tetikasa',budget:'Teti-bola manontolo',created:'Noforonina',recap:'Famintinana ny fanambaranao',announced:'Vola ambara',quantity:'Habetsahana ambara',nature:'Karazana',pending:'Hohamarinina ity fanambarana ity alohan’ny fandraisana ofisialy.',unknown:'Tsy voalaza',valuation:'Amin’ny fandraisana no hamaritana ny sandany. Samy hafa ny sanda tsy fantatra sy ny aotra.',categories:'Karazan’ny fanomezanao',switchMoney:'Hanambara fandraisana anjara ara-bola',switchOther:'Hanambara fanomezana hafa'}
export function useParticipationText(){return useLanguage().language==='mg'?participationMg:participationFr}
export const contributionNatures=['FITAOVANA_ZAVATRA','ASA_FAHAIZA_MANAO','FITATERANA','HAFA'] as const
const natureIcons={FITAOVANA_ZAVATRA:Package,ASA_FAHAIZA_MANAO:HardHat,FITATERANA:Truck,HAFA:MoreHorizontal}
export function ParticipationNatureCards({value,onChange,label}:{value:string;onChange:(nature:TononaNature)=>void;label:(nature:TononaNature)=>string}){
 const c=useParticipationText(),money=value==='LELA_VOLA'
 return <div className="tet-participation-natures">
  {!money&&<div role="group" aria-label={c.categories} className="tet-participation-nature-grid">{contributionNatures.map(n=>{const Icon=natureIcons[n];return <label key={n} className={'tet-participation-choice'+(value===n?' is-selected':'')}><input type="radio" name="declaration-contribution-nature" value={n} checked={value===n} onChange={()=>onChange(n)}/><Icon aria-hidden="true"/><span>{label(n)}</span></label>})}</div>}
  <button className="tet-participation-switch" type="button" onClick={()=>onChange(money?'FITAOVANA_ZAVATRA':'LELA_VOLA')}>{money?<Gift size={16}/>:<Banknote size={16}/>} {money?c.switchOther:c.switchMoney}</button>
 </div>
}
export function ParticipationProjectSummary({project}:{project:TetikasaDetail}){
 const c=useParticipationText(),{t,language}=useLanguage(),statusLabels={DRAFITRA:t('tetikasa.statusDraft'),EN_ATTENTE_VALIDATION:t('tetikasaWorkflow.pending'),VALIDE:t('tetikasaWorkflow.valid'),REFUSE:t('tetikasaWorkflow.refused'),MISOKATRA:t('tetikasaWorkflow.openStatus')}
 return <section className="tet-participation-project" aria-label={c.project}>
  <div className="tet-participation-project-identity"><ProjectPhoto id={project.id} large/><div><h2>{project.titre}</h2><div className="tet-participation-project-meta"><span><CalendarDays size={14} aria-hidden="true"/>{c.created} {localParticipationDate(project.date_creation,language)}</span><strong>{statusLabels[project.statut.code]}</strong></div>{project.description&&<p>{project.description}</p>}</div></div>
  <div className="tet-participation-project-totals"><dl className="tet-participation-budget"><div><dt><Target size={18} aria-hidden="true"/>{c.budget}</dt><dd>{formatBudgetAmount(project.total_budget_calcule,project.devise)}</dd></div></dl><TetikasaFunding id={project.id} budget={project.total_budget_calcule} currency={project.devise} variant="hero"/></div>
 </section>
}
export function ParticipationRecap({values,currency,natureLabel}:{values:Record<string,string>;currency:string;natureLabel:(nature:TononaNature)=>string}){
 const c=useParticipationText(),money=values.nature==='LELA_VOLA'
 return <div className="tet-participation-recap"><h3><ClipboardCheck size={21} aria-hidden="true"/>{c.recap}</h3><dl><div><dt>{c.nature}</dt><dd>{natureLabel(values.nature as TononaNature)}</dd></div><div><dt>{money?c.announced:c.quantity}</dt><dd>{money?(values.montant_declare?formatBudgetAmount(values.montant_declare,currency):c.unknown):(values.quantite_declaree?<>{formatBudgetQuantity(values.quantite_declaree)} {values.unite}</>:c.unknown)}</dd></div></dl><p><Info size={16} aria-hidden="true"/>{money?c.pending:c.valuation}</p></div>
}
