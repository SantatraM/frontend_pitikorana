import type { VaovaoContent } from '../../types/vaovao'
export function simpleText(content: VaovaoContent | null): string | null {
  if (!content) return ''
  if (content.blocs.some(b => b.type !== 'paragraphe' || b.fragments.length !== 1 || !!b.fragments[0].lien || !!b.fragments[0].marques?.length)) return null
  return content.blocs.map(b => b.type === 'paragraphe' ? b.fragments[0].texte : '').join('\n\n')
}
export function simpleFields(text: string) {
  const paragraphs = text.replace(/\r\n?/g, '\n').split(/\n\n/)
  if (paragraphs.length > 200 || text.includes('\0') || text.length > 60000) throw new Error('VAOVAO_INVALID')
  return { resume: Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, 1000).join(''),
    contenu: { version: 1 as const, blocs: paragraphs.map(texte => ({ type: 'paragraphe' as const, fragments: [{ texte }] })) } }
}
