import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ChevronLeft, ChevronRight, CirclePlus, GripVertical, Trash2, Check } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { SosoCategoryGlyph } from './SosoListVisuals'
import { sosoSuggestionCategoryCodes } from '../../types/sosoKevitra'
import type { SosoAction, SosoBudgetLine, SosoDetail, SosoDraftPayload, SosoSuggestionCategoryCode } from '../../types/sosoKevitra'

export type SosoSaveIntent = 'draft' | 'submit'

type Props = { stepped?: boolean; submissionLabel?: string; extraActions?: ReactNode; initial?: Partial<SosoDraftPayload> | SosoDetail; saving: boolean; onSave: (payload: SosoDraftPayload, intent: SosoSaveIntent) => Promise<string | undefined>; onCancel: () => void; photos?: ReactNode; submitLabel: string; labels: Record<string, string> }
const text = (value: string | null | undefined) => value ?? ''
function FormSection({ number, title, children, visible, progress }: { number: string; title: string; children: ReactNode; visible: boolean; progress?: string }) { return <section className="soso-form-section" data-step={number} hidden={!visible}><h2 tabIndex={-1}><span>{number}</span>{title}{progress && <small className="soso-step-count">{progress}</small>}</h2>{children}</section> }
export function SosoKevitraForm({ initial = {}, saving, onSave, onCancel, photos, submitLabel, labels, stepped = false, submissionLabel, extraActions }: Props) {
  const { t,language } = useLanguage()
  const [category, setCategory] = useState<SosoSuggestionCategoryCode | null>(initial.categorie_code ?? null)
  const [values, setValues] = useState(() => ({ titre: text(initial.titre), description: text(initial.description), raison: text(initial.raison), objectif: text(initial.objectif), beneficiaires: text(initial.beneficiaires), lieu: text(initial.lieu), lieu_non_defini: Boolean(initial.lieu_non_defini), details_realisation: text(initial.details_realisation), ressources_necessaires: text(initial.ressources_necessaires), budget_non_defini: Boolean(initial.budget_non_defini), devise: initial.devise || 'MGA', periode_souhaitee: text(initial.periode_souhaitee) }))
  const [actions, setActions] = useState<SosoAction[]>(initial.actions?.length ? initial.actions.map((item, index) => ({ ...item, ordre: index + 1 })) : [{ description: '', ordre: 1 }])
  const [budget, setBudget] = useState<SosoBudgetLine[]>(initial.budget?.length ? initial.budget.map((item, index) => ({ ...item, ordre: index + 1 })) : [])
  const set = (key: keyof typeof values, value: string | boolean) => setValues(current => ({ ...current, [key]: value }))
  const total = useMemo(() => budget.reduce((sum, line) => sum + Number(line.quantite || 0) * Number(line.prix_unitaire_estime || 0), 0), [budget])
  const formRef = useRef<HTMLFormElement>(null)
  const [step, setStep] = useState(1)
  const [visited, setVisited] = useState(1)
  const [focusRequest, setFocusRequest] = useState<{ field?: string } | null>(null)
  const [validationError, setValidationError] = useState('')
  const progressText = stepped ? t('soso.steps.step') + ' ' + step + ' ' + t('soso.steps.of') + ' 6' : undefined
  const steps = [labels.main, labels.why, labels.implementation, t('soso.photos'), labels.actions, labels.budget]
  const openStep = (next: number) => {
    setStep(next)
    setVisited(current => Math.max(current, next))
    setFocusRequest({})
  }
  const focusField = (field: string) => {
    const fieldSteps: Record<string, number> = { categorie_code: 1, titre: 1, description: 1, raison: 2, objectif: 2, photos: 4, actions: 5 }
    const next = fieldSteps[field]
    if (!next) return
    if (stepped) {
      setStep(next)
      setVisited(current => Math.max(current, next))
    }
    setFocusRequest({ field })
  }
  useEffect(() => {
    if (!focusRequest || saving) return
    const form = formRef.current
    const target = focusRequest.field
      ? form?.querySelector<HTMLElement>('[name="' + focusRequest.field + '"]')
      : form?.querySelector<HTMLElement>('[data-step="' + step + '"] h2')
    target?.focus()
    setFocusRequest(null)
  }, [focusRequest, saving, step])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    setValidationError('')
    const intent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'submit' ? 'submit' : 'draft'
    const orderedActions = actions.filter(item => item.description.trim()).map((item, index) => ({
      description: item.description, ordre: index + 1,
    }))
    if (intent === 'submit') {
      const requiredFields = [
        ['categorie_code', category, t('soso.steps.categoryRequired')],
        ['titre', values.titre.trim(), labels.title],
        ['description', values.description.trim(), labels.description],
        ['raison', values.raison.trim(), labels.reason],
        ['objectif', values.objectif.trim(), labels.objective],
        ['actions', orderedActions.length, t('soso.steps.actionRequired')],
      ] as const
      const invalid = requiredFields.find(([, value]) => !value)
      if (invalid) {
        const [field, , label] = invalid
        setValidationError(field === 'categorie_code' || field === 'actions' ? label : t('soso.steps.required') + ' ' + label)
        focusField(field)
        return
      }
    }
    const invalidField = await onSave({
      ...values,
      categorie_code: category,
      actions: orderedActions,
      budget: values.budget_non_defini ? [] : budget.filter(item => item.designation.trim()).map((item, index) => ({
        designation: item.designation, quantite: item.quantite, prix_unitaire_estime: item.prix_unitaire_estime, ordre: index + 1,
      })),
    }, intent)
    if (invalidField) focusField(invalidField)
  }

  return <form ref={formRef} className="soso-form" noValidate onSubmit={event => void submit(event)}>
    {stepped && <>
      <p className="soso-form-step-status" role="status">{t('soso.steps.step')} {step} {t('soso.steps.of')} {steps.length}</p>
      <ol className="soso-form-steps" aria-label={t('soso.steps.navigation')}>
        {steps.map((label, index) => (
          <li key={index} className={index + 1 <= visited && index + 1 !== step ? 'soso-step-passed' : undefined}>
            <button type="button" aria-current={step === index + 1 ? 'step' : undefined} title={index + 1 <= visited && index + 1 !== step ? (language==='fr'?'Étape déjà consultée':'Dingana efa nojerena') : undefined}
              disabled={saving || index + 1 > visited} onClick={() => openStep(index + 1)}>
              <span className="soso-step-number">{index + 1 <= visited && index + 1 !== step ? <Check size={16} aria-hidden="true"/> : index + 1}</span><span className="soso-step-label">{label}</span>
            </button>
          </li>
        ))}
      </ol>
    </>}
    {validationError && <p className="form-error" role="alert">{validationError}</p>}
    <fieldset disabled={saving} className="soso-form-fields">
    <FormSection progress={progressText} visible={!stepped || step === 1} number="1" title={labels.main}><div className="soso-form-grid">
    {stepped ? (
      <fieldset className="sk-mine-categories">
        <legend>{t('soso.suggestionCategory')}</legend>
        <div className="sk-mine-category-options">
          {sosoSuggestionCategoryCodes.map(code => (
            <label key={code} data-category={code} data-selected={category === code}>
              <input type="radio" name="categorie_code" value={code} checked={category === code} onChange={() => setCategory(code)} />
              <SosoCategoryGlyph category={code} />
              <span>{t(`soso.suggestionCategories.${code}`)}</span>
            </label>
          ))}
        </div>
        {category && <button type="button" className="sk-mine-category-clear" onClick={() => setCategory(null)}>{t('soso.mineComposition.clearCategory')}</button>}
      </fieldset>
    ) : <label>{t('soso.suggestionCategory')}
      <select name="categorie_code" value={category ?? ''} onChange={event => setCategory(sosoSuggestionCategoryCodes.find(code => code === event.target.value) ?? null)}>
        <option value="">{t('soso.noSuggestionCategory')}</option>
        {sosoSuggestionCategoryCodes.map(code => <option key={code} value={code}>{t(`soso.suggestionCategories.${code}`)}</option>)}
      </select>
    </label>}
    <label>{labels.title} *<input name="titre" value={values.titre} maxLength={200} onChange={e => set('titre', e.target.value)} /></label><label>{labels.period}<input value={values.periode_souhaitee} onChange={e => set('periode_souhaitee', e.target.value)} /></label><label className="wide">{labels.description} *<textarea name="description" value={values.description} onChange={e => set('description', e.target.value)} /></label></div></FormSection><FormSection progress={progressText} visible={!stepped || step === 2} number="2" title={labels.why}><div className="soso-form-grid"><label className="wide">{labels.reason} *<textarea name="raison" value={values.raison} onChange={e => set('raison', e.target.value)} /></label><label className="wide">{labels.objective} *<textarea name="objectif" value={values.objectif} onChange={e => set('objectif', e.target.value)} /></label></div></FormSection><FormSection progress={progressText} visible={!stepped || step === 3} number="3" title={labels.implementation}><div className="soso-form-grid"><label>{labels.beneficiaries}<input value={values.beneficiaires} onChange={e => set('beneficiaires', e.target.value)} /></label><label>{labels.location}<input disabled={values.lieu_non_defini} value={values.lieu} onChange={e => set('lieu', e.target.value)} /><span className="soso-check"><input type="checkbox" checked={values.lieu_non_defini} onChange={e => set('lieu_non_defini', e.target.checked)} />{labels.locationUnknown}</span></label><label>{labels.realisation}<textarea value={values.details_realisation} onChange={e => set('details_realisation', e.target.value)} /></label><label>{labels.resources}<textarea value={values.ressources_necessaires} onChange={e => set('ressources_necessaires', e.target.value)} /></label></div></FormSection><div hidden={stepped && step !== 4} data-step="4">{photos}</div><FormSection progress={progressText} visible={!stepped || step === 5} number="5" title={labels.actions}><div className="soso-actions-editor">{actions.map((item, index) => <div className="soso-repeat" key={index}><GripVertical aria-hidden="true"/><span>{index + 1}.</span><textarea name="actions" aria-label={labels.actions + " " + (index + 1)} className="soso-repeat-input" rows={2} value={item.description} placeholder={labels.actionPlaceholder} onChange={e => setActions(current => current.map((row, rowIndex) => rowIndex === index ? { ...row, description: e.target.value } : row))} /><button type="button" aria-label={labels.remove} disabled={actions.length === 1} onClick={() => setActions(current => current.filter((_, rowIndex) => rowIndex !== index))}><Trash2 size={16}/></button></div>)}</div><button type="button" className="soso-add-line" onClick={() => setActions(current => [...current, { description: '', ordre: current.length + 1 }])}><CirclePlus size={16}/>{labels.addAction}</button></FormSection><FormSection progress={progressText} visible={!stepped || step === 6} number="6" title={labels.budget}><div className="soso-budget-switch"><label className="soso-check"><input type="checkbox" checked={values.budget_non_defini} onChange={e => set('budget_non_defini', e.target.checked)} />{labels.budgetUnknown}</label><strong>{labels.total}: {total.toLocaleString()} {values.devise}</strong></div>{!values.budget_non_defini && <div className="soso-budget-wrap"><table className="soso-budget-table"><thead><tr><th>{labels.designation}</th><th>{labels.quantity}</th><th>{labels.price}</th><th>{labels.total}</th><th aria-label={labels.remove}/></tr></thead><tbody>{budget.map((line, index) => <tr key={index}><td data-label={labels.designation}><input value={line.designation} onChange={e => setBudget(current => current.map((row, rowIndex) => rowIndex === index ? { ...row, designation: e.target.value } : row))}/></td><td data-label={labels.quantity}><input inputMode="decimal" value={line.quantite} onChange={e => setBudget(current => current.map((row, rowIndex) => rowIndex === index ? { ...row, quantite: e.target.value } : row))}/></td><td data-label={labels.price}><input inputMode="decimal" value={line.prix_unitaire_estime} onChange={e => setBudget(current => current.map((row, rowIndex) => rowIndex === index ? { ...row, prix_unitaire_estime: e.target.value } : row))}/></td><td data-label={labels.total}>{(Number(line.quantite || 0) * Number(line.prix_unitaire_estime || 0)).toLocaleString()} {values.devise}</td><td data-label={labels.remove}><button type="button" aria-label={labels.remove} onClick={() => setBudget(current => current.filter((_, rowIndex) => rowIndex !== index))}><Trash2 size={16}/></button></td></tr>)}</tbody></table><button type="button" className="soso-add-line" onClick={() => setBudget(current => [...current, { designation: '', quantite: '1', prix_unitaire_estime: '0', ordre: current.length + 1 }])}><CirclePlus size={16}/>{labels.addBudget}</button></div>}</FormSection></fieldset>
    <footer className="soso-form-actions">
      <button type="button" disabled={saving} onClick={onCancel}>{labels.cancel}</button>
      {stepped && <>
        <button type="button" disabled={saving || step === 1} className="soso-step-previous" onClick={() => openStep(step - 1)}><ChevronLeft size={16} aria-hidden="true" />{t('soso.steps.previous')}</button>
        {step < steps.length && <button type="button" disabled={saving} className="soso-step-next" onClick={() => openStep(step + 1)}>{t('soso.steps.next')}<ChevronRight size={16} aria-hidden="true" /></button>}
      </>}
      <button type="submit" value="draft" className="primary" disabled={saving}>{saving ? labels.saving : submitLabel}</button>
      {submissionLabel && (!stepped || step === steps.length) && <button type="submit" value="submit" disabled={saving}>{submissionLabel}</button>}
      {extraActions}
    </footer>
  </form>
}
