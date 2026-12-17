import { useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import type { VaovaoBlock, VaovaoContent, VaovaoFragment, VaovaoMedia } from '../../types/vaovao'

function countBlocks(blocks: VaovaoBlock[]): number {
  return blocks.reduce((count, block) => count + 1 + (block.type === 'liste'
    ? block.elements.reduce((sum, item) => sum + countBlocks(item.blocs), 0) : 0), 0)
}

function FragmentEditor({ value, onChange }: { value: VaovaoFragment[]; onChange: (value: VaovaoFragment[]) => void }) {
  const { t } = useLanguage()
  function change(index: number, update: Partial<VaovaoFragment>) {
    onChange(value.map((fragment, position) => position === index ? { ...fragment, ...update } : fragment))
  }
  return <>{value.map((fragment, index) => <div className="vaovao-fragment" key={index}>
    <label>{t('vaovao.fragment')} {index + 1}<textarea value={fragment.texte} onChange={(event) => change(index, { texte: event.target.value })}/></label>
    <div className="vaovao-actions">{(['gras', 'italique'] as const).map((mark) => <label key={mark}>
      <input type="checkbox" checked={fragment.marques?.includes(mark) ?? false} onChange={(event) => change(index, {
        marques: event.target.checked ? [...(fragment.marques ?? []), mark] : fragment.marques?.filter((value) => value !== mark),
      })}/>{t(mark === 'gras' ? 'vaovao.bold' : 'vaovao.italic')}</label>)}
      <button type="button" onClick={() => onChange(value.filter((_, position) => position !== index))}>{t('vaovao.removeFragment')}</button>
    </div>
    <label>{t('vaovao.link')}<input type="url" value={fragment.lien ?? ''} onChange={(event) => change(index, { lien: event.target.value || undefined })}/></label>
  </div>)}<button type="button" onClick={() => onChange([...value, { texte: '' }])}>{t('vaovao.addFragment')}</button></>
}

function BlocksEditor({ blocks, onChange, media, depth, remaining }: {
  blocks: VaovaoBlock[]; onChange: (blocks: VaovaoBlock[]) => void; media: VaovaoMedia[]; depth: number; remaining: number
}) {
  const { t } = useLanguage()
  const [kind, setKind] = useState<VaovaoBlock['type']>('paragraphe')
  const names = { paragraphe: t('vaovao.paragraph'), titre: t('vaovao.heading'), citation: t('vaovao.quote'),
    liste: t('vaovao.list'), image: t('vaovao.image'), piece_jointe: t('vaovao.attachment') }
  function change(index: number, block: VaovaoBlock) { onChange(blocks.map((value, position) => position === index ? block : value)) }
  function move(index: number, target: number) {
    const next = [...blocks]
    const moved = next[index]
    next[index] = next[target]
    next[target] = moved
    onChange(next)
  }
  function add() {
    if (remaining <= 0) return
    let block: VaovaoBlock
    if (kind === 'liste') block = { type: 'liste', ordonnee: false, elements: [] }
    else if (kind === 'image' || kind === 'piece_jointe') {
      const selected = media.find((file) => file.type_media === (kind === 'image' ? 'IMAGE' : 'PDF'))
      if (!selected) return
      block = { type: kind, idMedia: selected.id }
    } else if (kind === 'titre') block = { type: kind, niveau: 2, fragments: [{ texte: '' }] }
    else block = { type: kind, fragments: [{ texte: '' }] }
    onChange([...blocks, block])
  }
  return <>{blocks.map((block, index) => <section className="vaovao-block" key={index} aria-label={`${names[block.type]} ${index + 1}`}>
    <div className="vaovao-block-header"><strong>{names[block.type]} {index + 1}</strong><div className="vaovao-actions">
      <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)}>{t('vaovao.up')}</button>
      <button type="button" disabled={index === blocks.length - 1} onClick={() => move(index, index + 1)}>{t('vaovao.down')}</button>
      <button type="button" onClick={() => onChange(blocks.filter((_, position) => position !== index))}>{t('vaovao.removeBlock')}</button>
    </div></div>
    {block.type === 'liste' ? <>
      <label><span><input type="checkbox" checked={block.ordonnee} onChange={(event) => change(index, { ...block, ordonnee: event.target.checked })}/> {t('vaovao.ordered')}</span></label>
      {block.elements.map((item, position) => <fieldset key={position}><legend>{t('vaovao.listItem')} {position + 1}</legend>
        <BlocksEditor blocks={item.blocs} media={media} depth={depth + 1} remaining={remaining} onChange={(next) => change(index, { ...block, elements: block.elements.map((old, itemIndex) => itemIndex === position ? { blocs: next } : old) })}/>
        <button type="button" onClick={() => change(index, { ...block, elements: block.elements.filter((_, itemIndex) => itemIndex !== position) })}>{t('vaovao.removeBlock')}</button>
      </fieldset>)}
      <button type="button" disabled={remaining <= 0 || depth >= 1} onClick={() => change(index, { ...block, elements: [...block.elements, { blocs: [{ type: 'paragraphe', fragments: [{ texte: '' }] }] }] })}>{t('vaovao.addListItem')}</button>
    </> : block.type === 'image' || block.type === 'piece_jointe' ? <div className="vaovao-form">
      <label>{t('vaovao.chooseMedia')}<select value={block.idMedia} onChange={(event) => change(index, { ...block, idMedia: event.target.value })}>
        {media.filter((file) => file.type_media === (block.type === 'image' ? 'IMAGE' : 'PDF')).map((file) => <option key={file.id} value={file.id}>{file.nom_fichier}</option>)}
      </select></label><label>{t('vaovao.caption')}<input value={block.legende ?? ''} maxLength={1000} onChange={(event) => change(index, { ...block, legende: event.target.value })}/></label>
    </div> : <>{block.type === 'titre' && <label>{t('vaovao.heading')}<select value={block.niveau} onChange={(event) => change(index, { ...block, niveau: Number(event.target.value) as 2 | 3 | 4 })}>
      {[2, 3, 4].map((level) => <option key={level} value={level}>{level}</option>)}</select></label>}
      <FragmentEditor value={block.fragments} onChange={(fragments) => change(index, { ...block, fragments })}/></>}
  </section>)}
    {depth < 2 && <div className="vaovao-actions"><label>{t('vaovao.addBlock')}<select value={kind} onChange={(event) => setKind(event.target.value as VaovaoBlock['type'])}>
      {(Object.keys(names) as VaovaoBlock['type'][]).map((type) => <option key={type} value={type} disabled={
        (type === 'liste' && depth > 0) || ((type === 'image' || type === 'piece_jointe') && !media.some((file) => file.type_media === (type === 'image' ? 'IMAGE' : 'PDF')))
      }>{names[type]}</option>)}
    </select></label><button type="button" disabled={remaining <= 0} onClick={add}>{t('vaovao.addBlock')}</button></div>}
  </>
}

export function VaovaoContentEditor({ value, onChange, media }: { value: VaovaoContent | null; onChange: (content: VaovaoContent) => void; media: VaovaoMedia[] }) {
  const { t } = useLanguage()
  const content = value ?? { version: 1, blocs: [] }
  const remaining = 200 - countBlocks(content.blocs)
  return <div><p className="vaovao-hint">{t('vaovao.editorHint')}</p>
    {remaining <= 0 && <p role="status">{t('vaovao.blockLimit')}</p>}
    <BlocksEditor blocks={content.blocs} media={media} depth={0} remaining={remaining} onChange={(blocs) => onChange({ version: 1, blocs })}/>
  </div>
}
