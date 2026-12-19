import { VaovaoAuthor } from './VaovaoAuthor'
import { ChevronLeft, ChevronRight, Download, Expand, FileText, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { downloadVaovaoMedia } from '../../api/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import type { VaovaoArticle, VaovaoMedia } from '../../types/vaovao'
import { VaovaoArticleContent, VaovaoDate } from './VaovaoShared'
import { mediaSize } from './vaovaoMediaPresentation'
import { createPublicationMediaPool, hasGeneratedSummary } from './vaovaoPublicationMedia'
import type { PublicationMediaPool } from './vaovaoPublicationMedia'

function useMedia(pool: PublicationMediaPool, id: string, eager = false) {
  const snapshot = useCallback(() => pool.snapshot(id), [pool, id])
  const state = useSyncExternalStore(pool.subscribe, snapshot, snapshot)
  useEffect(() => { if (eager) void pool.request(id, true).catch(() => {}) }, [pool, id, eager])
  return state
}
function MediaImage({ pool, media, eager = false }: { pool: PublicationMediaPool; media: VaovaoMedia; eager?: boolean }) {
  const { t } = useLanguage()
  const frame = useRef<HTMLSpanElement>(null)
  const state = useMedia(pool, media.id, eager)
  useEffect(() => {
    if (eager || !frame.current) return
    if (!('IntersectionObserver' in window)) { void pool.request(media.id).catch(() => {}); return }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); void pool.request(media.id).catch(() => {}) }
    }, { rootMargin: '120px' })
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [pool, media.id, eager])
  return <span ref={frame} className="vaovao-reader-image">{state.url ? <img src={state.url} alt={media.texte_alternatif ?? ''} onError={() => pool.fail(media.id)}/> :
    <span className="vaovao-hint" role="status">{t(state.state === 'error' ? 'vaovao.mediaError' : 'vaovao.loading')}</span>}</span>
}
function MediaActions({ pool, media, consult = false }: { pool: PublicationMediaPool; media: VaovaoMedia; consult?: boolean }) {
  const { t } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function perform(view: boolean) {
    // Open the inert tab during the user gesture; never navigate it to a remote
    // storage URL, and sever its opener before obtaining the private blob.
    const tab = view ? window.open('about:blank', '_blank') : null
    if (view && !tab) { setError(true); return }
    if (tab) tab.opener = null
    setBusy(true); setError(false)
    try {
      const url = await pool.request(media.id, true)
      if (!pool.isActive()) throw new Error('Obsolete media context')
      if (tab) tab.location.replace(url)
      else { const anchor = document.createElement('a'); anchor.href = url; anchor.download = media.nom_fichier; document.body.append(anchor); anchor.click(); anchor.remove() }
    } catch { tab?.close(); setError(true) } finally { setBusy(false) }
  }
  return <div className="vaovao-reader-media-actions">
    {consult && <button type="button" disabled={busy} onClick={() => void perform(true)}>{t('vaovao.reading.consult')}</button>}
    <button type="button" disabled={busy} onClick={() => void perform(false)}><Download size={16} aria-hidden="true"/>{busy ? t('vaovao.loading') : t('vaovao.download')}</button>
    {error && <span role="alert" className="vaovao-field-error">{t('vaovao.reading.fileError')}</span>}
  </div>
}
function Carousel({ pool, images }: { pool: PublicationMediaPool; images: VaovaoMedia[] }) {
  const { t } = useLanguage()
  const [index, setIndex] = useState(0)
  const [viewing, setViewing] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const media = images[index], multiple = images.length > 1
  const thumbnails = images.slice(0, images.length > 5 ? 4 : 5)
  function move(delta: number) { setIndex(current => (current + delta + images.length) % images.length) }
  function keyboard(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); move(event.key === 'ArrowLeft' ? -1 : 1) }
  }
  function open(button: HTMLElement) { opener.current = button; setViewing(true); dialog.current?.showModal() }
  function arrows(): ReactNode { return multiple && <>
    <button className="vaovao-carousel-previous" type="button" onClick={() => move(-1)} aria-label={t('vaovao.reading.previous')}><ChevronLeft aria-hidden="true"/></button>
    <button className="vaovao-carousel-next" type="button" onClick={() => move(1)} aria-label={t('vaovao.reading.next')}><ChevronRight aria-hidden="true"/></button>
  </> }
  return <section className="vaovao-publication-carousel" aria-label={t('vaovao.reading.carousel')} tabIndex={0} onKeyDown={keyboard}>
    <div className="vaovao-carousel-stage" onPointerDown={event => { if (event.pointerType === 'touch') { touch.current = {x:event.clientX,y:event.clientY}; swiped.current = false } }}
      onPointerUp={event => { const start = touch.current; touch.current = null; if (start && Math.abs(event.clientX-start.x)>40 && Math.abs(event.clientY-start.y)<80) { swiped.current=true; move(event.clientX < start.x ? 1 : -1) } }} onPointerCancel={() => { touch.current=null }}>
      <button className="vaovao-carousel-open" type="button" aria-label={t('vaovao.reading.enlarge')} onClick={event => { if (!swiped.current) open(event.currentTarget); swiped.current=false }}>
        <MediaImage pool={pool} media={media} eager/>
      </button>{arrows()}
    </div>
    <div className="vaovao-carousel-toolbar"><span role="status">{index+1} / {images.length}</span>
      <button type="button" onClick={event => open(event.currentTarget)}><Expand size={16} aria-hidden="true"/>{t('vaovao.reading.enlarge')}</button><MediaActions key={media.id} pool={pool} media={media}/>
    </div>
    {multiple && <div className="vaovao-carousel-thumbnails">
      {thumbnails.map((image, i) => <button key={image.id} type="button" aria-label={t('vaovao.reading.image') + ' ' + (i + 1)} aria-current={i === index ? 'true' : undefined} onClick={() => setIndex(i)}><MediaImage pool={pool} media={image}/></button>)}
      {images.length > 5 && <button type="button" aria-label={t('vaovao.reading.enlarge') + ' · ' + (images.length - 4)} aria-current={index >= 4 ? 'true' : undefined} onClick={event => { if (index < 4) setIndex(4); open(event.currentTarget) }}>+{images.length - 4}</button>}
    </div>}
    <dialog ref={dialog} className="vaovao-reader-viewer" aria-label={t('vaovao.reading.carousel')} onKeyDown={keyboard} onClose={() => { setViewing(false); opener.current?.focus() }}>
      <div className="vaovao-reader-viewer-toolbar"><span role="status">{index+1} / {images.length}</span><MediaActions key={media.id} pool={pool} media={media}/>
        <button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label={t('vaovao.ergonomics.close')}><X aria-hidden="true"/>{t('vaovao.ergonomics.close')}</button></div>
      {viewing && <div className="vaovao-reader-viewer-stage"><MediaImage pool={pool} media={media} eager/>{arrows()}</div>}
    </dialog>
  </section>
}

