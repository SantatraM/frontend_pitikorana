import { MessageSquare, Send, UserRound } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { ApiError } from '../../api/apiClient'
import { getVaovaoComments, createVaovaoComment, moderateVaovaoComment } from '../../api/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import type { VaovaoComment, VaovaoCommentAction } from '../../types/vaovao'
import { isVaovaoManager, requiresVaovaoReload } from './vaovaoHelpers'
import { normalizeCommentText, validCommentText, VAOVAO_COMMENT_LIMIT } from './vaovaoCommentsHelpers'
import { VaovaoConfirmButton, VaovaoDate, VaovaoFeedback, VaovaoLoadState, VaovaoPager } from './VaovaoShared'

function CommentCard({ comment, manager, disabled, onModerate }: {
  comment: VaovaoComment; manager: boolean; disabled: boolean
  onModerate: (comment: VaovaoComment, action: VaovaoCommentAction, motif: string) => Promise<boolean>
}) {
  const { t } = useLanguage()
  const [motif, setMotif] = useState('')
  const [invalid, setInvalid] = useState(false)
  async function moderate(action: VaovaoCommentAction) {
    if (motif.trim() && !validCommentText(motif, 1000)) { setInvalid(true); return }
    setInvalid(false)
    if (await onModerate(comment, action, motif)) setMotif('')
  }
  return <article className={`vaovao-comment ${comment.etat === 'MASQUE' ? 'vaovao-comment-hidden' : ''}`}>
    <div className="vaovao-block-header"><strong><UserRound size={16} aria-hidden="true"/>{t(comment.auteur_est_moi ? 'vaovao.comments.you' : 'vaovao.comments.member')}</strong><VaovaoDate value={comment.date_publication}/></div>
    <p className="vaovao-comment-text">{comment.contenu}</p>
    {manager && <p className="vaovao-comment-status" data-state={comment.etat}>{t(`vaovao.comments.states.${comment.etat}`)}</p>}
    {manager && (comment.actions.valider || comment.actions.masquer) && <fieldset disabled={disabled} className="vaovao-form">
      <label>{t('vaovao.comments.optionalReason')}<textarea maxLength={2000} value={motif} aria-invalid={invalid} onChange={(event) => setMotif(event.target.value)}/></label>
      {invalid && <p className="vaovao-field-error" role="alert">{t('vaovao.fieldInvalid')}</p>}
      <div className="vaovao-actions">
        {comment.actions.valider && <button type="button" onClick={() => void moderate('VALIDER')}>{t('vaovao.comments.validate')}</button>}
        {comment.actions.masquer && <VaovaoConfirmButton className="vaovao-danger" disabled={disabled} message={t('vaovao.comments.confirmHide')} onConfirm={() => void moderate('MASQUER')}>{t('vaovao.comments.hide')}</VaovaoConfirmButton>}
      </div>
    </fieldset>}
  </article>
}

