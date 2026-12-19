import type { JSONContent } from '@tiptap/react'
import type { VaovaoBlock, VaovaoContent, VaovaoFragment } from '../../types/vaovao'

export function editorLink(value: string) {
  if (!/^https?:\/\//i.test(value) || value.length > 2048) return null
  try {
    const url = new URL(value)
    return url.hostname && !url.username && !url.password ? value : null
  } catch {
    return null
  }
}

function textNodes(fragments: VaovaoFragment[]): JSONContent[] {
  return fragments.filter(fragment => fragment.texte).map(fragment => ({
    type: 'text',
    text: fragment.texte,
    marks: [
      ...(fragment.marques?.includes('gras') ? [{ type: 'bold' }] : []),
      ...(fragment.marques?.includes('italique') ? [{ type: 'italic' }] : []),
      ...(fragment.lien ? [{ type: 'link', attrs: { href: fragment.lien } }] : []),
    ],
  }))
}

function emptyParagraph(): JSONContent {
  return { type: 'paragraph', attrs: { adapterFiller: true } }
}

function toBlock(block: VaovaoBlock): JSONContent {
  switch (block.type) {
    case 'image':
    case 'piece_jointe':
      return { type: 'vaovaoMedia', attrs: { kind: block.type, idMedia: block.idMedia, legende: block.legende ?? null } }
    case 'liste':
      return {
        type: block.ordonnee ? 'orderedList' : 'bulletList',
        attrs: { adapterEmptyList: block.elements.length === 0 },
        content: block.elements.length ? block.elements.map(item => ({
          type: 'listItem',
          content: [
            ...(item.blocs[0]?.type === 'paragraphe' ? [] : [emptyParagraph()]),
            ...item.blocs.map(toBlock),
          ],
        })) : [{ type: 'listItem', content: [emptyParagraph()] }],
      }
    case 'paragraphe':
    case 'titre':
    case 'citation':
      return {
        type: block.type === 'paragraphe' ? 'paragraph' : block.type === 'titre' ? 'heading' : 'vaovaoQuote',
        attrs: { sourceFragments: block.fragments, ...(block.type === 'titre' ? { level: block.niveau } : {}) },
        content: textNodes(block.fragments),
      }
  }
}

export function toVaovaoEditor(value: VaovaoContent | null): JSONContent {
  return { type: 'doc', content: value?.blocs.length ? value.blocs.map(toBlock) : [emptyParagraph()] }
}

function fromText(nodes: JSONContent[]): VaovaoFragment[] {
  const result: VaovaoFragment[] = []
  for (const node of nodes) {
    const texte = node.type === 'text' ? node.text ?? '' : node.type === 'hardBreak' ? '\n' : ''
    if (!texte) continue
    const marks = node.marks ?? []
    const marques: NonNullable<VaovaoFragment['marques']> = []
    if (marks.some(mark => mark.type === 'bold')) marques.push('gras')
    if (marks.some(mark => mark.type === 'italic')) marques.push('italique')
    const lien = marks.find(mark => mark.type === 'link')?.attrs?.href
    const previous = result.at(-1)
    if (previous && previous.lien === lien && (previous.marques ?? []).join() === marques.join()) {
      previous.texte += texte
    } else {
      result.push({ texte, ...(marques.length ? { marques } : {}), ...(lien ? { lien } : {}) })
    }
  }
  return result
}

function fromBlocks(nodes: JSONContent[]): VaovaoBlock[] {
  return nodes.flatMap((node): VaovaoBlock[] => {
    const content = node.content ?? []
    if (node.type === 'vaovaoMedia') {
      return [{
        type: node.attrs?.kind === 'piece_jointe' ? 'piece_jointe' : 'image',
        idMedia: node.attrs?.idMedia,
        ...(node.attrs?.legende != null ? { legende: node.attrs.legende } : {}),
      }]
    }
    if (node.type === 'bulletList' || node.type === 'orderedList') {
      const elements = content.map(item => ({ blocs: fromBlocks(item.content ?? []) }))
      return [{
        type: 'liste', ordonnee: node.type === 'orderedList',
        elements: node.attrs?.adapterEmptyList && elements.length === 1 && !elements[0].blocs.length ? [] : elements,
      }]
    }
    const fragments = fromText(content)
    const source = node.attrs?.sourceFragments as VaovaoFragment[] | null | undefined
    const preserved = source && JSON.stringify(fromText(textNodes(source))) === JSON.stringify(fragments) ? source : fragments
    if (node.type === 'paragraph' && node.attrs?.adapterFiller && !preserved.length) return []
    if (node.type === 'heading') return [{ type: 'titre', niveau: node.attrs?.level as 2 | 3 | 4, fragments: preserved }]
    if (node.type === 'vaovaoQuote') return [{ type: 'citation', fragments: preserved }]
    if (node.type === 'paragraph') return [{ type: 'paragraphe', fragments: preserved }]
    throw new Error('Unsupported VAOVAO editor node')
  })
}

export function fromVaovaoEditor(doc: JSONContent): VaovaoContent {
  return { version: 1, blocs: fromBlocks(doc.content ?? []) }
}

// The v1 validator limits nesting, forbids nested formatting arrays in lists,
// and limits the PostgreSQL JSONB representation (including its spacing).
export function fitsVaovaoEditor(value: VaovaoContent) {
  let count = 0
  function valid(blocks: VaovaoBlock[], inList: boolean): boolean {
    return blocks.every(block => {
      if (++count > 200) return false
      if (block.type === 'liste') return !inList && block.elements.every(item => valid(item.blocs, true))
      if ('fragments' in block) return block.fragments.every(fragment =>
        !inList || fragment.marques === undefined)
      return true
    })
  }
  if (!valid(value.blocs, false)) return false
  const json = JSON.stringify(value)
  // JSON.stringify without a replacer is also used for transport. Walk values
  // separately to account for the extra spaces in PostgreSQL output.
  function spaces(item: unknown): number {
    if (!item || typeof item !== 'object') return 0
    const children = Object.values(item)
    return Math.max(0, children.length - 1) + (Array.isArray(item) ? 0 : children.length)
      + children.reduce((sum, child) => sum + spaces(child), 0)
  }
  return new TextEncoder().encode(json).length + spaces(value) <= 262144
}
