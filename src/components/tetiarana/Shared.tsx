import {useGen009} from './gen009R'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { GitBranch, ArrowLeft, Search, Settings2, Network, UsersRound, LockKeyhole, Info, UserPlus } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { searchTreePeople } from '../../api/tetiarana'
import { VaovaoPinInput } from '../vaovao/VaovaoShared'
import { canManageTree, personName } from './model'
import type { TreePerson } from '../../types/tetiarana'
import { errorText } from './hooks'
import './Tetiarana.css'

const scopes = new WeakMap<object, string>()
export function TetiaranaLayout() {
  const { user } = useAuth()
  if (user && !scopes.has(user)) scopes.set(user, crypto.randomUUID())
  return <div className="tet" key={user ? scopes.get(user) : 'anonymous'}><Outlet /></div>
}
export function TreeShell({ title, children, back = false, directory = false, visual = false, icon, subtitle, treePage = false }: { title: string; children: ReactNode; back?: boolean; directory?: boolean; visual?: boolean; icon?: ReactNode; subtitle?: string; treePage?: boolean }) {
  const { t } = useLanguage(); const { user } = useAuth();const copy=useGen009()
  if (directory || visual) return <section className={`tet-page tet-reference${directory ? ' tet-directory' : ''}${treePage ? ' tet-tree-page' : ''}`}>
    {back && <Link className="tet-back" to="/tetiarana"><ArrowLeft size={18} aria-hidden="true" />{t('tetiarana.back')}</Link>}
    <header className="tet-reference-heading">
      <span className="tet-reference-emblem">{icon ?? (directory ? <Network size={34} aria-hidden="true" /> : <UsersRound size={34} aria-hidden="true" />)}</span>
      <div><h1>{title}</h1><p>{subtitle ?? t('tetiarana.intro')}</p></div>
    </header>
    <nav className="tet-reference-tabs" aria-label={t('tetiarana.title')}>
      <NavLink to="/tetiarana" end={!treePage}>{treePage && <Network size={20} aria-hidden="true" />}{t('tetiarana.title')}</NavLink>
      {canManageTree(user?.compte.role) && <>
        <NavLink to="/tetiarana/administration">{treePage && <UsersRound size={20} aria-hidden="true" />}{copy.administration}</NavLink>
      </>}

    </nav>
    {children}
  </section>
  return <section className="tet-page">{back && <Link className="tet-back" to="/tetiarana"><ArrowLeft size={16} />{t('tetiarana.back')}</Link>}<header className="tet-heading"><span className="tet-emblem"><GitBranch size={30} /></span><div><h1>{title}</h1><p>{t('tetiarana.intro')}</p></div></header><nav className="tet-nav" aria-label={t('tetiarana.title')}><Link to="/tetiarana">{t('tetiarana.title')}</Link>{canManageTree(user?.compte.role) && <><Link to="/tetiarana/administration"><Settings2 size={15} />{copy.administration}</Link></>}</nav>{children}</section>
}
export function Loading() { const { t } = useLanguage(); return <div className="tet-skeletons" role="status" aria-label={t('tetiarana.loading')}>{[1, 2, 3].map(n => <div className="tet-skeleton" key={n} />)}</div> }
export function Failure({ error, retry }: { error: unknown; retry?: () => void }) { const { t } = useLanguage(); return <div className="tet-notice is-error" role="alert"><p>{errorText(error, t)}</p>{retry && <button onClick={retry}>{t('tetiarana.retry')}</button>}</div> }
export function TreePin({ value, change }: { value: string; change: (value: string) => void }) {
  const { t } = useLanguage()
  return <label className="tet-pin-field"><span>{t('tetiarana.pin')}<span className="tet-required" aria-hidden="true"> *</span></span><span className="tet-pin-body"><VaovaoPinInput value={value} onChange={change} /><span className="tet-pin-hint"><LockKeyhole size={20} aria-hidden="true" /><small>{t('tetiarana.pinHint')}</small></span></span></label>
}
export function PersonSearch({ selected, onSelect, onCreate }: { selected: TreePerson | null; onSelect: (p: TreePerson | null) => void; onCreate?: () => void }) {
  const { t } = useLanguage(); const [query, setQuery] = useState(''); const [results, setResults] = useState<TreePerson[]>([]); const [error, setError] = useState<unknown>(); const [loading, setLoading] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setResults([]); setError(undefined)
      if (query.trim().length < 2) { setLoading(false); return }
      setLoading(true)
      try { const data = await searchTreePeople(query.trim(), controller.signal); if (!controller.signal.aborted) setResults(data) }
      catch (e) { if (!controller.signal.aborted) setError(e) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }, 350)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query])
  return <div className="tet-person-search"><label><span><Search size={15} />{t('tetiarana.searchPerson')}</span><input placeholder={t('tetiarana.personSearchPlaceholder')} value={query} maxLength={100} onChange={e => { setQuery(e.target.value); onSelect(null); setResults([]) }} /></label><small className="tet-search-hint"><Info size={16} aria-hidden="true" />{t('tetiarana.hintSource')}</small>{loading && <p role="status">{t('tetiarana.loading')}</p>}{error ? <Failure error={error} /> : null}{!loading && query.trim().length >= 2 && !results.length && !error && <p>{t('tetiarana.empty')}</p>}<div className="tet-search-results">{results.map(p => <button type="button" aria-pressed={selected?.id === p.id} key={p.id} onClick={() => onSelect(p)}>{personName(p)}<span>{t('tetiarana.choose')}</span></button>)}</div>{onCreate && <div className="tet-create-person-prompt"><strong>{t('tetiarana.personNotListed')}</strong><p>{t('tetiarana.createAssociateHint')}</p><button type="button" className="tet-create-person-button" onClick={onCreate}><UserPlus size={18} aria-hidden="true" />{t('tetiarana.newPerson')}</button></div>}{selected && <p className="tet-notice">{personName(selected)} · <Link to={`/personnes/${encodeURIComponent(selected.id)}`} target="_blank" rel="noopener noreferrer">{t('tetiarana.personRecord')}</Link></p>}</div>
}
