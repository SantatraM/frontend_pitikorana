import {useEffect,useState} from 'react'
import {Banknote,Gift,Target} from 'lucide-react'
import {getDeliveryIndicators} from '../../api/tetikasaDelivery'
import {useDeliveryText} from './TetikasaDelivery'
import type {DeliveryOverview} from '../../types/tetikasaDelivery'
import {formatBudgetAmount} from '../../utils/tetikasaBudget'
import {useLanguage} from '../../hooks/useLanguage'
import {Progress} from './TetikasaUI'
import './TetikasaFunding.css'

export function TetikasaFunding({id,currency='MGA',variant='card'}:{id:string;budget:string;currency?:string;variant?:'card'|'table'|'hero'}){
 const {t}=useLanguage(),d=useDeliveryText(),[overview,setOverview]=useState<Pick<DeliveryOverview,'projet'|'finances'|'avancement'>|null>(null),[error,setError]=useState(false)
 useEffect(()=>{let active=true;const load=()=>{void getDeliveryIndicators(id).then(data=>{if(active){setOverview(data);setError(false)}}).catch(()=>{if(active)setError(true)})};load();window.addEventListener('tetikasa-finance-refresh',load);return()=>{active=false;window.removeEventListener('tetikasa-finance-refresh',load)}},[id])
 if(error&&variant==='table')return <td colSpan={4}>{t('finance.unavailable')}</td>
 if(!overview&&variant==='table')return <td colSpan={4} role="status">{t('finance.loading')}</td>
 if(error)return <p className="tet-funding-note">{t('finance.unavailable')}</p>
 if(!overview)return <p className="tet-funding-note" role="status">{t('finance.loading')}</p>
 const totals=overview.finances,percent=totals.pourcentage
 if(variant==='table')return <><td className="tet-ui-amount tet-ui-positive">{formatBudgetAmount(totals.monnaie,currency)}<small>{t('finance.receivedOther')} : {formatBudgetAmount(totals.valeur_non_monetaire,currency)}</small></td><td className="tet-ui-amount tet-ui-pending">{formatBudgetAmount(totals.besoin,currency)}</td><td><Progress label={t('finance.coverage')} value={percent}/></td><td><Progress label={d.physical} value={overview.avancement?.pourcentage}/><small>{d[overview.projet.realisation_etat as 'NON_COMMENCE'|'EN_COURS'|'TERMINE']} · {d[overview.projet.cloture_etat as 'OUVERT'|'PREPARATION'|'CLOTURE']}</small></td></>
 return <div className={"tet-funding tet-ui-funding-panel tet-ui-funding-"+variant}><dl>
  <div><dt><Banknote size={17}/>{d.money}</dt><dd className="tet-funding-money">{formatBudgetAmount(totals.monnaie,currency)}</dd></div>
  <div><dt><Gift size={17}/>{t('finance.receivedOther')}</dt><dd>{formatBudgetAmount(totals.valeur_non_monetaire,currency)}</dd></div>
  <div><dt><Target size={17}/>{t('finance.remaining')}</dt><dd className="tet-funding-rest">{formatBudgetAmount(totals.besoin,currency)}</dd></div>
 </dl><Progress label={t('finance.coverage')} value={percent}/><Progress label={d.physical} value={overview.avancement?.pourcentage}/><p>{d[overview.projet.realisation_etat as 'NON_COMMENCE'|'EN_COURS'|'TERMINE']} · {d[overview.projet.cloture_etat as 'OUVERT'|'PREPARATION'|'CLOTURE']}</p>
 {totals.valeurs_inconnues>0&&<p>{t('finance.unknownCount')} : {totals.valeurs_inconnues}</p>}
 </div>
}