function Comments({ id, archived }: { id: string; archived: boolean }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const manager = isVaovaoManager(user?.compte.role)
  const [moderation, setModeration] = useState(false)
  const [state, setState] = useState('A_MODERER')
  const [page, setPage] = useState(1)
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const [closed, setClosed] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [success, setSuccess] = useState('')
  const mutex = useRef(false)
  const requestKey = useRef<string | null>(null)
  const loader = useCallback(() => getVaovaoComments(id, page, manager && moderation, state), [id, page, manager, moderation, state])
  const resource = useVaovaoResource(loader)
  const unavailable = [resource.error, error].some((failure) => failure instanceof ApiError && failure.response?.code === 'VAOVAO_COMMENTS_UNAVAILABLE')
  const disabled = busy || uncertain || unavailable || resource.loading || !!resource.error || !resource.data
  async function reload() {
    if (mutex.current) return
    setError(null); setUncertain(false)
    await resource.reload()
  }
  async function perform(work: () => Promise<void>) {
    if (mutex.current || disabled) return false
    mutex.current = true; setBusy(true); setError(null); setSuccess('')
    try { await work(); return true } catch (failure) {
      setError(failure)
      if (failure instanceof ApiError && failure.response?.code === 'VAOVAO_COMMENTS_CLOSED') setClosed(true)
      if (requiresVaovaoReload(failure)) setUncertain(true)
      return false
    } finally { mutex.current = false; setBusy(false) }
  }
  async function publish() {
    if (archived || closed) return
    if (!validCommentText(text)) { setInvalid(true); return }
    setInvalid(false)
    await perform(async () => {
      requestKey.current ??= crypto.randomUUID()
      await createVaovaoComment(id, normalizeCommentText(text), requestKey.current)
      setText(''); requestKey.current = null; setSuccess(t('vaovao.comments.published'))
      if (page !== 1) setPage(1)
      else await resource.reload()
    })
  }
  async function moderate(comment: VaovaoComment, action: VaovaoCommentAction, motif: string) {
    if (!manager) return false
    return perform(async () => {
      await moderateVaovaoComment(id, comment.id, comment.revision, action, motif)
      setSuccess(t('vaovao.comments.moderated'))
      if (resource.data?.commentaires.length === 1 && page > 1) setPage(page - 1)
      else await resource.reload()
    })
  }
  return <section className="vaovao-card vaovao-comments-panel" aria-label={t('vaovao.comments.title')}>
    <h2><MessageSquare size={19} aria-hidden="true"/>{t('vaovao.comments.title')}{!resource.loading && !resource.error && resource.data && <span className="vaovao-comments-count">{resource.data.pagination.total}</span>}</h2>
    {manager && <div className="vaovao-actions"><button type="button" disabled={busy} aria-pressed={moderation} onClick={() => { setModeration(!moderation); setPage(1); setError(null) }}>{t(moderation ? 'vaovao.comments.readerView' : 'vaovao.comments.moderation')}</button>
      {moderation && <label>{t('vaovao.comments.filter')}<select disabled={busy} value={state} onChange={(event) => { setState(event.target.value); setPage(1) }}>
        <option value="">{t('vaovao.comments.allStates')}</option>
        {(['A_MODERER', 'VALIDE', 'MASQUE'] as const).map((value) => <option key={value} value={value}>{t(`vaovao.comments.states.${value}`)}</option>)}
      </select></label>}
    </div>}
    <VaovaoLoadState loading={resource.loading} error={resource.error} reload={() => void reload()}/>
    <VaovaoFeedback error={error} success={success}/>
    {uncertain && <><p className="vaovao-notice">{t('vaovao.comments.reloadHint')}</p><button type="button" disabled={busy} onClick={() => void reload()}>{t('vaovao.reload')}</button></>}
    {!resource.loading && !resource.error && resource.data && <>
      {!resource.data.commentaires.length && <p className="vaovao-comments-empty">{t('vaovao.comments.empty')}</p>}
      {resource.data.commentaires.filter((comment) => manager || comment.etat !== 'MASQUE').map((comment) => <CommentCard key={`${comment.id}/${comment.revision}`} comment={comment} manager={manager && moderation} disabled={disabled} onModerate={moderate}/>)}
      {(resource.data.pagination.total_pages > 1 || resource.data.pagination.page > 1) && <VaovaoPager pagination={resource.data.pagination} onPage={setPage} disabled={busy}/>}
    </>}
    {archived || closed ? <p className="vaovao-notice">{t('vaovao.comments.archiveReadOnly')}</p> : <form className="vaovao-form" noValidate onSubmit={(event) => { event.preventDefault(); void publish() }}>
      <p className="vaovao-hint">{t('vaovao.comments.immediateHint')}</p>
      <label>{t('vaovao.comments.write')}<textarea value={text} maxLength={VAOVAO_COMMENT_LIMIT * 2} disabled={busy || uncertain} aria-invalid={invalid} aria-describedby={invalid ? 'vao-comment-error' : 'vao-comment-length'} onChange={(event) => { setText(event.target.value); requestKey.current = null }}/></label>
      <p id="vao-comment-length" className="vaovao-meta">{[...normalizeCommentText(text)].length} / {VAOVAO_COMMENT_LIMIT}</p>
      {invalid && <p id="vao-comment-error" className="vaovao-field-error" role="alert">{t('vaovao.comments.invalid')}</p>}
      <button type="submit" className="vaovao-primary" disabled={disabled}><Send size={16} aria-hidden="true"/>{busy ? t('vaovao.busy') : t('vaovao.comments.publish')}</button>
    </form>}
  </section>
}

export function VaovaoComments({ id, archived }: { id: string; archived: boolean }) {
  const { user } = useAuth()
  return <Comments key={`${id}/${user?.compte.id}/${user?.compte.role}`} id={id} archived={archived}/>
}
