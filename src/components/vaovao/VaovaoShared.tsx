import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Image, FileText, CalendarDays, Clock3 } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { downloadVaovaoMedia, getVaovaoPublication, getVaovaoArticle, getVaovaoSubmission } from '../../api/vaovao'
import type { VaovaoArticle, VaovaoBlock, VaovaoFragment, VaovaoMedia, VaovaoPagination, VaovaoStatus } from '../../types/vaovao'
import { isVaovaoManager, safeVaovaoLink, vaovaoErrorText } from './vaovaoHelpers'
import './Vaovao.css'
import { VAOVAO_STATISTICS_ENABLED } from './vaovaoScope'

type ReadableArticle = Pick<VaovaoArticle, 'id' | 'titre' | 'resume' | 'contenu' | 'medias' | 'numero_soumission'>

export function VaovaoShell({ title, children, screen, subtitle, headingBadge, headerAction }: { title: string; children: ReactNode; screen?: string; subtitle?: string; headingBadge?: ReactNode; headerAction?: ReactNode }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  return <section className={screen ? `vaovao-page vaovao-reference vaovao-${screen}` : 'vaovao-page vaovao-reference vaovao-secondary'}><header className="vaovao-header"><div>{headingBadge ? <div className="vaovao-heading-with-badge"><h1>{title}</h1>{headingBadge}</div> : <h1>{title}</h1>}<p className="vaovao-hint">{subtitle ?? t('vaovao.subtitle')}</p></div>
    {headerAction ?? (!screen && <Link className="vaovao-button vaovao-primary" to="/vaovao/nouveau">{t('vaovao.newArticle')}</Link>)}</header>
    <nav className="vaovao-tabs" aria-label={t('vaovao.moduleName')}>
      <NavLink to="/vaovao" end>{t('vaovao.publications')}</NavLink>
      <NavLink to="/vaovao/archives" end>{t('vaovao.archives')}</NavLink>
      {VAOVAO_STATISTICS_ENABLED && <NavLink to="/vaovao/statistiques" end>{t('vaovao.stats.title')}</NavLink>}
      <NavLink to="/vaovao/mes" end>{t('vaovao.mine')}</NavLink>
      <NavLink to="/vaovao/notifications" end>{t('vaovao.notifications.title')}</NavLink>
      {isVaovaoManager(user?.compte.role) && <NavLink to="/vaovao/admin" end>{t('vaovao.administration')}</NavLink>}
    </nav>{children}</section>
}

export function VaovaoStatusBadge({ status }: { status: VaovaoStatus }) {
  const { t } = useLanguage()
  return <span className={`vaovao-status ${status}`}>{t(`vaovao.statuses.${status}`)}</span>
}

export function VaovaoFeedback({ error, success }: { error?: unknown; success?: string }) {
  const { t } = useLanguage()
  return <>{error != null && <p className="vaovao-error" role="alert">{typeof error === 'string' ? error : vaovaoErrorText(error, t)}</p>}
    {success && <p className="vaovao-success" role="status">{success}</p>}</>
}

export function VaovaoLoadState({ loading, error, reload }: { loading: boolean; error: unknown; reload: () => void }) {
  const { t } = useLanguage()
  return <>{loading && <p className="vaovao-loading" role="status">{t('vaovao.loading')}</p>}
    <VaovaoFeedback error={error}/>{error != null && <button type="button" onClick={reload}>{t('vaovao.retry')}</button>}</>
}

export function VaovaoFieldError({ name, errors }: { name: string; errors: string[] }) {
  const { t } = useLanguage()
  return errors.includes(name) ? <span id={`vao-error-${name}`} className="vaovao-field-error">{t('vaovao.fieldInvalid')}</span> : null
}

