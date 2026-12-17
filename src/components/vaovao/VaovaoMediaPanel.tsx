import { Image, Paperclip } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import { retireVaovaoMedia, updateVaovaoMedia, uploadVaovaoMedia } from '../../api/vaovao'
import type { VaovaoArticle, VaovaoMedia } from '../../types/vaovao'
import { validateVaovaoFile } from './vaovaoHelpers'
import { VaovaoMediaCard } from './VaovaoMediaCard'
import { VaovaoConfirmButton, VaovaoDownload, VaovaoFeedback, VaovaoProtectedImage } from './VaovaoShared'

type Mutation = (operation: (id: string, revision: number) => Promise<unknown>) => Promise<boolean>

function FilePicker({ label, disabled, submit, accept = "image/jpeg,image/png,image/webp,application/pdf", format }: { label: string; disabled: boolean; submit: (file: File) => Promise<boolean>; accept?: string; format?: "image" | "pdf" }) {
  const { t } = useLanguage()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  async function send(event: FormEvent) {
    event.preventDefault(); setError(null)
    const file = input.current?.files?.[0]
    if (!file) { setError(t('vaovao.fileRequired')); return }
    const invalid = validateVaovaoFile(file)
    if (invalid) { setError(t(invalid === 'size' ? 'vaovao.fileSize' : 'vaovao.fileType')); return }
    if (await submit(file)) { if (input.current) input.current.value = '' }
  }
  return <form className={format ? 'vaovao-upload-target' : undefined} onSubmit={(event) => void send(event)}>
    {format === 'image' ? <Image size={24} aria-hidden="true"/> : format === 'pdf' ? <Paperclip size={24} aria-hidden="true"/> : null}
    <label>{label}<input ref={input} type="file" accept={accept} disabled={disabled}/></label>
    {format && <small>{t(format === 'image' ? 'vaovao.reference.imageFormats' : 'vaovao.reference.pdfFormats')}</small>}
    <button type="submit" disabled={disabled}>{label}</button><VaovaoFeedback error={error}/></form>
}

function MediaRow({ article, media, disabled, mutate, cover }: { article: VaovaoArticle; media: VaovaoMedia; disabled: boolean; mutate: Mutation; cover: boolean }) {
  const { t } = useLanguage()
  const [alternative, setAlternative] = useState(media.texte_alternatif ?? '')
  const [editing, setEditing] = useState<'replace' | 'alternative' | null>(null)
  const editable = !disabled && article.actions.modifier
  return <VaovaoMediaCard name={media.nom_fichier} size={media.taille_octets} cover={cover}
    image={media.type_media === 'IMAGE' ? <VaovaoProtectedImage articleId={article.id} media={media}/> : undefined}
    actions={<><VaovaoDownload articleId={article.id} media={media}/>
      <button type="button" disabled={!editable} onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); setEditing('replace') }}>{t('vaovao.replace')}</button>
      {media.type_media === 'IMAGE' && <button type="button" disabled={!editable} onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); setEditing('alternative') }}>{t('vaovao.alternative')}</button>}
      <VaovaoConfirmButton className="vaovao-danger" disabled={!editable} message={t('vaovao.retireConfirm')}
        onConfirm={() => void mutate((id, revision) => retireVaovaoMedia(id, media.id, revision))}>{t('vaovao.retire')}</VaovaoConfirmButton></>}>
    {editing && <fieldset disabled={!editable}>
      {editing === 'alternative' ? <form onSubmit={(event) => { event.preventDefault(); void mutate((id, revision) => updateVaovaoMedia(id, media.id, revision, alternative || null)).then(ok => { if (ok) setEditing(null) }) }}>
        <label>{t('vaovao.alternative')}<input autoFocus value={alternative} maxLength={300} onChange={(event) => setAlternative(event.target.value)}/></label>
        <button type="submit">{t('vaovao.saveAlternative')}</button>
      </form> : <FilePicker label={t('vaovao.replace')} disabled={!editable} submit={(file) => mutate((id, revision) => uploadVaovaoMedia(id, revision, file, media.id))}/>}
      <button type="button" onClick={() => setEditing(null)}>{t('vaovao.reference.cancel')}</button>
    </fieldset>}
  </VaovaoMediaCard>
}

export function VaovaoMediaPanel({ article, disabled, mutate, kind }: { article: VaovaoArticle; disabled: boolean; mutate: Mutation; kind: 'IMAGE' | 'PDF' }) {
  return <>{article.medias.filter(media => media.type_media === kind).map(media => <MediaRow key={`${media.id}/${article.revision}`} article={article} media={media} disabled={disabled} mutate={mutate} cover={media.type_media === 'IMAGE' && article.medias.find(item => item.type_media === 'IMAGE')?.id === media.id}/>)}</>
}
