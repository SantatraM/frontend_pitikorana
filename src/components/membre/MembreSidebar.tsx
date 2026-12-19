import { BriefcaseBusiness, GitBranch, HandCoins, House, LogOut, MessageCircle, Newspaper, User } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { TetikasaProjectMenu } from '../tetikasa/TetikasaNavigation'
import { SidebarBrand } from '../layout/SidebarBrand'
import { isSidebarLinkVisible } from '../layout/sidebarVisibility'
import { SidebarModuleMenu } from '../layout/SidebarModuleMenu'

type Props = { onNavigate?: () => void }

export function MembreSidebar({ onNavigate }: Props) {
  const { logout } = useAuth()
  const { t, language } = useLanguage()
  const links = [
    { to: '/demande-information', label: t('information.title'), Icon: MessageCircle },
    { to: '/membre', label: t('member.dashboard'), Icon: House },
    { to: '/membre/profil', label: t('member.myProfile'), Icon: User },
    { to: '/tetiarana', label: t('sidebarActions.tetiarana'), Icon: GitBranch, module: 'tetiarana' },
    { to: '/vaovao', label: t('vaovao.moduleName'), Icon: Newspaper, module: 'vaovao' },
    { to: '/soso-kevitra', label: t('soso.moduleName'), Icon: MessageCircle, module: 'soso-kevitra' },
    { to: '/tetikasa', label: language === 'mg' ? 'Tetikasa' : 'Projets', Icon: BriefcaseBusiness },
    { to: '/fandraisan-anjara', label: t('fandraisanAnjara.moduleName'), Icon: HandCoins },
  ] as const

  return <aside className="admin-sidebar membre-sidebar sidebar-light">
    <SidebarBrand />
    <nav className="admin-navigation" aria-label={t('member.navigation')}>
      {links.filter(({ to }) => isSidebarLinkVisible(to)).map(item => {
        const { to, label, Icon } = item
        const icon = <Icon aria-hidden="true" />
        if ('module' in item) return <SidebarModuleMenu key={to} module={item.module} icon={icon} label={label} onNavigate={onNavigate} />
        if (to === '/tetikasa') return <TetikasaProjectMenu key={to} icon={icon} label={label} onNavigate={onNavigate} />
        return <NavLink key={to} to={to} end={to === '/membre' || to === '/membre/profil'} onClick={onNavigate}>{icon}{label}</NavLink>
      })}
    </nav>
    <div className="admin-sidebar-footer"><button type="button" onClick={() => void logout()}><LogOut aria-hidden="true" />{t('member.logout')}</button></div>
  </aside>
}