export function VaovaoPager({ pagination, onPage, disabled = false }: { pagination: VaovaoPagination; onPage: (page: number) => void; disabled?: boolean }) {
  const { t } = useLanguage()
  return <nav className="vaovao-pagination" aria-label={t('vaovao.page')}>
    <span>{pagination.total} {t('vaovao.total')} · {t('vaovao.page')} {pagination.page} / {Math.max(1, pagination.total_pages)}</span>
    <button type="button" disabled={disabled || pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>{t('vaovao.previous')}</button>
    <button type="button" disabled={disabled || pagination.page >= pagination.total_pages} onClick={() => onPage(pagination.page + 1)}>{t('vaovao.next')}</button>
  </nav>
}

export function VaovaoDate({ value }: { value?: string | null }) {
  const { language } = useLanguage()
  if (!value || Number.isNaN(new Date(value).getTime())) return <span>—</span>
  return <time dateTime={value}>{new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'mg-MG', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Indian/Antananarivo',
  }).format(new Date(value))}</time>
}

export function VaovaoDownload({ articleId, media, number }: { articleId: string; media: VaovaoMedia; number?: number | null }) {
  const { t } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  async function download() {
    setBusy(true); setError(null)
    try {
      const blob = await downloadVaovaoMedia(articleId, media.id, number)
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url; anchor.download = media.nom_fichier
      document.body.append(anchor); anchor.click(); anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (failure) { setError(failure) } finally { setBusy(false) }
  }
  return <><button type="button" onClick={() => void download()} disabled={busy}>{t('vaovao.download')} · {media.nom_fichier}</button><VaovaoFeedback error={error}/></>
}

export function VaovaoProtectedImage({ articleId, media, number }: { articleId: string; media: VaovaoMedia; number?: number | null }) {
  const { t } = useLanguage()
  const [image, setImage] = useState<{ url?: string; error?: boolean }>({})
  useEffect(() => {
    let disposed = false
    let objectUrl: string | undefined
    void downloadVaovaoMedia(articleId, media.id, number).then((blob) => {
      if (disposed) return
      objectUrl = URL.createObjectURL(blob)
      setImage({ url: objectUrl })
    }).catch(() => { if (!disposed) setImage({ error: true }) })
    return () => { disposed = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [articleId, media.id, number])
  return image.url ? <img src={image.url} alt={media.texte_alternatif ?? ''}/> : <p className="vaovao-hint">{image.error ? t('vaovao.mediaError') : t('vaovao.loading')}</p>
}

function Fragments({ fragments }: { fragments: VaovaoFragment[] }) {
  return <>{fragments.map((fragment, index) => {
    let text: ReactNode = fragment.texte
    if (fragment.marques?.includes('gras')) text = <strong>{text}</strong>
    if (fragment.marques?.includes('italique')) text = <em>{text}</em>
    const href = fragment.lien ? safeVaovaoLink(fragment.lien) : undefined
    return <span key={index}>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{text}</a> : text}</span>
  })}</>
}

function ContentBlocks({ blocks, article }: { blocks: VaovaoBlock[]; article: ReadableArticle }) {
  return <>{blocks.map((block, index) => {
    if (block.type === 'liste') {
      const List = block.ordonnee ? 'ol' : 'ul'
      return <List key={index}>{block.elements.map((element, item) => <li key={item}><ContentBlocks blocks={element.blocs} article={article}/></li>)}</List>
    }
    if (block.type === 'image' || block.type === 'piece_jointe') {
      const media = article.medias.find((candidate) => candidate.id.toLowerCase() === block.idMedia.toLowerCase())
      if (!media) return null
      return <figure key={index}>{block.type === 'image'
        ? <VaovaoProtectedImage key={`${media.id}/${article.numero_soumission}`} articleId={article.id} media={media} number={article.numero_soumission}/>
        : <VaovaoDownload articleId={article.id} media={media} number={article.numero_soumission}/>}
      {block.legende && <figcaption>{block.legende}</figcaption>}</figure>
    }
    if (block.type === 'titre') {
      const Heading = block.niveau === 2 ? 'h2' : block.niveau === 3 ? 'h3' : 'h4'
      return <Heading key={index}><Fragments fragments={block.fragments}/></Heading>
    }
    return block.type === 'citation' ? <blockquote key={index}><Fragments fragments={block.fragments}/></blockquote>
      : <p key={index}><Fragments fragments={block.fragments}/></p>
  })}</>
}

export function VaovaoArticleContent({ article, lead }: { article: ReadableArticle; lead?: ReactNode }) {
  const { t } = useLanguage()
  return <article className="vaovao-content"><h2>{article.titre || t('vaovao.newArticle')}</h2>
    {lead}
    {article.resume && <p><strong>{article.resume}</strong></p>}
    {article.contenu?.blocs.length ? <ContentBlocks blocks={article.contenu.blocs} article={article}/> : <p>{t('vaovao.contentEmpty')}</p>}
  </article>
}


type ThumbnailSnapshot = { state: 'loading' | 'none' | 'pdf' | 'error' } | { state: 'image'; url: string; alt: string }
const thumbnailLoading: ThumbnailSnapshot = { state: 'loading' }
const thumbnailError: ThumbnailSnapshot = { state: 'error' }
type ThumbnailEntry = {
  key: string; session: object; account: string; articleId: string; number: number; language: string
  context: 'publication' | 'article' | 'submission'; revision: number
  refs: number; live: boolean; snapshot: ThumbnailSnapshot; listeners: Set<() => void>
}
const thumbnailEntries = new Map<string, ThumbnailEntry>()
const thumbnailQueue: ThumbnailEntry[] = []
const thumbnailLimit = 64
const thumbnailConcurrency = 4
let thumbnailRunning = 0
let thumbnailSession: object | null = null
let thumbnailAccount = ''

function releaseThumbnail(entry: ThumbnailEntry) {
  entry.live = false
  const waiting = thumbnailQueue.indexOf(entry)
  if (waiting >= 0) thumbnailQueue.splice(waiting, 1)
  if (entry.snapshot.state === 'image') URL.revokeObjectURL(entry.snapshot.url)
  entry.snapshot = thumbnailLoading
}
function currentThumbnail(entry: ThumbnailEntry) {
  return entry.live && entry.refs > 0 && thumbnailSession === entry.session
    && thumbnailAccount === entry.account && thumbnailEntries.get(entry.key) === entry
}
function publishThumbnail(entry: ThumbnailEntry, snapshot: ThumbnailSnapshot) {
  if (!currentThumbnail(entry)) return
  entry.snapshot = snapshot
  entry.listeners.forEach(notify => notify())
}
async function loadThumbnail(entry: ThumbnailEntry) {
  try {
    const article = await (entry.context === 'article' ? getVaovaoArticle(entry.articleId) : entry.context === 'submission' ? getVaovaoSubmission(entry.articleId, String(entry.number)) : getVaovaoPublication(entry.articleId, entry.language))
    if (!currentThumbnail(entry)) return
    if (article.id !== entry.articleId || (entry.context !== 'article' && article.source !== 'SOUMISSION')
      || (entry.context === 'publication' && !['PUBLIE', 'ARCHIVE'].includes(article.statut))
      || (entry.revision > 0 && article.revision !== entry.revision)
      || (article.source !== 'COPIE_TRAVAIL' && article.numero_soumission !== entry.number)) {
      publishThumbnail(entry, thumbnailError)
      return
    }
    // The detail API orders immutable submission media by ordre/id.
    const media = article.medias.find(item => item.type_media === 'IMAGE')
    if (!media) {
      publishThumbnail(entry, { state: article.medias.some(item => item.type_media === 'PDF') ? 'pdf' : 'none' })
      return
    }
    const blob = await downloadVaovaoMedia(entry.articleId, media.id, article.numero_soumission)
    if (!currentThumbnail(entry)) return
    publishThumbnail(entry, { state: 'image', url: URL.createObjectURL(blob), alt: media.texte_alternatif ?? '' })
  } catch {
    publishThumbnail(entry, thumbnailError)
  }
}
function pumpThumbnails() {
  while (thumbnailRunning < thumbnailConcurrency && thumbnailQueue.length) {
    const entry = thumbnailQueue.shift()!
    if (!currentThumbnail(entry)) continue
    thumbnailRunning++
    void loadThumbnail(entry).finally(() => { thumbnailRunning--; pumpThumbnails() })
  }
}
function createThumbnailStore(session: object | null, account: string, articleId: string, number: number, language: string, enabled: boolean, context: ThumbnailContext['context'] = 'publication', revision = 0) {
  let entry: ThumbnailEntry | undefined
  let limited = false
  const getSnapshot = (): ThumbnailSnapshot => {
    if (!enabled || !session || thumbnailSession !== session || thumbnailAccount !== account) return thumbnailLoading
    return limited ? thumbnailError : entry?.snapshot ?? thumbnailLoading
  }
  return {
    getSnapshot,
    subscribe(notify: () => void) {
      if (!enabled || !session) return () => {}
      if (thumbnailSession !== session || thumbnailAccount !== account) {
        const previous = [...thumbnailEntries.values()]
        previous.forEach(releaseThumbnail)
        thumbnailEntries.clear()
        thumbnailQueue.length = 0
        thumbnailSession = session
        thumbnailAccount = account
        previous.forEach(item => item.listeners.forEach(listener => listener()))
      }
      const key = JSON.stringify([articleId, number, language, context, revision])
      entry = thumbnailEntries.get(key)
      if (!entry) {
        if (thumbnailEntries.size >= thumbnailLimit || !Number.isSafeInteger(number) || (context !== 'article' && number < 1)) {
          limited = true
          return () => {}
        }
        entry = { key, session, account, articleId, number, language, context: context ?? 'publication', revision, refs: 0, live: true, snapshot: thumbnailLoading, listeners: new Set() }
        thumbnailEntries.set(key, entry)
        thumbnailQueue.push(entry)
      }
      const subscribed = entry
      subscribed.refs++
      subscribed.listeners.add(notify)
      queueMicrotask(pumpThumbnails)
      return () => {
        subscribed.listeners.delete(notify)
        subscribed.refs--
        // StrictMode may immediately resubscribe; share the in-flight request.
        queueMicrotask(() => {
          if (subscribed.refs !== 0) return
          releaseThumbnail(subscribed)
          if (thumbnailEntries.get(key) === subscribed) thumbnailEntries.delete(key)
          if (!thumbnailEntries.size) { thumbnailSession = null; thumbnailAccount = '' }
        })
      }
    },
    failDecode() {
      if (!entry || !currentThumbnail(entry)) return
      if (entry.snapshot.state === 'image') URL.revokeObjectURL(entry.snapshot.url)
      publishThumbnail(entry, thumbnailError)
    },
  }
}
type ThumbnailContext = { id: string; numero_soumission: number; context?: 'publication' | 'article' | 'submission'; revision?: number }
function PublicationThumbnail({ publication, compactWithoutImage }: { publication: ThumbnailContext; compactWithoutImage?: boolean }) {
  const { user } = useAuth()
  const { language, t } = useLanguage()
  const container = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const account = user ? user.compte.id + '/' + user.compte.role + '/' + user.compte.statut : ''
  const store = useMemo(() => createThumbnailStore(user, account, publication.id, publication.numero_soumission, language, near, publication.context, publication.revision),
    [user, account, publication.id, publication.numero_soumission, language, near, publication.context, publication.revision])
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => thumbnailLoading)
  useEffect(() => {
    let disposed = false
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(() => { if (!disposed) setNear(true) })
      return () => { disposed = true }
    }
    const observer = new IntersectionObserver(entries => {
      if (!disposed) setNear(entries.some(entry => entry.isIntersecting))
    }, { rootMargin: '200px 0px' })
    // Keep observing the card when a confirmed image-free frame collapses.
    const frame = container.current
    const target = compactWithoutImage ? frame?.parentElement : frame
    if (target) observer.observe(target)
    return () => { disposed = true; observer.disconnect() }
  }, [compactWithoutImage])
  return <div ref={container} className="vaovao-thumbnail" data-state={snapshot.state}>
    <Image size={21} aria-hidden="true" className="vaovao-thumbnail-measure"/>
    <span aria-hidden="true" className="vaovao-thumbnail-measure">{t('vaovao.reference.unavailable')}</span>
    {snapshot.state === 'image' ? <img src={snapshot.url} alt={snapshot.alt} onError={store.failDecode}/> : <div className="vaovao-thumbnail-state">
      {snapshot.state === 'pdf' ? <FileText size={21} aria-label={t('vaovao.attachment')}/> :
        <Image size={21} aria-label={snapshot.state === 'loading' ? t('vaovao.loading') : t('vaovao.image')}/>}
      {snapshot.state === 'loading' && <span role="status" className="visually-hidden">{t('vaovao.loading')}</span>}
      {snapshot.state === 'error' && <span>{t('vaovao.reference.unavailable')}</span>}
    </div>}
  </div>
}
export function VaovaoThumbnail({ publication, compactWithoutImage }: { publication?: ThumbnailContext; compactWithoutImage?: boolean } = {}) {
  const { t } = useLanguage()
  // Author/review usages without publication context keep their original fallback.
  return publication ? <PublicationThumbnail publication={publication} compactWithoutImage={compactWithoutImage}/> :
    <div className="vaovao-thumbnail"><Image size={21} aria-hidden="true"/><span>{t('vaovao.reference.unavailable')}</span></div>
}

