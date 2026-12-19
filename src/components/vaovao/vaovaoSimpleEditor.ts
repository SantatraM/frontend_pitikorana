import type { VaovaoContent, VaovaoFields } from '../../types/vaovao'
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

// Optional formatting is represented the same way whether loaded or just cleared.
function comparableContent(content: VaovaoContent | null) {
  return JSON.stringify(content?.blocs ?? [], (key, value) => {
    if (key === 'marques') return value?.length ? [...value].sort() : undefined
    if ((key === 'lien' || key === 'legende') && !value) return undefined
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(Object.keys(value).sort().map(name => [name, value[name]]))
    }
    return value
  })
}

function sameContent(left: VaovaoFields, right: VaovaoFields, simple: boolean) {
  if (left.contenu === right.contenu) return true
  if (simple) return simpleText(left.contenu) === simpleText(right.contenu)
  return comparableContent(left.contenu) === comparableContent(right.contenu)
}

export function hasVaovaoFieldChanges(fields: VaovaoFields, baseline: VaovaoFields, simple: boolean) {
  return (fields.titre ?? '') !== (baseline.titre ?? '')
    || fields.id_langue !== baseline.id_langue
    || fields.id_categorie !== baseline.id_categorie
    || (!simple && (fields.resume ?? '') !== (baseline.resume ?? ''))
    || !sameContent(fields, baseline, simple)
}

export function mergeSavedVaovaoFields(current: VaovaoFields, submitted: VaovaoFields, saved: VaovaoFields, simple: boolean): VaovaoFields {
  const contentChanged = !sameContent(current, submitted, simple)
  const summaryChanged = simple ? contentChanged : (current.resume ?? '') !== (submitted.resume ?? '')
  return {
    titre: (current.titre ?? '') !== (submitted.titre ?? '') ? current.titre : saved.titre,
    id_langue: current.id_langue !== submitted.id_langue ? current.id_langue : saved.id_langue,
    id_categorie: current.id_categorie !== submitted.id_categorie ? current.id_categorie : saved.id_categorie,
    resume: summaryChanged ? current.resume : saved.resume,
    contenu: contentChanged ? current.contenu : saved.contenu,
  }
}
