import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/apiClient'
import { mutateTree } from '../../api/tetiarana'
import { PendingTreeOperation } from './model'
import type { MutationResult } from '../../types/tetiarana'
import type { Translator, TranslationKey } from '../../i18n/types'
import { useLanguage } from '../../hooks/useLanguage'
export function errorText(error: unknown, t: Translator) {
  const code = error instanceof ApiError ? error.response?.code ?? '' : ''
  if (code === 'SEC_PIN_LOCKED') return t('tetiarana.pinLocked')
  if (code === 'SEC_PIN_UNAVAILABLE') return t('tetiarana.pinUnavailable')
  if (code.startsWith('SEC_PIN') || code === 'TETIARANA_PIN') return t('tetiarana.pinInvalid')
  if (code === 'TETIARANA_SIMULATION_PERIMEE') return t('tetiarana.stale')
  if (error instanceof ApiError && error.status === 401) return t('tetiarana.session')
  if (error instanceof ApiError && error.status === 403) return t('tetiarana.denied')
  const map: Record<string, TranslationKey> = { TETIARANA_ASSOCIATION_MODIFIEE: 'tetiarana.associationChanged', TETIARANA_INITIALISATION_BLOQUEE: 'tetiarana.initializationBlocked', TETIARANA_INTENTION_EXISTANTE: 'tetiarana.intentionExists', TETIARANA_EXECUTION_OCCUPEE: 'tetiarana.executionBusy', TETIARANA_EXECUTION_CADUQUE: 'tetiarana.executionBusy', TETIARANA_RESULTAT_NON_CONFIRME: 'tetiarana.notConfirmed', TETIARANA_ELEMENT_DUPLICATE: 'tetiarana.elementDuplicate', TETIARANA_VOLUME: 'tetiarana.volume', TETIARANA_CYCLE: 'tetiarana.reasons.TETIARANA_CYCLE', TETIARANA_PARENTS: 'tetiarana.reasons.TETIARANA_PARENTS', TETIARANA_FILIATION: 'tetiarana.reasons.TETIARANA_FILIATION', TETIARANA_RECIPROCITE: 'tetiarana.reasons.TETIARANA_FILIATION', TETIARANA_PARENT: 'tetiarana.noParent', TETIARANA_ASSOCIATION: 'tetiarana.duplicate', TETIARANA_PROVENANCE: 'tetiarana.provenance', TETIARANA_HIERARCHIE: 'tetiarana.reasons.HIERARCHIE_INCOHERENTE' }
  if (map[code]) return t(map[code])
  if (error instanceof ApiError && [400, 409].includes(error.status)) return t('tetiarana.invalid')
  return t('tetiarana.error')
}
export function useTreeResource<T>(loader: (signal: AbortSignal) => Promise<T>, version = 0) {
  const [state, setState] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true })
  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return
      setState({ loading: true })
      try { const data = await loader(controller.signal); if (!controller.signal.aborted) setState({ data, loading: false }) }
      catch (error) { if (!controller.signal.aborted) setState({ error, loading: false }) }
    })
    return () => controller.abort()
  }, [loader, version])
  return state
}
export function useTreeOperation(path: string, method: 'POST' | 'PUT') {
  const { t } = useLanguage()
  const [pendingId, setPendingId] = useState<string>(); const [status, setStatus] = useState<'idle' | 'busy' | 'uncertain' | 'done'>('idle'); const [error, setError] = useState<unknown>(); const [result, setResult] = useState<MutationResult>(); const pending = useRef<PendingTreeOperation | null>(null); const busy = useRef(false); const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  useEffect(() => {
    if (status !== 'busy' && status !== 'uncertain') return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    const retain = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a[href]')) {
        e.preventDefault(); e.stopImmediatePropagation(); window.alert(t('tetiarana.leaveWarning'))
      }
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', retain, true)
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', retain, true) }
  }, [status, t])
  const send = useCallback(async (payload: object, pin?: string) => {
    if (busy.current || status === 'done') return
    busy.current = true
    if (!pending.current) pending.current = new PendingTreeOperation(payload)
    setPendingId(pending.current.id)
    setStatus('busy'); setError(undefined)
    try {
      const response = await mutateTree(path, method, pending.current.body(pin))
      if (mounted.current) { setResult(response); setStatus('done') }
    } catch (e) {
      if (mounted.current) {
        setError(e)
        const uncertain = !(e instanceof ApiError) || e.status >= 500 || ['TETIARANA_INTENTION_EXISTANTE', 'TETIARANA_EXECUTION_OCCUPEE', 'TETIARANA_EXECUTION_CADUQUE', 'TETIARANA_SIMULATION_PERIMEE'].includes(e.response?.code ?? '')
        setStatus(uncertain ? 'uncertain' : 'idle')
        if (!uncertain) pending.current = null
        if (!uncertain) setPendingId(undefined)
      }
    } finally { busy.current = false }
  }, [path, method, status])
  return { status, error, result, send, pendingId, releaseClosed: (operationId: string) => { if (!busy.current && (!pending.current || pending.current.id === operationId)) { pending.current = null; setPendingId(undefined); setError(undefined); setStatus('idle') } }, recoverResult: (value: MutationResult) => { if (!busy.current && (!pending.current || pending.current.id === value.operation_id)) { pending.current = null; setPendingId(undefined); setResult(value); setError(undefined); setStatus('done') } }, locked: status === 'busy' || status === 'uncertain' || status === 'done' }
}
