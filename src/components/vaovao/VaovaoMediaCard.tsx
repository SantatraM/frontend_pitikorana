import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Ellipsis, FileText, X } from 'lucide-react'
import { mediaSize } from './vaovaoMediaPresentation'
import { useLanguage } from '../../hooks/useLanguage'

export function VaovaoMediaCard({ name, size, image, cover, state, actions, children }: {
  name: string; size: number | string; image?: ReactNode; cover?: boolean; state?: string; actions: ReactNode; children?: ReactNode
}) {
  const { t } = useLanguage()
  const [viewing, setViewing] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  function view() { setViewing(true); dialog.current?.showModal() }
  return <article className={image ? 'vaovao-editor-media-card' : 'vaovao-editor-pdf-row'}>
    {image ? <div className="vaovao-editor-image-frame"><button ref={trigger} type="button" onClick={view} aria-label={`${t('vaovao.ergonomics.viewImage')} · ${name}`}>{image}</button>
      {cover && <span className="vaovao-cover-label">{t('vaovao.ergonomics.cover')}</span>}</div> : <FileText aria-hidden="true"/>}
    <div className="vaovao-file-caption"><strong title={name}>{name}</strong><small>{mediaSize(size)}{state ? ` · ${state}` : ''}</small></div>
    <details className="vaovao-media-menu"><summary aria-label={`${t('vaovao.ergonomics.actions')} · ${name}`}><Ellipsis aria-hidden="true"/></summary>
      <div>{image && <button type="button" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); view() }}>{t('vaovao.ergonomics.viewImage')}</button>}{actions}</div>
    </details>
    {children && <div className="vaovao-media-edit-fields">{children}</div>}
    {image && <dialog ref={dialog} className="vaovao-image-viewer" aria-label={name} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }} onClose={() => { setViewing(false); trigger.current?.focus() }}>
      <button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label={t('vaovao.ergonomics.close')}><X aria-hidden="true"/></button>
      {viewing && image}<p>{name}</p>
    </dialog>}
  </article>
}
