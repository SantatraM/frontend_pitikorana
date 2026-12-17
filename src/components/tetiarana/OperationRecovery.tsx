import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { initializationOperation, initializationOperations, reconcileInitialization, recoverInitializationAction } from '../../api/tetiarana'
import { useLanguage } from '../../hooks/useLanguage'
import { useTreeResource } from './hooks'
import { Failure, Loading, TreePin } from './Shared'
import type { MutationResult, RecoveredOperation } from '../../types/tetiarana'

export function OperationRecovery({ onRecovered, onClosed, pendingId }: { onRecovered: (result: MutationResult) => void; onClosed: (id: string) => void; pendingId?: string }) {
  const { t, language } = useLanguage()
  const [before, setBefore] = useState<{date: string; id: string}>(), [version, setVersion] = useState(0)
  const load = useCallback((signal: AbortSignal) => initializationOperations(before, signal), [before])
  const resource = useTreeResource(load, version)
  const [reference, setReference] = useState(pendingId ?? ''), [selected, setSelected] = useState<RecoveredOperation>()
  const [busy, setBusy] = useState(false), [heldId, setHeldId] = useState<string>(), [error, setError] = useState<unknown>()
  const busyRef = useRef(false), mounted = useRef(true)
  const [action, setAction] = useState<'reprise' | 'cloture'>(), [confirmed, setConfirmed] = useState(false), [backup, setBackup] = useState(false), [pin, setPin] = useState('')
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const held = pendingId ?? heldId
  function adopt(operation: RecoveredOperation) {
    setSelected(operation); setReference(operation.operation_id); setAction(undefined); setPin(''); setConfirmed(false); setBackup(false)
    if (operation.etat === 'TERMINEE' && operation.resultat) { setHeldId(undefined); onRecovered(operation.resultat) }
    else if (operation.cloturee) { setHeldId(undefined); onClosed(operation.operation_id) }
  }
  async function check(id: string, reconcile = false) {
    if (busyRef.current || (held && id !== held)) return
    busyRef.current = true; setBusy(true); setError(undefined)
    try { const operation = await (reconcile ? reconcileInitialization(id) : initializationOperation(id)); if (mounted.current) { adopt(operation); setVersion(v => v + 1) } }
    catch (e) { if (mounted.current) setError(e) }
    finally { busyRef.current = false; if (mounted.current) setBusy(false) }
  }
  function choose(value: 'reprise' | 'cloture') { setAction(value); setConfirmed(false); setBackup(false); setPin(''); setError(undefined) }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!selected || !action || !confirmed || pin.length !== 6 || (action === 'reprise' && !backup) || busyRef.current || !selected.actions?.[action === 'reprise' ? 'reprendre' : 'cloturer']) return
    busyRef.current = true; setBusy(true); setError(undefined)
    const value = pin; setPin('')
    try {
      const response = await recoverInitializationAction(selected.operation_id, action, value)
      if (mounted.current) { if ('etat' in response) adopt(response); else { setHeldId(undefined); onRecovered(response) }; setVersion(v => v + 1) }
    } catch (e) {
      if (mounted.current) { setError(e); setHeldId(selected.operation_id); setAction(undefined); setSelected({ ...selected, etat: 'NON_CONFIRME', actions: { reconcilier: true, reprendre: false, cloturer: false } }) }
    } finally { busyRef.current = false; if (mounted.current) { setPin(''); setBusy(false) } }
  }
  const stateLabel = (o: RecoveredOperation) => o.cloturee ? t('tetiarana.intentionClosed') : t(o.etat === 'TERMINEE' ? 'tetiarana.completed' : o.etat === 'EN_ATTENTE' ? 'tetiarana.stateWaiting' : o.etat === 'INTERROMPUE' ? 'tetiarana.stateInterrupted' : o.etat === 'ECHOUEE' ? 'tetiarana.stateFailed' : 'tetiarana.notConfirmed')
  const date = (value?: string) => value ? new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'mg-MG', {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(value)) : ''
  return <section className="tet-panel"><h2>{t('tetiarana.recover')}</h2><p className="tet-notice">{t('tetiarana.durableHint')}</p>
    <form className="tet-form" onSubmit={e => { e.preventDefault(); void check(reference.trim()) }}><label>{t('tetiarana.operationReference')}<input required pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}" readOnly={Boolean(held)} value={reference} onChange={e => setReference(e.target.value)} /></label><button disabled={busy}>{t('tetiarana.checkOperation')}</button></form>
    {error ? <Failure error={error} /> : null}
    {selected && <article className="tet-history" aria-live="polite"><strong>{stateLabel(selected)}</strong><time>{date(selected.created_at)}</time>{selected.resume && <p>{t('tetiarana.attestedCount')} : {selected.resume.absences_attestees}</p>}
      {selected.code_echec === 'TETIARANA_SIMULATION_PERIMEE' && <p className="tet-notice">{t('tetiarana.staleClose')}</p>}
      <div className="tet-actions">{selected.actions?.reconcilier && <button disabled={busy} onClick={() => void check(selected.operation_id, true)}>{t('tetiarana.reconcile')}</button>}{selected.actions?.reprendre && <button disabled={busy} onClick={() => choose('reprise')}>{t('tetiarana.resume')}</button>}{selected.actions?.cloturer && <button disabled={busy} onClick={() => choose('cloture')}>{t('tetiarana.closeIntention')}</button>}</div>
      {action && <form className="tet-form" onSubmit={submit}><p className="tet-notice">{t(action === 'reprise' ? 'tetiarana.resumeHint' : 'tetiarana.closeHint')}</p><label className="tet-check"><input type="checkbox" disabled={busy} checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t(action === 'reprise' ? 'tetiarana.resumeConfirm' : 'tetiarana.closeConfirm')}</label>{action === 'reprise' && <label className="tet-check"><input type="checkbox" disabled={busy} checked={backup} onChange={e => setBackup(e.target.checked)} />{t('tetiarana.backupStillValid')}</label>}<TreePin value={pin} change={setPin} /><div className="tet-actions"><button className="tet-primary" disabled={busy || !confirmed || pin.length !== 6 || (action === 'reprise' && !backup)}>{t('tetiarana.confirmDurable')}</button><button type="button" disabled={busy} onClick={() => { setAction(undefined); setPin('') }}>{t('tetiarana.cancel')}</button></div></form>}
    </article>}
    {resource.loading ? <Loading /> : resource.error ? <Failure error={resource.error} retry={() => setVersion(v => v + 1)} /> : <>{!resource.data?.length && <p>{t('tetiarana.noIntentions')}</p>}{resource.data?.map(o => <article className="tet-history" key={o.operation_id}><strong>{stateLabel(o)}</strong><time>{date(o.created_at)}</time><button disabled={busy || Boolean(held && held !== o.operation_id)} onClick={() => void check(o.operation_id)}>{t(o.etat === 'TERMINEE' ? 'tetiarana.viewResult' : 'tetiarana.inspectIntention')}</button></article>)}<div className="tet-actions"><button disabled={busy} onClick={() => setVersion(v => v + 1)}>{t('tetiarana.refreshIntentions')}</button>{before && <button disabled={busy} onClick={() => setBefore(undefined)}>{t('tetiarana.back')}</button>}<button disabled={busy || (resource.data?.length ?? 0) < 20} onClick={() => { const last=resource.data?.at(-1); if (last?.created_at) setBefore({date:last.created_at,id:last.operation_id}) }}>{t('tetiarana.more')}</button></div></>}
  </section>
}
