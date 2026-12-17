import {useTetikasaUI} from './TetikasaUI'
import { Banknote, HandHelping, MoreHorizontal, Package, Truck, Wrench } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import type { TetikasaDetail } from '../../types/tetikasa'
import { TononaPanel } from './TononaPanel'
import { Link } from 'react-router-dom'
import './TetikasaParticipation.css'

export function TetikasaParticipationSection({ project, promiseOpen=false }: { project: TetikasaDetail; promiseOpen?:boolean }) {
  const { t } = useLanguage(),u=useTetikasaUI()
  return <section className="tetikasa-panel tetikasa-participation" aria-labelledby="tetikasa-participation-title">
    <h2 id="tetikasa-participation-title"><HandHelping size={20} aria-hidden="true" />{t('tetikasaParticipation.title')}</h2>
    <p>{t('tetikasaParticipation.open')}</p><p className="tet-ui-eyebrow">{u.categories}</p>
    <p className="tetikasa-participation-note">{t('tetikasaParticipation.needs')}</p>
    <div className="tetikasa-participation-options">
      <Link to={`/tetikasa/${project.id}/participer?nature=LELA_VOLA`}><Banknote aria-hidden="true" /><span>{t('tetikasaParticipation.money')}</span></Link>
      <Link to={`/tetikasa/${project.id}/participer?nature=FITAOVANA_ZAVATRA`}><Package aria-hidden="true" /><span>{t('tetikasaParticipation.material')}</span></Link>
      <Link to={`/tetikasa/${project.id}/participer?nature=ASA_FAHAIZA_MANAO`}><Wrench aria-hidden="true" /><span>{t('tetikasaParticipation.work')}</span></Link>
      <Link to={`/tetikasa/${project.id}/participer?nature=FITATERANA`}><Truck aria-hidden="true" /><span>{t('tetikasaParticipation.transport')}</span></Link>
      <Link to={`/tetikasa/${project.id}/participer?nature=HAFA`}><MoreHorizontal aria-hidden="true" /><span>{t('tetikasaParticipation.other')}</span></Link>
    </div>
    <div className="tetikasa-participation-promise">
      <h3>{t('tetikasaParticipation.promise')}</h3>
      <p>{t('tetikasaParticipation.promiseHelp')}</p>
      <details open={promiseOpen||undefined}><summary>{t('tonona.create')}</summary><TononaPanel project={project} /></details>
    </div>
    <p className="tetikasa-participation-note">{t('tetikasaParticipation.receiptsUnknown')}</p>
  </section>
}
