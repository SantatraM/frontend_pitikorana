import { useEffect, useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, UserRound } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/apiClient'
import { getInitialisationStatut } from '../../api/initialisation'
import { useAuth } from '../../hooks/useAuth'
import { isBusinessManagerRole } from '../../types/auth'
import { useLanguage } from '../../hooks/useLanguage'
import type { Translator } from '../../i18n/types'
import './AccueilPublicPages.css'
import './ConnexionPage.css'

function errorMessage(error: unknown, t: Translator) {
  if (error instanceof ApiError) {
    if (error.status === 401) return t('errors.auth.invalidCredentials')
    if (error.status === 403) return error.message || t('errors.auth.accountUnauthorized')
    if (error.status >= 500) return t('errors.auth.apiUnavailable')
    return error.message
  }
  return t('errors.auth.loginUnavailable')
}

export function ConnexionPage() {
  const { user, isLoading, login } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [bootstrapRequired, setBootstrapRequired] = useState<boolean | null>(null)
  const copy = {
    institution: t('auth.login.institution'), institutionFull: t('auth.login.institutionFull'), welcomePrefix: t('auth.login.welcomePrefix'),
    welcomeTitle: t('auth.login.welcomeTitle'), welcomeTagline: t('auth.login.welcomeTagline'), welcomeText: t('auth.login.welcomeText'),
    signIn: t('auth.login.title'), signInDescription: t('auth.login.description'), identifier: t('auth.login.identifier'), password: t('auth.login.password'),
    showPassword: t('auth.login.showPassword'), hidePassword: t('auth.login.hidePassword'), show: t('auth.login.show'), hide: t('auth.login.hide'),
    submit: t('auth.login.submit'), submitting: t('auth.login.submitting'), forgotPassword: t('auth.login.forgotPassword'),
    firstAdministrator: t('auth.login.firstAdministrator'),
    firstAdministratorDescription: t('auth.login.firstAdministratorDescription'), wordmark: t('auth.login.wordmark'),
  }

  useEffect(() => {
    let active = true

    void getInitialisationStatut()
      .then((response) => { if (active) setBootstrapRequired(response.data?.initialisation_requise === true) })
      .catch(() => { if (active) setBootstrapRequired(false) })

    return () => { active = false }
  }, [])

  if (!isLoading && user) return <Navigate to={isBusinessManagerRole(user.compte.role) ? '/admin' : '/membre'} replace />
  const returnTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return
    setError(null)
    setIsSubmitting(true)
    try {
      const authenticatedUser = await login({ identifiant: identifiant.trim(), mot_de_passe: motDePasse })
      const defaultPath = isBusinessManagerRole(authenticatedUser.compte.role) ? '/admin' : '/membre'
      navigate(returnTo && returnTo !== '/admin' ? returnTo : defaultPath, { replace: true })
    } catch (caughtError) { setError(errorMessage(caughtError, t)) } finally { setIsSubmitting(false) }
  }

  return <section className="public-entry connexion-page" aria-labelledby="connexion-title">
    <div className="login-screen">
      <aside className="login-hero" aria-label="FJKM Falimanjaka">
        <img className="login-hero-image" src="/images/eglise-falimanjaka.png" alt="Église FJKM Falimanjaka" />
        <div className="login-hero-content">
          <div className="login-identity"><span className="login-wordmark">PITIK’ORANA</span><span className="login-identity-divider" aria-hidden="true" /><span><strong>{copy.institution}</strong><small>{copy.institutionFull}</small></span></div>
          <div className="login-welcome"><span className="login-welcome-accent" aria-hidden="true" /><p>{copy.welcomePrefix}</p><h2>{copy.welcomeTitle}</h2><strong>{copy.welcomeTagline}</strong><p className="login-welcome-text">{copy.welcomeText}</p></div>
        </div>
      </aside>
      <main className="login-panel">
        <div className="login-card">
          <div className="login-card-brand">
            <img src="/images/accueil/embleme.png" alt="" width="254" height="245" />
            <span className="login-wordmark">{copy.wordmark}</span>
            <small>{copy.welcomeTagline}</small>
          </div>
          <h1 id="connexion-title">{copy.signIn}</h1><p className="login-form-intro">{copy.signInDescription}</p>
          <form onSubmit={handleSubmit} noValidate>
            <div className="login-field">
              <label className="connexion-field-label" htmlFor="identifiant">{copy.identifier}</label>
              <div className="connexion-input">
                <UserRound className="connexion-field-icon" aria-hidden="true" />
                <input id="identifiant" name="identifiant" type="text" autoComplete="username" placeholder={copy.identifier} value={identifiant} onChange={(event) => setIdentifiant(event.target.value)} required disabled={isSubmitting} />
              </div>
            </div>
            <div className="login-field">
              <label className="connexion-field-label" htmlFor="mot-de-passe">{copy.password}</label>
              <div className="login-password-input connexion-input">
                <Lock className="connexion-field-icon" aria-hidden="true" />
                <input id="mot-de-passe" name="mot_de_passe" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder={copy.password} value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} required disabled={isSubmitting} />
                <button type="button" className="password-visibility" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? copy.hidePassword : copy.showPassword} title={showPassword ? copy.hide : copy.show} aria-pressed={showPassword} disabled={isSubmitting}>
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </div>
            {error && <p className="login-form-error" role="alert">{error}</p>}
            <button className="login-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? copy.submitting : <>{copy.submit} <span aria-hidden="true">→</span></>}</button>
          </form>
          <div className="login-help-links"><Link className="forgot-password" to="/mot-de-passe-oublie">{copy.forgotPassword}</Link><Link className="forgot-password" to="/demande-information">{t('auth.login.needHelp')}</Link></div>
          {bootstrapRequired === true && (
            <Link className="login-shortcut login-shortcut-green" to="/initialisation">
              <span className="login-shortcut-icon" aria-hidden="true">✓</span>
              <span><strong>{copy.firstAdministrator}</strong><small>{copy.firstAdministratorDescription}</small></span>
              <span className="login-shortcut-arrow" aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </main>
    </div>
  </section>
}
