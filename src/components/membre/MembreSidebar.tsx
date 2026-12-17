import { BriefcaseBusiness, GitBranch, HandCoins, House, LogOut, MessageCircle, Newspaper, User } from 'lucide-react'
import { NavLink, useNavigate,useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import {TetikasaProjectMenu} from '../tetikasa/TetikasaNavigation'
import { SidebarBrand } from '../layout/SidebarBrand'
import { isSidebarLinkVisible } from '../layout/sidebarVisibility'

type Props = { onNavigate?: () => void }

export function MembreSidebar({ onNavigate }: Props) {
  const { logout } = useAuth(); const { t, language } = useLanguage(); const navigate = useNavigate();const location=useLocation()
  const links = [{ to: '/demande-information', label: t('information.title'), Icon: MessageCircle }, { to: '/membre', label: t('member.dashboard'), Icon: House }, { to: '/membre/profil', label: t('member.myProfile'), Icon: User }, { to: '/tetiarana', label: 'Tetiarana', Icon: GitBranch },  { to: '/soso-kevitra', label: t('soso.moduleName'), Icon: MessageCircle }, { to: '/tetikasa', label: language === 'mg' ? 'Tetikasa' : 'Projets', Icon: BriefcaseBusiness }, { to: '/fandraisan-anjara', label: t('fandraisanAnjara.moduleName'), Icon: HandCoins }]
  async function signOut() { await logout(); navigate('/connexion', { replace: true }) }
  return <aside className="admin-sidebar membre-sidebar sidebar-light"><SidebarBrand /><nav className="admin-navigation" aria-label={t('member.navigation')}>{links.filter(({ to }) => isSidebarLinkVisible(to)).map(({ to, label, Icon }) => to === '/tetikasa' ? <TetikasaProjectMenu key={to} icon={<Icon aria-hidden="true"/>} label={label} onNavigate={onNavigate}/> : <NavLink key={to} to={to} end={to === '/membre'} className={({ isActive }) => (isActive || to === '/tetiarana' && location.pathname.startsWith('/personnes')) ? 'active' : undefined} onClick={onNavigate}><Icon aria-hidden="true" />{label}</NavLink>)}
    <NavLink to="/vaovao" onClick={onNavigate}><Newspaper aria-hidden="true" />{t('vaovao.moduleName')}</NavLink>
  </nav><div className="admin-sidebar-footer"><button type="button" onClick={() => void signOut()}><LogOut aria-hidden="true" />{t('member.logout')}</button></div></aside>
}
