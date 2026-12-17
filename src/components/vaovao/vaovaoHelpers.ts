import { ApiError } from '../../api/apiClient'
import type { Translator } from '../../i18n/types'
import type { VaovaoArticle, VaovaoBlock, VaovaoFields } from '../../types/vaovao'

export const isVaovaoManager = (role?: string) => role === 'ADMIN' || role === 'PASTEUR'
// Visibility only: individual action flags and server authorization still apply.
export function canManageVaovaoArticle(account: { id?: string; role?: string } | null | undefined, authorId?: string | null): boolean {
  if (typeof account?.id !== 'string' || !account.id.trim()) return false
  return isVaovaoManager(account.role) || (typeof authorId === 'string' && !!authorId.trim() && account.id === authorId)
}
export function workingFields(article?: VaovaoArticle): VaovaoFields {
  return { titre: article?.titre ?? '', resume: article?.resume ?? '',
    contenu: article?.contenu ?? { version: 1, blocs: [] },
    id_langue: article?.id_langue ?? null, id_categorie: article?.id_categorie ?? null }
}
export function hasVaovaoContent(blocks: VaovaoBlock[]): boolean {
  return blocks.some((block) => block.type === 'image' || block.type === 'piece_jointe'
    || ('fragments' in block && block.fragments.some((fragment) => fragment.texte.trim()))
    || (block.type === 'liste' && block.elements.some((element) => hasVaovaoContent(element.blocs))))
}
export function validateVaovaoForm(fields: VaovaoFields, submit: boolean): string[] {
  const errors: string[] = []
  if ([...(fields.titre ?? '')].length > 200 || (submit && !fields.titre?.trim())) errors.push('titre')
  if ([...(fields.resume ?? '')].length > 1000 || (submit && !fields.resume?.trim())) errors.push('resume')
  if (submit && !fields.id_langue) errors.push('id_langue')
  if (submit && !fields.id_categorie) errors.push('id_categorie')
  if (submit && (!fields.contenu || !hasVaovaoContent(fields.contenu.blocs))) errors.push('contenu')
  return errors
}
export function vaovaoErrorText(error: unknown, t: Translator): string {
  if (!(error instanceof ApiError)) return t('vaovao.networkError')
  if (error.response?.code === 'VAOVAO_FEATURE_UNAVAILABLE') return t('vaovao.feature.unavailable')
  if (error.response?.code === 'VAOVAO_NOTIFICATIONS_UNAVAILABLE') return t('vaovao.notifications.unavailable')
  if (error.response?.code === 'VAOVAO_FEATURE_CONFLICT' || error.response?.code === 'VAOVAO_NOTIFICATION_CONFLICT') return t('vaovao.engagementConflict')
  if (error.response?.code === 'VAOVAO_COMMENTS_UNAVAILABLE') return t('vaovao.comments.unavailable')
  if (error.response?.code === 'VAOVAO_COMMENTS_CLOSED') return t('vaovao.comments.archiveReadOnly')
  if (error.response?.code === 'VAOVAO_COMMENT_REVISION_CONFLICT') return t('vaovao.comments.conflict')
  if (error.status === 409) return t('vaovao.conflict')
  if (error.response?.code === 'VAOVAO_PIN_UNAVAILABLE') return t('vaovao.pinUnavailable')
  if (error.response?.code === 'VAOVAO_PIN_RATE_LIMITED') return t('vaovao.pinLimited')
  if (error.response?.code === 'VAOVAO_PIN_REQUIRED' || error.response?.code === 'VAOVAO_PIN_INVALID' || error.response?.code === 'VAOVAO_PIN_FORMAT_INVALID') return t('vaovao.pinInvalid')
  if (error.status === 503) return t('vaovao.unavailable')
  if (error.status === 403) return t('vaovao.forbidden')
  if (error.status === 404) return t('vaovao.notFound')
  if (error.status === 401) return t('vaovao.sessionExpired')
  if (error.status === 413) return t('vaovao.fileSize')
  if (error.status === 415) return t('vaovao.fileType')
  return t('vaovao.invalid')
}
export function vaovaoErrorFields(error: unknown): string[] {
  if (!(error instanceof ApiError)) return []
  const fields = (error.response as { fields?: unknown } | undefined)?.fields
  return Array.isArray(fields) ? fields.filter((field): field is string => typeof field === 'string') : []
}
export function requiresVaovaoReload(error: unknown) {
  return !(error instanceof ApiError) || error.status === 409 || error.status >= 500
}
export function safeVaovaoLink(value: string) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined } catch { return undefined }
}
export function validateVaovaoFile(file: File): 'size' | 'type' | null {
  if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) return 'type'
  return file.size > (file.type === 'application/pdf' ? 10000000 : 5000000) || file.size === 0 ? 'size' : null
}
