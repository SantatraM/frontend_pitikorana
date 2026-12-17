import type { SosoMyItem } from '../../types/sosoKevitra'

const antananarivoYear = new Intl.DateTimeFormat('en', { timeZone: 'Indian/Antananarivo', year: 'numeric' })

export function mergePersonalSuggestions(suggestions: SosoMyItem[], drafts: SosoMyItem[]) {
  const items = new Map(drafts.map(item => [item.id, item]))
  for (const item of suggestions) {
    const draft = items.get(item.id)
    items.set(item.id, {
      ...item,
      categorie_code: item.categorie_code === undefined ? draft?.categorie_code ?? null : item.categorie_code,
      date_soumission: item.date_soumission === undefined ? draft?.date_soumission ?? null : item.date_soumission,
    })
  }
  return [...items.values()].sort((a, b) => b.date_modification.localeCompare(a.date_modification))
}

export function personalSuggestionCounts(items: SosoMyItem[], now = new Date()) {
  const year = antananarivoYear.format(now)
  const counts = { sent: 0, pending: 0, accepted: 0, refused: 0 }
  for (const item of items) {
    if (item.date_soumission) {
      const submitted = new Date(item.date_soumission)
      if (Number.isFinite(submitted.getTime()) && antananarivoYear.format(submitted) === year) counts.sent++
    }
    if (item.statut.code === 'EN_ATTENTE_VERIFICATION') counts.pending++
    if (item.statut.code === 'ACCEPTE') counts.accepted++
    if (item.statut.code === 'REFUSE') counts.refused++
  }
  return counts
}

export function personalSuggestionActions(item: SosoMyItem) {
  const draft = item.statut.code === 'BROUILLON'
  const correction = item.statut.code === 'A_CORRIGER'
  return { edit: draft || correction, submit: draft, resubmit: correction, delete: draft }
}

