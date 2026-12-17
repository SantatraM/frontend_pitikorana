import {ModuleHeading,useTetikasaUI} from '../../components/tetikasa/TetikasaUI'
import {Handshake} from 'lucide-react'
import '../../components/tetikasa/TetikasaUI.css'
import { Link } from 'react-router-dom'
import { TononaPanel } from '../../components/tetikasa/TononaPanel'
import { useLanguage } from '../../hooks/useLanguage'
import { useAuth } from '../../hooks/useAuth'
import './Tetikasa.css'

export function TononakoPage() {
  const {t}=useLanguage(),u=useTetikasaUI()
  const {user}=useAuth()
  return <main className="tetikasa-page tet-ui tet-tononako-page"><Link to="/tetikasa">{t('tonona.backProjects')}</Link><ModuleHeading icon={Handshake} title={t('tonona.mine')} subtitle={u.promiseHelp}/><section className="tetikasa-panel"><TononaPanel key={user?.compte.id} /></section></main>
}
