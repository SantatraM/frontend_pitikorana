import { useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import '../../pages/public/AccueilPublicPages.css'
import './PublicNavigation.css'

const links = [
  { to: '/accueil', label: 'publicEntry.home' },
  { to: '/presentation', label: 'publicEntry.presentation' },
  { to: '/inscription', label: 'publicEntry.registration' },
  { to: '/connexion', label: 'auth.login.title' },
  { to: '/demande-information', label: 'publicEntry.help' },
] as const

export function PublicNavigation() {
  const { t, language, setLanguage } = useLanguage()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  function closeMenu() {
    if (open) toggle.current?.focus()
    setOpen(false)
  }

  return (
    <header className="entry-header public-navigation" onKeyDown={(event) => {
      if (event.key === 'Escape' && open) closeMenu()
    }}>
      <div className="entry-header-inner">
        <Link className="entry-brand" to="/accueil" onClick={() => setOpen(false)}>
          <img src="/images/accueil/embleme.png" alt="" width="254" height="245" />
          <span><strong>{t('auth.login.wordmark')}</strong><span>{t('auth.login.institution')}</span></span>
        </Link>
        <div className="entry-language" role="group" aria-label={t('common.languageChoice')}>
          <button type="button" aria-pressed={language === 'fr'} onClick={() => setLanguage('fr')}>FR</button>
          <button type="button" aria-pressed={language === 'mg'} onClick={() => setLanguage('mg')}>MG</button>
        </div>
        <button ref={toggle} className="public-menu-toggle" type="button" aria-controls="public-menu" aria-expanded={open} aria-label={t('publicEntry.menu')} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav id="public-menu" className="public-menu" aria-label={t('admin.navigation')}>
          {links.map(({ to, label }) => (
            <NavLink key={to} to={to} end onClick={closeMenu}>{t(label)}</NavLink>
          ))}
        </nav>
        <NavLink className="public-track-link" to="/suivi-inscription" end onClick={closeMenu}>{t('auth.login.followRequest')}</NavLink>
      </div>
    </header>
  )
}
