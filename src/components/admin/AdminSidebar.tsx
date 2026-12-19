import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { AdminIcon } from './AdminIcon'
import {TetikasaProjectMenu} from '../tetikasa/TetikasaNavigation'
import { SidebarBrand } from '../layout/SidebarBrand'
import { isSidebarLinkVisible } from '../layout/sidebarVisibility'
import { SidebarModuleMenu } from '../layout/SidebarModuleMenu'

type Props = { onNavigate?: () => void }

export function AdminSidebar({ onNavigate }: Props) {
  const { logout, user } = useAuth()
  const { t, language } = useLanguage()
  const canManageInformation = ['ADMIN', 'PASTEUR'].includes(user?.compte.role ?? '')
  const links = [
    ['/admin', 'dashboard', t('admin.dashboard')], ['/tetiarana', 'branches', t('sidebarActions.tetiarana')], ...(['ADMIN', 'PASTEUR'].includes(user?.compte.role ?? '') ? [['/personnes/sans-compte', 'people', t('admin.peopleWithoutAccount')] as const] : []), ['/admin/demandes-inscription', 'requests', t('admin.requests')], ...(user?.compte.role === 'ADMIN' ? [['/admin/reinitialisations', 'lock', t('recovery.adminTitle')] as const, ['/utilisateurs', 'people', 'Gestion des utilisateurs'] as const, ['/admin/referentiels', 'references', t('admin.references')] as const] : []), ['/vaovao', 'message', t('vaovao.moduleName')], ['/soso-kevitra', 'suggestions', t('soso.moduleName')], ['/tetikasa', 'briefcase', language === 'mg' ? 'Tetikasa' : 'Projets'], ['/fandraisan-anjara', 'chart', t('fandraisanAnjara.moduleName')],
  ] as const
  async function signOut() { await logout() }
  return <aside className="admin-sidebar sidebar-light">
    <SidebarBrand />
    <nav className="admin-navigation" aria-label={t('admin.navigation')}>
      {canManageInformation ? <div className="information-navigation-group" role="group" aria-label={t('information.title')}>
        <div className="information-navigation-heading"><AdminIcon name="requests" />{t('information.title')}</div>
        <div className="information-navigation-children">
          <NavLink to="/demande-information" onClick={onNavigate}>{t('information.newRequest')}</NavLink>
          <NavLink to="/admin/demandes-information" onClick={onNavigate}>{t('information.requestList')}</NavLink>
        </div>
      </div> : <NavLink to="/demande-information" onClick={onNavigate}><AdminIcon name="requests" />{t('information.title')}</NavLink>}
      {links.filter(([to]) => isSidebarLinkVisible(to)).map(([to, name, label]) => {
        const icon = <AdminIcon name={name} />
        if (to === '/tetiarana' || to === '/vaovao' || to === '/soso-kevitra') {
          const module = to === '/tetiarana' ? 'tetiarana' : to === '/vaovao' ? 'vaovao' : 'soso-kevitra'
          return <SidebarModuleMenu key={to} module={module} label={label} icon={icon} onNavigate={onNavigate} />
        }
        if (to === '/tetikasa') return <TetikasaProjectMenu key={to} icon={icon} label={label} onNavigate={onNavigate} />
        return <NavLink key={to} to={to} end={to === '/admin'} onClick={onNavigate}>{icon}{label}</NavLink>
      })}
      {['ADMIN', 'PASTEUR'].includes(user?.compte.role ?? '') && <NavLink to="/vaovao/admin" onClick={onNavigate}><AdminIcon name="requests" />{t('vaovao.administration')}</NavLink>}
    </nav>
    <div className="admin-sidebar-footer">
      {user?.personne.id ? <NavLink to="/admin/profil" end onClick={onNavigate}><AdminIcon name="people" />{t('admin.myProfile')}</NavLink> : null}

      <button type="button" onClick={() => void signOut()}><AdminIcon name="logout" />{t('admin.logout')}</button>
    </div>
  </aside>
}
