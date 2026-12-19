import { useCallback, useEffect, useId, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, CirclePlus, FileText, FolderOpen, LayoutList, Network, Pencil, ThumbsUp, UserPlus, Users } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { getVaovaoCategories } from '../../api/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import { isBusinessManagerRole } from '../../types/auth'
import { SOSO_OPEN_QUERY, VAOVAO_CATEGORY_PARAM } from '../../utils/moduleNavigation'

type Module = 'tetiarana' | 'vaovao' | 'soso-kevitra'

function useDisclosure(active: boolean, route: string) {
  const id = useId()
  const [expanded, setExpanded] = useState(active)
  useEffect(() => { if (active) setExpanded(true) }, [active, route])
  return { id, expanded, toggle: () => setExpanded(value => !value) }
}

function DisclosureIcon({ expanded }: { expanded: boolean }) {
  const Icon = expanded ? ChevronDown : ChevronRight
  return <Icon aria-hidden="true" />
}

function ActionLink({ to, active, icon, accent, onNavigate, children }: {
  to: string
  active: boolean
  icon?: ReactNode
  accent?: boolean
  onNavigate?: () => void
  children: ReactNode
}) {
  return <Link to={to} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}
    data-accent={accent || undefined} onClick={onNavigate}>{icon}<span>{children}</span></Link>
}

function VaovaoCategories({ selected, onNavigate }: { selected: string; onNavigate?: () => void }) {
  const { t, language } = useLanguage()
  const { id, expanded, toggle } = useDisclosure(Boolean(selected), selected)
  const loader = useCallback(() => expanded ? getVaovaoCategories(language) : Promise.resolve([]), [expanded, language])
  const { data, loading, error, reload } = useVaovaoResource(loader)
  return <div>
    <button type="button" className="sidebar-categories-toggle" aria-expanded={expanded} aria-controls={id} onClick={toggle}>
      <FolderOpen aria-hidden="true" /><span>{t('sidebarActions.categories')}</span><DisclosureIcon expanded={expanded} />
    </button>
    <div id={id} className="sidebar-action-links sidebar-category-links" hidden={!expanded}>
      {loading ? <p role="status">{t('sidebarActions.loadingCategories')}</p>
        : error ? <button type="button" className="sidebar-categories-toggle" onClick={() => void reload()}>{t('sidebarActions.retryCategories')}</button>
          : !data?.length ? <p>{t('sidebarActions.noCategories')}</p>
            : data.map(category => <ActionLink key={category.id}
              to={'/vaovao?' + new URLSearchParams({ [VAOVAO_CATEGORY_PARAM]: category.id })}
              active={selected === category.id} onNavigate={onNavigate}>{category.libelle}</ActionLink>)}
    </div>
  </div>
}

