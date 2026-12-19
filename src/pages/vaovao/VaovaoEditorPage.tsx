import { ArrowDown, CircleHelp, Clock3, Eye, FileText, LockKeyhole, Save, Send, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getLangues } from '../../api/adminReferentiels'
import { uploadVaovaoMedia, createVaovao, getVaovaoArticle, getVaovaoCategories, submitVaovao, updateVaovao } from '../../api/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import type { Langue } from '../../types/adminReferentiels'
import type { VaovaoArticle, VaovaoFields } from '../../types/vaovao'
import { VaovaoContentEditor } from '../../components/vaovao/VaovaoContentEditor'
import { VaovaoMediaPanel } from '../../components/vaovao/VaovaoMediaPanel'
import { VaovaoArticleContent, VaovaoConfirmButton, VaovaoFeedback, VaovaoFieldError, VaovaoLoadState, VaovaoShell, VaovaoStatusBadge } from '../../components/vaovao/VaovaoShared'
import { ApiError } from '../../api/apiClient'
import { hasVaovaoFieldChanges, mergeSavedVaovaoFields, simpleText, simpleFields } from '../../components/vaovao/vaovaoSimpleEditor'
import { VaovaoPendingMedia, type PendingFile } from '../../components/vaovao/VaovaoPendingMedia'
import { requiresVaovaoReload, validateVaovaoFile, validateVaovaoForm, vaovaoErrorFields, workingFields } from '../../components/vaovao/vaovaoHelpers'

