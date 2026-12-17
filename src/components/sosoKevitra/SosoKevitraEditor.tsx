import { useEffect, useRef, useState } from 'react'
import { Trash2, UploadCloud, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../api/apiClient'
import { createDraft, deleteDraft, deleteSosoPhoto, getSosoDetail, reorderSosoPhotos, submitSoso, updateDraft, uploadSosoPhotos } from '../../api/sosoKevitra'
import { useLanguage } from '../../hooks/useLanguage'
import { useLatestRequest } from '../../hooks/useLatestRequest'
import type { SosoDetail, SosoDraftPayload } from '../../types/sosoKevitra'
import { SosoKevitraForm, type SosoSaveIntent } from './SosoKevitraForm'

interface Props {
  initialId?: string
  stepped?: boolean
  photoError?: boolean
  onCancel: () => void
  onDone: (id: string) => void
  onDelete?: () => void
  onCheckDrafts?: () => void
}

const editable = (detail: SosoDetail) => detail.statut.code === 'BROUILLON' || detail.statut.code === 'A_CORRIGER'
const rejected = (error: unknown) => error instanceof ApiError && [400, 401, 403, 404, 409, 413, 415, 422, 429].includes(error.status)

function invalidSubmissionField(error: unknown) {
  if (!(error instanceof ApiError) || !error.response || !('details' in error.response)) return undefined
  const { details } = error.response
  if (!Array.isArray(details)) return undefined
  const fields = ['categorie_code', 'titre', 'description', 'raison', 'objectif', 'actions']
  return fields.find(field => details.some(detail => detail?.field === field))
}

function PhotoPreview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (image.current) image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={image} alt={file.name} />
}

