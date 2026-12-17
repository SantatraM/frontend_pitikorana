import { useTreeResource, useTreeOperation } from '../../components/tetiarana/hooks'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { UsersRound, CirclePlus, Filter, Search, UserPlus, Network, Save, History as HistoryIcon, Info } from 'lucide-react'
import { getElements, type ElementReference } from '../../api/referentielsInscription'
import { simulateTree, treeHistory, treePerson } from '../../api/tetiarana'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import type { FamilyType, PlanEntry, TreePerson, MutationResult } from '../../types/tetiarana'
import { actionKey } from '../../components/tetiarana/labels'
import { canManageTree, personName } from '../../components/tetiarana/model'
import { Failure, Loading, PersonSearch, TreePin, TreeShell } from '../../components/tetiarana/Shared'

type CreatedAssociationResult = MutationResult & { personne?: TreePerson }
export type FamilyElement = ElementReference
const types: FamilyType[] = ['RAZAMBE', 'TARANAKA', 'SAMPANA']


export function TetiaranaAdmin() {
  const { t } = useLanguage(); const { user } = useAuth(); const [lastCreated, setLastCreated] = useState<CreatedAssociationResult | null>(null); const [params] = useSearchParams(); const [mode, setMode] = useState(params.has('creer') ? 'create' : 'manage'); const [selected, setSelected] = useState(params.get('element') ?? ''); const [filter, setFilter] = useState(''); const [type, setType] = useState(''); const [version, setVersion] = useState(0); const [held, setHeld] = useState(false)
  const load = useCallback(async (signal: AbortSignal) => { const [elements, simulation] = await Promise.all([getElements(), simulateTree([], signal)]); return { elements: elements.data ?? [], plan: simulation.plan } }, [])
  const r = useTreeResource(load, version); const elements = r.data?.elements ?? []; const plan = r.data?.plan ?? []; const current = elements.find(e => e.id === selected); const entry = plan.find(p => p.element_id === selected)
  const rows = elements.filter(e => types.includes(e.type_element?.code as FamilyType) && (!type || e.type_element?.code === type) && e.nom.toLocaleLowerCase().includes(filter.toLocaleLowerCase()))
  const created = useCallback((result: CreatedAssociationResult) => { setLastCreated(result); setVersion(v => v + 1) }, [])
  const parent = current?.parent ? elements.find(e => e.id === current.parent?.id) : undefined
  const canCreate = canManageTree(user?.compte.role) && Boolean(current && (current.type_element?.code === 'RAZAMBE' ? !current.parent : parent?.type_element?.code === (current.type_element?.code === 'TARANAKA' ? 'RAZAMBE' : 'TARANAKA')))
  return <TreeShell title={t('tetiarana.manage')} back visual>
    <div className="tet-admin-tabs"><button disabled={held} aria-pressed={mode === 'manage'} onClick={() => setMode('manage')}><UsersRound size={19} aria-hidden="true" />{t('tetiarana.manage')}</button><button disabled={held} aria-pressed={mode === 'create'} onClick={() => setMode('create')}><CirclePlus size={19} aria-hidden="true" />{t('tetiarana.newElement')}</button></div>
    {lastCreated?.element_id === selected && <p className="tet-success" role="status">{t('tetiarana.personCreatedAssociated')} {personName(lastCreated.personne)}</p>}
    {r.loading ? <Loading /> : r.error ? <Failure error={r.error} retry={() => setVersion(v => v + 1)} /> : mode === 'create'
      ? <CreateFamilyForm key={`${version}:${mode}`} elements={elements} plan={plan} initialType={params.get('creer')} initialParent={params.get('parent') ?? ''} onHeld={setHeld} />
      : <div className="tet-admin-grid">
        <aside className="tet-panel tet-filter-panel">
          <h2><Filter size={20} aria-hidden="true" />{t('tetiarana.filter')}</h2>
          <label className="tet-filter-search"><span className="sr-only">{t('tetiarana.filter')}</span><Search size={18} aria-hidden="true" /><input placeholder={t('tetiarana.search')} value={filter} onChange={e => setFilter(e.target.value)} maxLength={100} /></label>
          <label>{t('tetiarana.type')}<select value={type} onChange={e => setType(e.target.value)}><option value="">RAZAMBE · TARANAKA · SAMPANA</option>{types.map(v => <option key={v}>{v}</option>)}</select></label>
          <div className="tet-element-list">{rows.map(e => <button key={e.id} disabled={held} aria-pressed={e.id === selected} onClick={() => setSelected(e.id)}><strong>{e.nom}</strong><small>{e.type_element?.code} · {t(plan.find(p => p.element_id === e.id)?.personne_id ? 'tetiarana.associated' : 'tetiarana.none')}</small></button>)}</div>
        </aside>
        <div className="tet-association-column">{current && entry ? <AssociationForm key={`${selected}:${version}`} element={current} entry={entry} onHeld={setHeld} canCreate={canCreate} onCreated={created} /> : <p className="tet-notice">{t('tetiarana.selectElement')}</p>}</div>
      </div>}
  </TreeShell>
}

