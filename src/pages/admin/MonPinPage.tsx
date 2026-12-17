import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ApiError } from '../../api/apiClient'
import { createPersonalPin, getPersonalPinStatus } from '../../api/securityPin'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import type { TranslationKey } from '../../i18n/types'
import './MonPinPage.css'

type Field = 'password' | 'pin' | 'confirmation'
type ValidationError = { field: Field; message: TranslationKey }
const pinFormat = /^[0-9]{6}$/

function getRequestError(error: unknown): TranslationKey {
  if (!(error instanceof ApiError)) return 'securityPin.unavailable'
  switch (error.status) {
    case 400: return 'securityPin.invalidRequest'
    case 401: return 'securityPin.sessionExpired'
    case 403: return 'securityPin.denied'
    case 429: return 'securityPin.tooManyAttempts'
    default: return 'securityPin.unavailable'
  }
}

function PinForm() {
  const { t } = useLanguage()
  const [status, setStatus] = useState<'loading' | 'configured' | 'unconfigured' | 'error'>('loading')
  const [statusError, setStatusError] = useState<TranslationKey>('securityPin.unavailable')
  const [created, setCreated] = useState(false)
  const [pending, setPending] = useState(false)
  const [validation, setValidation] = useState<ValidationError | null>(null)
  const [requestError, setRequestError] = useState<TranslationKey | null>(null)
  const inFlight = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void getPersonalPinStatus(controller.signal).then((configured) => {
      if (!controller.signal.aborted) setStatus(configured ? 'configured' : 'unconfigured')
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setStatusError(getRequestError(error))
      setStatus('error')
    })
    return () => {
      controller.abort()
      inFlight.current?.abort()
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status !== 'unconfigured' || inFlight.current) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const password = String(fields.get('password') ?? '')
    const pin = String(fields.get('pin') ?? '')
    const confirmation = String(fields.get('confirmation') ?? '')
    form.reset()
    setValidation(null)
    setRequestError(null)

    let error: ValidationError | undefined
    if (!password || password.length > 128) {
      error = { field: 'password', message: 'securityPin.passwordRequired' }
    } else if (!pinFormat.test(pin)) {
      error = { field: 'pin', message: 'securityPin.invalidPin' }
    } else if (confirmation !== pin) {
      error = { field: 'confirmation', message: 'securityPin.mismatch' }
    }

    if (error) {
      setValidation(error)
      const input = form.elements.namedItem(error.field)
      if (input instanceof HTMLInputElement) input.focus()
      return
    }

    const controller = new AbortController()
    inFlight.current = controller
    setPending(true)
    try {
      await createPersonalPin(pin, password, controller.signal)
      if (controller.signal.aborted) return
      setStatus('configured')
      setCreated(true)
    } catch (requestFailure) {
      if (controller.signal.aborted) return
      if (requestFailure instanceof ApiError && requestFailure.status === 409 &&
          requestFailure.response?.code === 'SEC_PIN_CONFLICT') {
        setStatus('configured')
      } else {
        setRequestError(getRequestError(requestFailure))
      }
    } finally {
      inFlight.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  function fieldError(field: Field) {
    return validation?.field === field ? (
      <span className="form-error" id={`security-pin-error-${field}`} role="alert">{t(validation.message)}</span>
    ) : null
  }

  function errorAttributes(field: Field) {
    if (validation?.field !== field) return {}
    return { 'aria-invalid': true, 'aria-describedby': `security-pin-error-${field}` }
  }

  return (
    <section className="security-pin-page" aria-labelledby="security-pin-title">
      <Link to="/admin/profil">{t('securityPin.back')}</Link>
      <div className="form-page">
        <h1 id="security-pin-title">{t('securityPin.title')}</h1>
        {status === 'loading' && <p role="status">{t('securityPin.loading')}</p>}
        {status === 'error' && <p className="form-error" role="alert">{t(statusError)}</p>}
        {status === 'configured' && (
          <p role="status">{t(created ? 'securityPin.created' : 'securityPin.configured')}</p>
        )}
        {status === 'unconfigured' && (
          <>
            <p className="form-intro">{t('securityPin.intro')}</p>
            {requestError && <p className="form-error" role="alert">{t(requestError)}</p>}
            <form className="form-grid" onSubmit={submit} noValidate aria-busy={pending}>
              <label>
                {t('securityPin.password')}
                <input name="password" type="password" autoComplete="current-password" required maxLength={128}
                  disabled={pending} {...errorAttributes('password')} />
                {fieldError('password')}
              </label>
              <label>
                {t('securityPin.newPin')}
                <input name="pin" type="password" inputMode="numeric" autoComplete="new-password" required maxLength={6}
                  disabled={pending} {...errorAttributes('pin')} />
                {fieldError('pin')}
              </label>
              <label>
                {t('securityPin.confirmation')}
                <input name="confirmation" type="password" inputMode="numeric" autoComplete="new-password" required maxLength={6}
                  disabled={pending} {...errorAttributes('confirmation')} />
                {fieldError('confirmation')}
              </label>
              <button className="admin-button admin-button-primary" type="submit" disabled={pending}>
                {t(pending ? 'securityPin.submitting' : 'securityPin.submit')}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  )
}

export function MonPinPage() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/connexion" replace />
  if (user.compte.statut !== 'ACTIF') return <Navigate to="/admin/profil" replace />
  return <PinForm key={user.compte.id} />
}
