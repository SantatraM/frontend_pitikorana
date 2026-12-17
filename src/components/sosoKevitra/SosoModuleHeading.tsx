import { CalendarDays, CirclePlus, Layers, UserRound } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isBusinessManagerRole } from '../../types/auth'
import './SosoModuleHeading.css'

export function SosoModuleHeading({ title, subtitle, create = false }: { title: string; subtitle: string; create?: boolean }) {
  const { user } = useAuth()
  const { t } = useLanguage()
  return <>
    <header className="sk-simple-header">
      <div><h1>{title}</h1><p>{subtitle}</p></div>
      {create && <Link className="sk-simple-create" to="/soso-kevitra/nouveau"><CirclePlus size={20} aria-hidden="true" />{t('soso.new')}</Link>}
    </header>
    <nav className="sk-module-nav" aria-label={t('soso.moduleName')}>
      <NavLink to="/soso-kevitra" end><Layers size={20} aria-hidden="true" />{t('soso.all')}</NavLink>
      <NavLink to="/soso-kevitra/mes"><UserRound size={20} aria-hidden="true" />{t('soso.list.mine')}</NavLink>
      {isBusinessManagerRole(user?.compte.role) && <NavLink to="/soso-kevitra/a-traiter"><CalendarDays size={20} aria-hidden="true" />{t('soso.list.review')}</NavLink>}
    </nav>
  </>
}