function CreateFamilyForm({ elements, initialType, initialParent, onHeld }: { elements: FamilyElement[]; plan: PlanEntry[]; initialType: string | null; initialParent: string; onHeld: (held: boolean) => void }) {
  const { t } = useLanguage(); const [type, setType] = useState<FamilyType>(types.includes(initialType as FamilyType) ? initialType as FamilyType : 'RAZAMBE'); const [label, setLabel] = useState(''); const [parent, setParent] = useState(initialParent); const [mode, setMode] = useState('CREER'); const [nom, setNom] = useState(''); const [prenom, setPrenom] = useState(''); const [person, setPerson] = useState<TreePerson | null>(null); const [confirmed, setConfirmed] = useState(false); const [pin, setPin] = useState(''); const [invalid, setInvalid] = useState(false)
  const op = useTreeOperation('elements', 'POST'); useEffect(() => { onHeld(op.locked); return () => onHeld(false) }, [op.locked, onHeld])
  const parents = elements.filter(e => e.type_element?.code === (type === 'TARANAKA' ? 'RAZAMBE' : 'TARANAKA'))
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (op.status !== 'uncertain' && (!label.trim() || (type !== 'RAZAMBE' && !parent) || (mode === 'CREER' ? !nom.trim() : !person || !confirmed || pin.length !== 6))) { setInvalid(true); return }
    if (mode !== 'CREER' && pin.length !== 6) { setInvalid(true); return }
    setInvalid(false)
    try { await op.send({ element: { type, nom: label.trim(), ...(type !== 'RAZAMBE' ? { parent_id: parent } : {}) }, personne: mode === 'CREER' ? { mode, nom: nom.trim(), prenom: prenom.trim() || null } : { mode: 'EXISTANTE', id: person?.id, identite_confirmee: true } }, mode !== 'CREER' ? pin : undefined) } finally { setPin('') }
  }
  return <form className="tet-panel tet-form tet-create-form" onSubmit={submit}>
    <header className="tet-form-heading"><span className="tet-section-emblem"><UserPlus size={29} aria-hidden="true" /></span><h2>{t('tetiarana.newElement')}</h2></header>
    <fieldset disabled={op.locked}>
      <div className="tet-two"><label><span>{t('tetiarana.type')}<b className="tet-required" aria-hidden="true"> *</b></span><select value={type} onChange={e => { setType(e.target.value as FamilyType); setParent('') }}>{types.map(v => <option key={v}>{v}</option>)}</select></label><label><span>{t('tetiarana.label')}<b className="tet-required" aria-hidden="true"> *</b></span><input required maxLength={100} value={label} onChange={e => setLabel(e.target.value)} /></label></div>
      {type !== 'RAZAMBE' && <><label><span>{t('tetiarana.parent')}<b className="tet-required" aria-hidden="true"> *</b></span><select required value={parent} onChange={e => setParent(e.target.value)}><option value="">—</option>{parents.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}</select></label><p className="tet-notice">{parents.length ? t('tetiarana.parentHint') : t('tetiarana.noParent')}</p></>}
      <div className="tet-mode"><label><input type="radio" name="person-mode" checked={mode === 'CREER'} onChange={() => { setMode('CREER'); setPin(''); setConfirmed(false) }} />{t('tetiarana.newPerson')}</label><label><input type="radio" name="person-mode" checked={mode !== 'CREER'} onChange={() => { setMode('EXISTANTE'); setPin(''); setConfirmed(false) }} />{t('tetiarana.existingPerson')}</label></div>
      {mode === 'CREER' ? <div className="tet-two"><label><span>{t('tetiarana.lastName')}<b className="tet-required" aria-hidden="true"> *</b></span><input required maxLength={100} value={nom} onChange={e => setNom(e.target.value)} /></label><label>{t('tetiarana.firstName')}<input maxLength={100} value={prenom} onChange={e => setPrenom(e.target.value)} /></label></div> : <><PersonSearch selected={person} onSelect={p => { setPerson(p); setConfirmed(false) }} /><label className="tet-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('tetiarana.identityConfirm')}</label></>}
    </fieldset>
    {mode !== 'CREER' && op.status !== 'done' && <TreePin value={pin} change={setPin} />}
    <OperationState op={op} invalid={invalid} />
    <div className="tet-actions"><button className="tet-primary" disabled={op.status === 'busy' || op.status === 'done'}><Save size={18} aria-hidden="true" />{t(op.status === 'uncertain' ? 'tetiarana.resume' : 'tetiarana.save')}</button>{!op.locked && <Link className="tet-secondary-button" to="/tetiarana">{t('tetiarana.cancel')}</Link>}{op.result && <Link to={`/tetiarana/gestion?element=${op.result.element_id}`} onClick={() => window.location.assign(`/tetiarana/gestion?element=${op.result!.element_id}`)}>{t('tetiarana.manage')}</Link>}</div>
  </form>
}