export function SidebarModuleMenu({ module, label, icon, onNavigate }: {
  module: Module
  label: string
  icon: ReactNode
  onNavigate?: () => void
}) {
  const { pathname, search } = useLocation()
  const { user } = useAuth()
  const { t } = useLanguage()
  const params = new URLSearchParams(search)
  const root = '/' + module
  const role = user?.compte.role
  const personId = user?.personne?.id
  const profileEdit = role === 'MEMBRE' ? '/membre/profil/modifier' : '/admin/profil/modifier'
  const personalTree = personId ? '/tetiarana/personnes/' + encodeURIComponent(personId) : ''
  const active = pathname === root || pathname.startsWith(root + '/') ||
    module === 'tetiarana' && (pathname === profileEdit || pathname === '/personnes' ||
      pathname.startsWith('/personnes/') && pathname !== '/personnes/sans-compte')
  const category = pathname === '/vaovao' ? params.get(VAOVAO_CATEGORY_PARAM) ?? '' : ''
  const openOnly = pathname === '/soso-kevitra' && params.get(SOSO_OPEN_QUERY.key) === SOSO_OPEN_QUERY.value
  const { id, expanded, toggle } = useDisclosure(active, pathname + (category || (openOnly ? SOSO_OPEN_QUERY.value : '')))

  return <div className="sidebar-action-group">
    <div className="sidebar-action-row">
      <Link to={root} className={active ? 'active' : undefined} onClick={onNavigate}>{icon}<span>{label}</span></Link>
      <button type="button" className="sidebar-action-toggle" aria-label={label} aria-expanded={expanded}
        aria-controls={id} onClick={toggle}><DisclosureIcon expanded={expanded} /></button>
    </div>
    <div id={id} className="sidebar-action-links" hidden={!expanded}>
      {expanded && module === 'tetiarana' && <>
        {personId && <ActionLink to={profileEdit} active={pathname === profileEdit} icon={<Pencil aria-hidden="true" />}
          onNavigate={onNavigate}>{t('sidebarActions.editProfile')}</ActionLink>}
        {(role === 'MEMBRE' || isBusinessManagerRole(role)) && <ActionLink to="/personnes/nouvelle"
          active={pathname === '/personnes/nouvelle'} icon={<UserPlus aria-hidden="true" />} accent
          onNavigate={onNavigate}>{t('sidebarActions.addPerson')}</ActionLink>}
        <ActionLink to="/personnes" active={pathname === '/tetiarana' || pathname === '/personnes'}
          icon={<Users aria-hidden="true" />} onNavigate={onNavigate}>{t('sidebarActions.people')}</ActionLink>
        {personalTree ? <ActionLink to={personalTree + '?onglet=arbre'}
          active={(pathname === personalTree && params.get('onglet') === 'arbre') || pathname === '/personnes/' + personId + '/arbre'}
          icon={<Network aria-hidden="true" />} onNavigate={onNavigate}>{t('sidebarActions.myTree')}</ActionLink>
          : <p className="sidebar-unavailable-tree">{t('sidebarActions.myTree')} · {t('member.notProvided')}</p>}
      </>}
      {expanded && module === 'vaovao' && <>
        <ActionLink to="/vaovao" active={pathname === '/vaovao' && !category} icon={<LayoutList aria-hidden="true" />}
          onNavigate={onNavigate}>{t('sidebarActions.allNews')}</ActionLink>
        <ActionLink to="/vaovao/nouveau" active={pathname === '/vaovao/nouveau'} icon={<CirclePlus aria-hidden="true" />}
          accent onNavigate={onNavigate}>{t('sidebarActions.createNews')}</ActionLink>
        <ActionLink to="/vaovao/mes" active={pathname === '/vaovao/mes'} icon={<FileText aria-hidden="true" />}
          onNavigate={onNavigate}>{t('sidebarActions.myNews')}</ActionLink>
        <VaovaoCategories selected={category} onNavigate={onNavigate} />
      </>}
      {expanded && module === 'soso-kevitra' && <>
        <ActionLink to="/soso-kevitra" active={pathname === '/soso-kevitra' && !openOnly} icon={<LayoutList aria-hidden="true" />}
          onNavigate={onNavigate}>{t('sidebarActions.allSuggestions')}</ActionLink>
        <ActionLink to="/soso-kevitra/nouveau" active={pathname === '/soso-kevitra/nouveau'} icon={<CirclePlus aria-hidden="true" />}
          accent onNavigate={onNavigate}>{t('sidebarActions.createSuggestion')}</ActionLink>
        <ActionLink to="/soso-kevitra/mes" active={pathname === '/soso-kevitra/mes'} icon={<FileText aria-hidden="true" />}
          onNavigate={onNavigate}>{t('sidebarActions.mySuggestions')}</ActionLink>
        {personId && <ActionLink to={'/soso-kevitra?' + new URLSearchParams({ [SOSO_OPEN_QUERY.key]: SOSO_OPEN_QUERY.value })}
          active={openOnly} icon={<ThumbsUp aria-hidden="true" />} accent
          onNavigate={onNavigate}>{t('sidebarActions.supportSuggestion')}</ActionLink>}
      </>}
    </div>
  </div>
}