export function VaovaoCategoryPill({ code, label }: { code?: string; label: string }) {
  return <span className="vaovao-category" data-category={code?.toUpperCase()}>{label}</span>
}

export function VaovaoDateLines({ value }: { value: string }) {
  const { language } = useLanguage()
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return <span>—</span>
  const locale = language === 'fr' ? 'fr-FR' : 'mg-MG'
  const timeZone = 'Indian/Antananarivo'
  return <time className="vaovao-date-lines" dateTime={value}>
    <span><CalendarDays size={14} aria-hidden="true"/>{new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone }).format(date)}</span>
    <span><Clock3 size={14} aria-hidden="true"/>{new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(date)}</span>
  </time>
}

export function VaovaoPinInput({ value, onChange, invalid = false }: {
  value: string; onChange: (value: string) => void; invalid?: boolean
}) {
  const { t } = useLanguage()
  return <div className="vaovao-pin-slots">
    <input type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={value}
      aria-label={t('vaovao.fields.pin')} aria-invalid={invalid}
      aria-describedby={invalid ? 'vao-error-pin' : undefined} onChange={event => onChange(event.target.value.replace(/[^0-9]/g, ''))}/>
    {Array.from({ length: 6 }, (_, index) => <span key={index} data-current={index === Math.min(value.length, 5)} aria-hidden="true">{index < value.length ? '•' : ''}</span>)}
  </div>
}