export function VaovaoPublicationReading({ article }: { article: VaovaoArticle }) {
  const { user } = useAuth()
  const { t } = useLanguage()
  const pool = useMemo(() => createPublicationMediaPool(user ? article.medias.map(media => media.id) : [], id => downloadVaovaoMedia(article.id, id, article.numero_soumission)), [article, user])
  useEffect(() => pool.retain(), [pool])
  const images = article.medias.filter(media => media.type_media === 'IMAGE')
  const documents = article.medias.filter(media => media.type_media === 'PDF')
  return <>
    <VaovaoArticleContent article={hasGeneratedSummary(article) ? {...article, resume: null} : article} lead={<>
      <VaovaoAuthor auteur={article.auteur}/>
      {article.date_publication && <div className="vaovao-detail-meta"><span><VaovaoDate value={article.date_publication}/></span></div>}
      {article.statut === 'ARCHIVE' && article.date_archivage && <div className="vaovao-detail-meta"><span>{t('vaovao.archivedOn')} · <VaovaoDate value={article.date_archivage}/></span></div>}
      {images.length > 0 && <Carousel key={`${article.id}/${article.numero_soumission}`} pool={pool} images={images}/>}
    </>}/>
    {documents.length > 0 && <section className="vaovao-reader-documents"><h2>{t('vaovao.reading.documents')}</h2>
      {documents.map(media => <article key={media.id} className="vaovao-reader-document"><FileText aria-hidden="true"/><div><strong>{media.nom_fichier}</strong><small>{mediaSize(media.taille_octets)}</small></div><MediaActions pool={pool} media={media} consult/></article>)}
    </section>}
  </>
}