function Editor({ initial, languages, reload, creation }: { initial: VaovaoArticle | null; languages: Langue[]; reload: () => void; creation: boolean }) {
  const { t, language } = useLanguage()
  const categoryLoader = useCallback(() => getVaovaoCategories(language), [language])
  const categoryResource = useVaovaoResource(categoryLoader)
  const categories = categoryResource.data ?? []
  const navigate = useNavigate()
  const [article, setArticle] = useState(initial)
  const [simple] = useState(() => simpleText(initial?.contenu ?? null) !== null)
  const [fields, setFields] = useState(() => {
    const value = workingFields(initial ?? undefined)
    if (!initial) value.id_langue = languages.find(l => l.code.toLowerCase() === language)?.id ?? null
    return value
  })
  const [baseline, setBaseline] = useState(fields)
  function updateFields(patch: Partial<VaovaoFields>) {
    setFields(current => ({ ...current, ...patch }))
  }
  const [pending, setPending] = useState<PendingFile[]>([])
  const savedArticle = useRef(initial)
  const [uncertain, setUncertain] = useState(false)
  const [selectionError, setSelectionError] = useState<string | null>(null)
  function selectFiles(files: File[], kind?: string) {
    setSelectionError(null)
    if (files.some(file => kind === 'image' ? !file.type.startsWith('image/') : kind === 'pdf' ? file.type !== 'application/pdf' : false)) { setSelectionError(t('vaovao.evolution.invalidFormat')); return }
    const fresh = files.filter(file => !pending.some(p => p.file.name === file.name && p.file.size === file.size && p.file.lastModified === file.lastModified))
    if ((article?.medias.length ?? 0) + pending.filter(p => p.state !== 'done').length + fresh.length > 10) { setSelectionError(t('vaovao.evolution.tooMany')); return }
    const invalid = fresh.map(file => ({ file, reason: validateVaovaoFile(file) })).find(item => item.reason)
    if (invalid) {
      setSelectionError(t(invalid.reason === 'type' ? 'vaovao.evolution.invalidFormat' : invalid.file.size === 0 ? 'vaovao.evolution.emptyFile' : invalid.file.type === 'application/pdf' ? 'vaovao.evolution.pdfTooLarge' : 'vaovao.evolution.imageTooLarge'))
      return
    }
    setPending(old => [...old, ...fresh.map(file => ({ file, key: crypto.randomUUID(), state: 'pending' as const }))])
  }
  async function flushFiles(saved: VaovaoArticle) {
    let current = saved
    for (const item of pending.filter(p => p.state !== 'done')) {
      setPending(old => old.map(p => p.key === item.key ? { ...p, state: 'uploading' } : p))
      try {
        await uploadVaovaoMedia(current.id, current.revision, item.file)
        setPending(old => old.map(p => p.key === item.key ? { ...p, state: 'done' } : p))
        try { current = await getVaovaoArticle(current.id) } catch (failure) { setUncertain(true); throw failure }
        savedArticle.current = current; setArticle(current)
      } catch (failure) {
        const ambiguous = !(failure instanceof ApiError) || failure.status >= 500 || failure.status === 409
        setPending(old => old.map(p => p.key === item.key && p.state !== 'done' ? { ...p, state: ambiguous ? 'uncertain' : 'error' } : p))
        if (ambiguous) setUncertain(true)
        throw failure
      }
    }
    setPending(old => old.filter(file => file.state !== 'done'))
    return current
  }
  const [error, setError] = useState<unknown>(null)
  const [fieldErrors, setFieldErrors] = useState<string[]>([])
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)
  const [preview, setPreview] = useState(false)
  const mutex = useRef(false)
  const dirty = hasVaovaoFieldChanges(fields, baseline, simple)
  const hasUnsavedChanges = dirty || pending.some(file => file.state !== 'done')

  useEffect(() => {
    if (!hasUnsavedChanges) return
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    const leave = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (anchor && anchor.getAttribute('href') !== window.location.pathname && !window.confirm(t('vaovao.reloadConfirm'))) {
        event.preventDefault(); event.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', unload)
    document.addEventListener('click', leave, true)
    return () => { window.removeEventListener('beforeunload', unload); document.removeEventListener('click', leave, true) }
  }, [hasUnsavedChanges, t])
  function acceptSavedFields(saved: VaovaoArticle, submitted: VaovaoFields) {
    const savedFields = workingFields(saved)
    savedArticle.current = saved
    setArticle(saved)
    setBaseline(savedFields)
    setFields(current => mergeSavedVaovaoFields(current, submitted, savedFields, simple))
  }
  async function save(): Promise<VaovaoArticle> {
    const invalid = validateVaovaoForm(fields, false)
    if (invalid.length) { setFieldErrors(invalid); throw t('vaovao.invalid') }
    const current = savedArticle.current
    if (current && !dirty) return current
    let saved: VaovaoArticle
    try { saved = current ? await updateVaovao(current.id, current.revision, fields) : await createVaovao(fields) }
    catch (failure) { if (!(failure instanceof ApiError) || failure.status >= 500) setUncertain(true); throw failure }
    acceptSavedFields(saved, fields)
    return saved
  }
  async function operation(work: () => Promise<void>): Promise<boolean> {
    if (mutex.current || needsReload || uncertain) return false
    mutex.current = true; setBusy(true); setError(null); setSuccess(''); setFieldErrors([])
    try { await work(); return true } catch (failure) {
      setError(failure)
      const invalid = vaovaoErrorFields(failure)
      if (invalid.length) setFieldErrors(invalid)
      if (typeof failure !== 'string' && requiresVaovaoReload(failure)) setNeedsReload(true)
      return false
    } finally { mutex.current = false; setBusy(false) }
  }
  async function persist() {
    await operation(async () => {
      await flushFiles(await save())
      setSuccess(t('vaovao.saved'))
    })
  }
  async function submit() {
    const invalid = validateVaovaoForm(fields, true)
    if (invalid.length) { setFieldErrors(invalid); setError(t('vaovao.invalid')); setPreview(false); return }
    await operation(async () => {
      const saved = await flushFiles(await save())
      await submitVaovao(saved.id, saved.revision)
      navigate(`/vaovao/${saved.id}`, { replace: true, state: { submitted: true } })
    })
  }
  async function mutate(operationToRun: (id: string, revision: number) => Promise<unknown>) {
    return operation(async () => {
      const saved = await save()
      await operationToRun(saved.id, saved.revision)
      // Replacement may update IDs in the document. Fetch the authoritative
      // copy before allowing another save with a stale reference or revision.
      let refreshed: VaovaoArticle
      try { refreshed = await getVaovaoArticle(saved.id) } catch (failure) {
        setNeedsReload(true)
        throw failure
      }
      acceptSavedFields(refreshed, workingFields(saved))
      setSuccess(t('vaovao.mediaSaved'))
    })
  }
  if (article && !article.actions.modifier) return <><p className="vaovao-notice">{t('vaovao.locked')}</p><Link to={`/vaovao/${article.id}`}>{t('vaovao.open')}</Link></>
  const copyStatus = busy ? t('vaovao.busy')
    : hasUnsavedChanges ? t('vaovao.unsaved')
    : error || uncertain || needsReload ? t('vaovao.ergonomics.saveError')
    : success || (article ? t('vaovao.savedCopy') : '')
  const invalid = (field: string) => fieldErrors.includes(field)
  const previewArticle = { id: article?.id ?? '', ...fields, medias: article?.medias ?? [], numero_soumission: null }
  return <div className="vaovao-reference-columns"><div>
    <VaovaoFeedback error={error}/>
    {uncertain && <p role="alert">{t('vaovao.evolution.uncertainHelp')}</p>}
    {needsReload && !uncertain && <VaovaoConfirmButton message={t('vaovao.reloadConfirm')} onConfirm={reload}>{t('vaovao.reload')}</VaovaoConfirmButton>}
    {copyStatus && <p role="status" className="vaovao-hint vaovao-copy-state">{copyStatus}</p>}
    <VaovaoStatusBadge status={article?.statut ?? 'BROUILLON'}/>
    <div className="vaovao-card vaovao-editor-main">

    <form id="vaovao-editor-form" noValidate onSubmit={(event) => { event.preventDefault(); void persist() }}>
      <fieldset disabled={busy || needsReload || uncertain} className="vaovao-form">
        <p className="vaovao-hint">{t('vaovao.fieldHint')}</p>
        <div className="vaovao-editor-top">
          <label>{t('vaovao.fields.id_categorie')}<select value={fields.id_categorie ?? ''} aria-invalid={invalid('id_categorie')} aria-describedby={invalid('id_categorie') ? 'vao-error-id_categorie' : undefined} onChange={(event) => updateFields({ id_categorie: event.target.value || null })}>
            <option value="">{t('vaovao.optionalCategory')}</option>
            {fields.id_categorie && !categories.some((category) => category.id === fields.id_categorie) && <option value={fields.id_categorie} disabled>{t('vaovao.inactiveCategory')}</option>}
            {categories.map((category) => <option key={category.id} value={category.id}>{category.libelle}</option>)}
          </select><VaovaoFieldError name="id_categorie" errors={fieldErrors}/></label>
          <label>{t('vaovao.fields.titre')}<input value={fields.titre ?? ''} aria-invalid={invalid('titre')} aria-describedby={invalid('titre') ? 'vao-error-titre' : undefined} onChange={(event) => updateFields({ titre: event.target.value })}/><VaovaoFieldError name="titre" errors={fieldErrors}/></label>
        </div>
        {simple ? <label>{t('vaovao.fields.contenu')}<textarea className="vaovao-simple-text" maxLength={60000} value={simpleText(fields.contenu) ?? ''} onChange={event => {
          try {
            const text = event.target.value
            updateFields(text === simpleText(baseline.contenu)
              ? { resume: baseline.resume, contenu: baseline.contenu }
              : simpleFields(text))
            setFieldErrors([])
          }
          catch { setFieldErrors(['contenu']) }
        }}/><VaovaoFieldError name="contenu" errors={fieldErrors}/></label> :
        <label>{t('vaovao.fields.resume')}<textarea value={fields.resume ?? ''} onChange={event => updateFields({ resume: event.target.value })}/></label>}
        <VaovaoLoadState {...categoryResource}/>
        {!categoryResource.loading && !categories.length && <p className="vaovao-notice">{t('vaovao.noCategories')}</p>}
        {!simple && <fieldset className="vaovao-editor-content-field" aria-describedby={invalid('contenu') ? 'vao-error-contenu' : undefined}><legend>{t('vaovao.fields.contenu')}</legend>
          <VaovaoContentEditor value={fields.contenu} onChange={(contenu) => updateFields({ contenu })} media={article?.medias ?? []}/>
          <VaovaoFieldError name="contenu" errors={fieldErrors}/>
        </fieldset>}
        {!simple && <label>{t('vaovao.fields.id_langue')}<select value={fields.id_langue ?? ''} aria-invalid={invalid('id_langue')} aria-describedby={invalid('id_langue') ? 'vao-error-id_langue' : undefined} onChange={(event) => updateFields({ id_langue: event.target.value || null })}>
            <option value="">{t('vaovao.selectLanguage')}</option>{languages.map((language) => <option key={language.id} value={language.id}>{language.nom}</option>)}
          </select><VaovaoFieldError name="id_langue" errors={fieldErrors}/></label>}
      </fieldset>
    </form>
    <VaovaoPendingMedia savedImages={article?.medias.filter(media => media.type_media === 'IMAGE').length ?? 0} images={article && <VaovaoMediaPanel article={article} disabled={busy || needsReload || uncertain} mutate={mutate} kind="IMAGE"/>} documents={article && <VaovaoMediaPanel article={article} disabled={busy || needsReload || uncertain} mutate={mutate} kind="PDF"/>} savedCount={article?.medias.length ?? 0} error={selectionError} files={pending} disabled={busy || needsReload || uncertain} select={selectFiles} remove={key => setPending(old => old.filter(p => p.key !== key))}/>

    <div className="vaovao-actions vaovao-editor-actions"><button disabled={busy || needsReload || uncertain} type="submit" form="vaovao-editor-form">{creation && <Save size={17} aria-hidden="true"/>}{t('vaovao.save')}</button>
      <button className="vaovao-primary" type="button" aria-expanded={preview} disabled={busy || needsReload || uncertain} onClick={() => { if (preview) setPreview(false); else void operation(async () => { await flushFiles(await save()); setPreview(true) }) }}>{creation && <Eye size={17} aria-hidden="true"/>}{t('vaovao.preview')}</button>
      <Link className="vaovao-button" to="/vaovao/mes">{creation && <X size={17} aria-hidden="true"/>}{t('vaovao.reference.cancel')}</Link></div>
    {preview && <section className="vaovao-card vaovao-editor-preview"><h2>{t('vaovao.preview')}</h2>
      <VaovaoArticleContent article={previewArticle}/>
      <div className="vaovao-actions"><button type="button" disabled={busy || needsReload || uncertain} className="vaovao-primary" onClick={() => void submit()}>{creation && <Send size={17} aria-hidden="true"/>}{t('vaovao.submit')}</button>
        <button type="button" onClick={() => setPreview(false)}>{t('vaovao.edit')}</button></div>
    </section>}
  </div></div><aside className="vaovao-rail"><section className="vaovao-card vaovao-workflow">
      <h2>{t('vaovao.reference.workflow')}</h2>
      <div><span className="vaovao-tone BROUILLON"><FileText size={27}/></span><section><h3>{t('vaovao.statuses.BROUILLON')}</h3><p>{t('vaovao.reference.draftHint')}</p></section></div>
      <ArrowDown size={19} className="vaovao-workflow-arrow" aria-hidden="true"/>
      <div><span className="vaovao-tone EN_ATTENTE"><Clock3 size={27}/></span><section><h3>{t('vaovao.statuses.EN_ATTENTE')}</h3><p>{t('vaovao.reference.pendingHint')}</p></section></div>
      <ArrowDown size={19} className="vaovao-workflow-arrow" aria-hidden="true"/>
      <div><span className="vaovao-tone PUBLIE"><FileText size={27}/></span><section><h3>{t('vaovao.statuses.PUBLIE')}</h3><p>{t('vaovao.reference.publishedHint')}</p></section></div>
      <hr/><p><LockKeyhole size={18}/> {t('vaovao.reference.pinRule')}</p>
      <hr/><p><CircleHelp size={18}/> {t('vaovao.reference.help')}</p><p className="vaovao-hint">{t('vaovao.fieldHint')}</p>
    </section></aside></div>
}

function EditorLoader({ id }: { id?: string }) {
  const { t } = useLanguage()
  const loader = useCallback(async () => {
    const [article, languages] = await Promise.all([id ? getVaovaoArticle(id) : Promise.resolve(null), getLangues()])
    return { article, languages: (languages.data ?? []).filter((value) => ['fr', 'mg'].includes(value.code.toLowerCase())) }
  }, [id])
  const resource = useVaovaoResource(loader)
  return <VaovaoShell screen={id ? 'editor-reference' : 'editor-reference vaovao-create-pilot'} title={t(id ? 'vaovao.editTitle' : 'vaovao.createTitle')}
    subtitle={id ? undefined : t('vaovao.reference.editorIntro')}>
    <VaovaoLoadState {...resource}/>
    {!resource.loading && resource.data && !resource.error && <Editor key={resource.data.article?.revision ?? 'new'} initial={resource.data.article} languages={resource.data.languages} creation={!id} reload={() => void resource.reload()}/>}
  </VaovaoShell>
}

export function VaovaoEditorPage() {
  const { id } = useParams()
  const { user } = useAuth()
  return <EditorLoader key={`${id}/${user?.compte.id}/${user?.compte.role}`} id={id}/>
}
