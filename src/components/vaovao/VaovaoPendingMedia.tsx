import { useEffect, useRef } from 'react'
import type { ReactNode, DragEvent } from 'react'
import { VaovaoMediaCard } from './VaovaoMediaCard'
import { Image, Paperclip } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
export type PendingFile = { key: string; file: File; state: 'pending' | 'uploading' | 'done' | 'error' | 'uncertain' }
function Preview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => { const url = URL.createObjectURL(file); if (image.current) image.current.src = url; return () => URL.revokeObjectURL(url) }, [file])
  return <img ref={image} alt="" />
}
export function VaovaoPendingMedia({ files, disabled, select, remove, savedCount = 0, savedImages = 0, error, images, documents }: { images?: ReactNode; documents?: ReactNode; savedImages?: number; savedCount?: number; error?: string | null; files: PendingFile[]; disabled: boolean; select: (files: File[], kind?: string) => void; remove: (key: string) => void }) {
  const { t } = useLanguage()
  const active = files.filter(file => file.state !== 'done')
  const count = savedCount + active.length
  function drop(event: DragEvent, kind: string) {
    event.preventDefault()
    if (!disabled) select(Array.from(event.dataTransfer.files), kind)
  }
  function card(item: PendingFile, index: number, image: boolean) {
    return <VaovaoMediaCard key={item.key} name={item.file.name} size={item.file.size} image={image ? <Preview file={item.file}/> : undefined} cover={image && savedImages === 0 && index === 0} state={t(('vaovao.evolution.' + item.state) as 'vaovao.evolution.pending')} actions={<button type="button" disabled={disabled || item.state === 'uncertain'} onClick={() => remove(item.key)}>{t('vaovao.retire')}</button>}/>
  }
  return <section className="vaovao-pending-media"><header className="vaovao-media-heading"><h2>{t('vaovao.mediaTitle')}</h2><span role="status" aria-label={t('vaovao.evolution.countLabel')}>{count} / 10</span></header><progress max={10} value={count} aria-label={t('vaovao.evolution.countLabel')}/>
    {error && <p className="vaovao-field-error" role="alert">{error}</p>}
    <div className="vaovao-media-targets">{['image', 'pdf'].map(kind => <label key={kind} className="vaovao-drop-target" onDragOver={event => event.preventDefault()} onDrop={event => drop(event, kind)}>{kind === 'image' ? <Image/> : <Paperclip/>}{t(kind === 'image' ? 'vaovao.evolution.addImages' : 'vaovao.ergonomics.addPdf')}
      <input type="file" multiple disabled={disabled} accept={kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'application/pdf'} onChange={e => { select(Array.from(e.target.files ?? []), kind); e.target.value = '' }}/><small className="vaovao-hint">{t(kind === 'image' ? 'vaovao.evolution.imageRules' : 'vaovao.evolution.pdfRules')}</small><small>{t('vaovao.ergonomics.drop')}</small></label>)}</div>
    <aside className="vaovao-notice vaovao-compact-conditions" aria-label={t('vaovao.evolution.conditions')}>
      <strong>{t('vaovao.evolution.conditions')}</strong>
      <ul>{(['totalRule', 'multipleRule', 'coverRule', 'optionalRule', 'draftRule'] as const).map(key => <li key={key}>{t(('vaovao.evolution.' + key) as 'vaovao.evolution.totalRule')}</li>)}</ul>
    </aside>
    <div className="vaovao-editor-image-grid">{images}{active.filter(item => item.file.type.startsWith('image/')).map((item, index) => card(item, index, true))}</div>
    <div className="vaovao-editor-pdf-list">{documents}{active.filter(item => !item.file.type.startsWith('image/')).map((item, index) => card(item, index, false))}</div>
  </section>
}