export function SosoKevitraEditor({ initialId, stepped = false, photoError, onCancel, onDone, onDelete, onCheckDrafts }: Props) {
  const { language, t } = useLanguage()
  const [detail, setDetail] = useState<SosoDetail | null>(null)
  const [loading, setLoading] = useState(Boolean(initialId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [createBlocked, setCreateBlocked] = useState(false)
  const draftId = useRef(initialId)
  const working = useRef(false)
  const createUnconfirmed = useRef(false)
  const submitUnconfirmed = useRef(false)
  const uncertainPhotoIds = useRef<string[] | null>(null)
  const { startRequest, isCurrentRequest } = useLatestRequest()

  useEffect(() => {
    if (!initialId) return
    const request = startRequest()
    getSosoDetail(initialId, language).then(response => {
      if (isCurrentRequest(request)) setDetail(response.data ?? null)
    }).catch(caught => {
      if (isCurrentRequest(request)) setError(caught instanceof ApiError ? caught.message : t('soso.loadError'))
    }).finally(() => {
      if (isCurrentRequest(request)) setLoading(false)
    })
  }, [initialId, language, t, startRequest, isCurrentRequest])

  const run = async (operation: () => Promise<string | undefined>) => {
    if (working.current) return
    working.current = true
    setSaving(true)
    setError('')
    try {
      return await operation()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('soso.actionError'))
      return invalidSubmissionField(caught)
    } finally {
      working.current = false
      setSaving(false)
    }
  }

  const save = (payload: SosoDraftPayload, intent: SosoSaveIntent) => run(async () => {
    if (submitUnconfirmed.current && draftId.current) {
      const current = (await getSosoDetail(draftId.current, language)).data
      if (!current) throw new Error(t('soso.loadError'))
      if (!editable(current)) {
        onDone(current.id)
        return
      }
      submitUnconfirmed.current = false
    }
    if (createUnconfirmed.current && !draftId.current) throw new Error(t('soso.steps.createUnconfirmed'))

    let saved: SosoDetail | undefined
    if (draftId.current) {
      saved = (await updateDraft(draftId.current, payload, language)).data
    } else {
      createUnconfirmed.current = true
      try {
        saved = (await createDraft(payload, language)).data
      } catch (caught) {
        if (rejected(caught)) {
          createUnconfirmed.current = false
          throw caught
        }
      }
      if (!saved?.id) {
        setCreateBlocked(true)
        throw new Error(t('soso.steps.createUnconfirmed'))
      }
      draftId.current = saved.id
      createUnconfirmed.current = false
    }
    if (!saved?.id) throw new Error(t('soso.actionError'))
    setDetail(saved)

    if (files.length) {
      const previous = uncertainPhotoIds.current
      const existing = saved.photos.map(photo => photo.id)
      if (previous && (previous.length !== existing.length || previous.some(id => !existing.includes(id)))) {
        setError(t('soso.steps.photosUnconfirmed'))
        return 'photos'
      }
      try {
        const uploaded = (await uploadSosoPhotos(saved.id, files)).data
        if (!uploaded || uploaded.length !== files.length) throw new Error(t('soso.actionError'))
        setDetail({ ...saved, photos: [...saved.photos, ...uploaded] })
        setFiles([])
        uncertainPhotoIds.current = null
      } catch (caught) {
        uncertainPhotoIds.current = rejected(caught) ? null : existing
        setError(t('soso.steps.photosRetry') + (caught instanceof Error ? ' ' + caught.message : ''))
        return 'photos'
      }
    } else {
      uncertainPhotoIds.current = null
    }

    if (intent === 'submit') {
      submitUnconfirmed.current = true
      try {
        await submitSoso(saved.id, language)
        submitUnconfirmed.current = false
      } catch (caught) {
        if (rejected(caught)) submitUnconfirmed.current = false
        throw caught
      }
    }
    onDone(saved.id)
  })

  const movePhoto = (from: number, to: number) => {
    if (!detail || to < 0 || to >= detail.photos.length) return
    const ids = detail.photos.map(photo => photo.id)
    ;[ids[from], ids[to]] = [ids[to], ids[from]]
    void run(async () => {
      await reorderSosoPhotos(detail.id, ids)
      const current = (await getSosoDetail(detail.id, language)).data
      if (current) setDetail(current)
      return undefined
    })
  }

  const removePhoto = (photoId: string) => {
    if (!detail || !window.confirm(t('soso.deleteConfirm'))) return
    void run(async () => {
      await deleteSosoPhoto(detail.id, photoId)
      setDetail({ ...detail, photos: detail.photos.filter(photo => photo.id !== photoId) })
      return undefined
    })
  }

  if (loading) return <p className="auth-loading" role="status">{t('soso.loading')}</p>
  if (initialId && !detail) return <p className="form-error" role="alert">{error || t('soso.notFound')}</p>
  if (detail && !editable(detail)) return <p className="soso-empty">{t('soso.editUnavailable')}</p>

  const photos = (
    <section className="soso-form-section soso-photo-section">
      <h2 tabIndex={-1}><span>4</span>{t('soso.photos')} <small>({t('soso.steps.optional')})</small>{stepped && <small className="soso-step-count">{t('soso.steps.step')} 4 {t('soso.steps.of')} 6</small>}</h2>
      <label className="soso-photo-drop">
        <UploadCloud size={30} aria-hidden="true" /><strong>{t('soso.selectPhotos')}</strong>
        <small>JPEG, PNG, WebP · {t('soso.steps.photoLimit')}</small>
        <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple onChange={event => {
          const selected = Array.from(event.currentTarget.files ?? [])
          setFiles(current => [...current, ...selected].slice(0, Math.max(0, 10 - (detail?.photos.length ?? 0))))
          event.currentTarget.value = ''
        }} />
      </label>
      {files.length > 0 && <div className="soso-photo-previews">
        {files.map((file, index) => <figure key={file.name + '-' + index}>
          <PhotoPreview file={file} />
          <button type="button" aria-label={t('soso.remove') + ' ' + file.name} onClick={() => setFiles(current => current.filter((_, position) => position !== index))}><X size={15} aria-hidden="true" /></button>
        </figure>)}
      </div>}
      {!!detail?.photos.length && <div className="soso-photo-previews existing">
        {detail.photos.map((photo, index) => <figure key={photo.id}>
          <img src={photo.url_photo} alt="" />
          <figcaption>
            <button type="button" disabled={index === 0} onClick={() => movePhoto(index, index - 1)} aria-label={t('soso.steps.moveUp')}>↑</button>
            <button type="button" disabled={index === detail.photos.length - 1} onClick={() => movePhoto(index, index + 1)} aria-label={t('soso.steps.moveDown')}>↓</button>
            <button type="button" onClick={() => removePhoto(photo.id)} aria-label={t('soso.delete')}><Trash2 size={14} aria-hidden="true" /></button>
          </figcaption>
        </figure>)}
      </div>}
    </section>
  )

  const labels = {
    main: t('soso.steps.general'), why: t('soso.steps.why'), implementation: t('soso.steps.implementation'),
    title: t('soso.fieldTitle'), period: t('soso.period'), description: t('soso.description'), reason: t('soso.reason'),
    objective: t('soso.objective'), beneficiaries: t('soso.beneficiaries'), location: t('soso.location'),
    locationUnknown: t('soso.locationUnknown'), realisation: t('soso.realisation'), resources: t('soso.resources'),
    actions: t('soso.actions'), addAction: t('soso.steps.addAction'), remove: t('soso.remove'),
    actionPlaceholder: t('soso.actionPlaceholder'), budget: t('soso.budget'), addBudget: t('soso.steps.addBudget'),
    budgetUnknown: t('soso.budgetUnknown'), total: t('soso.total'), designation: t('soso.designation'),
    quantity: t('soso.quantity'), price: t('soso.price'), saving: t('soso.saving'), cancel: t('soso.cancel'),
  }

  return <>
    {(error || photoError) && <p className="form-error" role="alert">{error || t('soso.steps.photosRetry')}</p>}
    {createBlocked && (onCheckDrafts
      ? <button type="button" onClick={onCheckDrafts}>{t('soso.steps.checkDrafts')}</button>
      : <Link to="/soso-kevitra/mes" target="_blank" rel="noopener">{t('soso.myTitle')}</Link>)}
    <SosoKevitraForm initial={detail ?? undefined} saving={saving} onSave={save} onCancel={onCancel} stepped={stepped}
      photos={photos} labels={labels} submitLabel={detail ? t('soso.save') : t('soso.createDraft')}
      submissionLabel={stepped || initialId ? t(detail?.statut.code === 'A_CORRIGER' ? 'soso.resubmit' : 'soso.submit') : undefined}
      extraActions={initialId && detail?.statut.code === 'BROUILLON' && onDelete ? (
        <button type="button" className="danger" disabled={saving} onClick={() => {
          if (!window.confirm(t('soso.deleteConfirm'))) return
          void run(async () => { await deleteDraft(initialId); onDelete(); return undefined })
        }}><Trash2 size={16} aria-hidden="true" />{t('soso.delete')}</button>
      ) : undefined}
    />
  </>
}