function AssociationForm({ element, entry, onHeld, canCreate, onCreated }: { element: FamilyElement; entry: PlanEntry; onHeld: (held: boolean) => void; canCreate: boolean; onCreated: (result: CreatedAssociationResult) => void }) {
  const { t } = useLanguage(); const [person, setPerson] = useState<TreePerson | null>(null); const [current, setCurrent] = useState<TreePerson | null>(null); const [reason, setReason] = useState(''); const [confirmed, setConfirmed] = useState(false); const [identity, setIdentity] = useState(false); const [remove, setRemove] = useState(false); const [pin, setPin] = useState(''); const [invalid, setInvalid] = useState(false)
  const [mode, setMode] = useState('EXISTANTE'); const [nom, setNom] = useState(''); const [prenom, setPrenom] = useState(''); const notified = useRef<string | null>(null)
  const creating = mode === 'CREER' && !remove
  const op = useTreeOperation(`elements/${element.id}/${remove ? 'retrait' : creating ? 'personne' : 'association'}`, remove || creating ? 'POST' : 'PUT')
  useEffect(() => { if (creating && op.result && notified.current !== op.result.operation_id) { notified.current = op.result.operation_id; onCreated(op.result) } }, [creating, op.result, onCreated])
  const changeMode = (next: string) => { setMode(next); setIdentity(false); setConfirmed(false); setPin(''); setInvalid(false) }
  useEffect(() => { onHeld(op.locked); return () => onHeld(false) }, [op.locked, onHeld])
  useEffect(() => { if (!entry.personne_id) return; const c = new AbortController(); void treePerson(entry.personne_id, c.signal).then(p => { if (!c.signal.aborted) setCurrent(p) }).catch(() => {}); return () => c.abort() }, [entry.personne_id])
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (op.status !== 'uncertain' && (!confirmed || (!remove && (!identity || (creating ? !nom.trim() : !person))) || ((remove || entry.personne_id) && !reason.trim()) || pin.length !== 6)) { setInvalid(true); return }
    if (pin.length !== 6) { setInvalid(true); return }
    setInvalid(false)
    try { await op.send(remove ? { motif: reason.trim() } : creating ? { personne: { nom: nom.trim(), prenom: prenom.trim() || null }, personne_attendue_id: entry.personne_id, identite_confirmee: true, ...(reason.trim() ? { motif: reason.trim() } : {}) } : { personne_id: person?.id, identite_confirmee: true, ...(reason.trim() ? { motif: reason.trim() } : {}) }, pin) } finally { setPin('') }
  }
  return <><form className="tet-panel tet-form tet-association-form" onSubmit={submit}>
    <header className="tet-association-heading"><span className="tet-section-emblem"><Network size={29} aria-hidden="true" /></span><div><h2>{element.nom}</h2><span className="tet-type-badge">{element.type_element?.code}</span></div></header>
    <p><strong>{t('tetiarana.currentPerson')} : </strong>{op.result ? op.result.personne_id === null ? t('tetiarana.none') : personName((op.result as CreatedAssociationResult).personne) || (op.result.personne_id === person?.id ? personName(person) : t('tetiarana.unknown')) : entry.personne_id ? personName(current) || t('tetiarana.unknown') : t('tetiarana.none')}</p>
    <p className="tet-notice"><Info size={17} aria-hidden="true" /><span>{t('tetiarana.consequences')}</span></p>
    <fieldset disabled={op.locked}>
      {entry.personne_id && <label className="tet-check"><input type="checkbox" checked={remove} onChange={e => { setRemove(e.target.checked); changeMode('EXISTANTE') }} />{t('tetiarana.remove')}</label>}
      {!remove && <>
        {canCreate && <div className="tet-mode"><label><input type="radio" name="association-person-mode" checked={!creating} onChange={() => changeMode('EXISTANTE')} />{t('tetiarana.existingPerson')}</label><label><input type="radio" name="association-person-mode" checked={creating} onChange={() => changeMode('CREER')} />{t('tetiarana.newPerson')}</label></div>}
        <div hidden={creating}><PersonSearch selected={person} onSelect={p => { setPerson(p); setIdentity(false) }} onCreate={canCreate ? () => changeMode('CREER') : undefined} /></div>
        {creating && <><h3 className="tet-new-person-heading"><UserPlus size={22} aria-hidden="true" />{t('tetiarana.newPerson')}</h3><div className="tet-two"><label><span>{t('tetiarana.lastName')}<b className="tet-required" aria-hidden="true"> *</b></span><input required maxLength={100} value={nom} onChange={e => setNom(e.target.value)} /></label><label>{t('tetiarana.firstName')}<input maxLength={100} value={prenom} onChange={e => setPrenom(e.target.value)} /></label></div></>}
        <label className="tet-check"><input type="checkbox" checked={identity} onChange={e => setIdentity(e.target.checked)} />{t('tetiarana.identityConfirm')}</label>
      </>}
      <label><span>{t('tetiarana.reason')}{(remove || Boolean(entry.personne_id)) && <b className="tet-required" aria-hidden="true"> *</b>}</span><textarea required={remove || Boolean(entry.personne_id)} maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <label className="tet-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('tetiarana.confirmChange')}</label>
    </fieldset>
    <OperationState op={op} invalid={invalid} />
    <div className="tet-association-submit">{op.status !== 'done' && <TreePin value={pin} change={setPin} />}<button className={remove ? 'tet-danger' : 'tet-primary'} disabled={op.status === 'busy' || op.status === 'done'}><Save size={18} aria-hidden="true" />{t(op.status === 'uncertain' ? 'tetiarana.resume' : remove ? 'tetiarana.remove' : creating ? 'tetiarana.createAndAssociate' : 'tetiarana.save')}</button>{creating && !op.locked && <button type="button" onClick={() => changeMode('EXISTANTE')}>{t('tetiarana.cancel')}</button>}</div>
    {op.result && <p>{t('tetiarana.reloadNeeded')} <button type="button" onClick={() => window.location.reload()}>{t('tetiarana.resimulate')}</button></p>}
  </form><History key={op.result?.operation_id ?? 'before'} elementId={element.id} /></>
}
function OperationState({ op, invalid }: { op: ReturnType<typeof useTreeOperation>; invalid?: boolean }) {
  const { t } = useLanguage()
  return <>{invalid && <p className="tet-error" role="alert">{t('tetiarana.invalid')}</p>}{op.status === 'busy' && <p role="status">{t('tetiarana.busy')}</p>}{op.error ? <Failure error={op.error} /> : null}{op.status === 'uncertain' && <p className="tet-notice" role="alert">{t('tetiarana.uncertain')}</p>}{op.result && <p className="tet-success" role="status">{t('tetiarana.success')}</p>}</>
}
function History({ elementId }: { elementId: string }) {
  const { t, language } = useLanguage(); const [before, setBefore] = useState<string>(); const [trail, setTrail] = useState<(string | undefined)[]>([]); const [version, setVersion] = useState(0)
  const load = useCallback((signal: AbortSignal) => treeHistory(elementId, before, signal), [elementId, before]); const r = useTreeResource(load, version); const show = (p?: { nom: string | null; prenom: string | null } | null) => p ? [p.nom, p.prenom].filter(Boolean).join(' ') || t('tetiarana.unknown') : t('tetiarana.unknown')
  return <section className="tet-panel tet-history-panel"><h2><HistoryIcon size={24} aria-hidden="true" />{t('tetiarana.history')}</h2><p className="tet-muted">{t('tetiarana.currentIdentities')}</p>{r.loading ? <Loading /> : r.error ? <Failure error={r.error} retry={() => setVersion(v => v + 1)} /> : <>{r.data?.map(h => <article className="tet-history" key={h.id}><strong>{t(actionKey(h.action))}</strong><time>{new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'mg-MG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(h.created_at))}</time><p>{t('tetiarana.author')} : {show(h.acteur)}</p><p>{t('tetiarana.before')} : {show(h.ancienne_personne)} → {t('tetiarana.after')} : {show(h.nouvelle_personne)}</p>{h.motif && <p>{h.motif}</p>}</article>)}{!r.data?.length && <p className="tet-notice"><Info size={17} aria-hidden="true" /><span>{t('tetiarana.historyEmpty')}</span></p>}<div className="tet-actions"><button disabled={!trail.length} onClick={() => { setBefore(trail.at(-1)); setTrail(old => old.slice(0, -1)) }}>{t('tetiarana.previous')}</button><button disabled={(r.data?.length ?? 0) < 20} onClick={() => { setTrail(old => [...old, before]); setBefore(r.data?.at(-1)?.id) }}>{t('tetiarana.more')}</button></div></>}</section>
}