export function VaovaoConfirmButton({ children, message, onConfirm, disabled, className, pinRequired = false }: {
  children: ReactNode; message: string; onConfirm: (pin?: string) => void; disabled?: boolean; className?: string; pinRequired?: boolean
}) {
  const { t } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const title = useId()
  const [pin, setPin] = useState('')

  function open() {
    setPin('')
    dialog.current?.showModal()
    cancel.current?.focus()
  }
  function confirm() {
    if (disabled || (pinRequired && !/^\d{6}$/.test(pin))) return
    const proof = pinRequired ? pin : undefined
    setPin('')
    dialog.current?.close()
    onConfirm(proof)
  }

  return <>
    <button type="button" className={className} disabled={disabled} onClick={open}>{children}</button>
    <dialog ref={dialog} className="vaovao-pin-dialog vaovao-confirm-dialog" aria-labelledby={title} onClose={() => setPin('')} onCancel={() => setPin('')}>
      <p id={title}>{message}</p>
      {pinRequired && <><p>{t('vaovao.fields.pin')}</p><VaovaoPinInput value={pin} onChange={setPin}/></>}
      <div className="vaovao-dialog-actions">
        <button ref={cancel} type="button" onClick={() => dialog.current?.close()}>{t('vaovao.reference.cancel')}</button>
        <button type="button" className={className === 'vaovao-danger' ? 'vaovao-danger' : 'vaovao-primary'}
          disabled={disabled || (pinRequired && !/^\d{6}$/.test(pin))} onClick={confirm}>{t('vaovao.reference.confirm')}</button>
      </div>
    </dialog>
  </>
}
