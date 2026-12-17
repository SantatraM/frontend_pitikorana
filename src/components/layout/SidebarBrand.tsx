import { useLanguage } from '../../hooks/useLanguage'
import './SidebarLight.css'

export function SidebarBrand() {
  const { t } = useLanguage()
  return <div className="admin-brand sidebar-public-brand">
    <img src="/images/accueil/embleme.png" alt="" width="254" height="245" />
    <div><strong>{t('auth.login.wordmark')}</strong><span>{t('auth.login.institution')}</span></div>
  </div>
}
