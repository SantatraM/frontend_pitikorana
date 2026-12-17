import { apiClient } from './apiClient'
import type { ApiSuccess } from '../types/api'
import type { VaovaoStatistics, VaovaoStatisticsFilters } from '../types/vaovao'
import type { VaovaoFeature, VaovaoNotification, VaovaoNotificationsList } from '../types/vaovao'
import type { VaovaoComment, VaovaoCommentAction, VaovaoCommentsList } from '../types/vaovao'
import type { VaovaoPublicationFilters, VaovaoPublicationList, VaovaoReasons } from '../types/vaovao'
import type { VaovaoArticle, VaovaoCategory, VaovaoDecision, VaovaoDecisionResult,
  VaovaoFields, VaovaoHistory, VaovaoList, VaovaoMedia, VaovaoPendingList } from '../types/vaovao'

const root = '/api/vaovao'
const articlePath = (id: string) => `${root}/articles/${encodeURIComponent(id)}`
async function data<T>(request: Promise<ApiSuccess<T>>): Promise<T> {
  const response = await request
  if (response.data === undefined) throw new Error('VAOVAO_RESPONSE_INVALID')
  return response.data
}
export const getVaovaoCategories = (lang: string, includeInactive = false) => data(apiClient<ApiSuccess<VaovaoCategory[]>>(`${root}/categories?lang=${encodeURIComponent(lang)}${includeInactive ? '&inclure_inactives=1' : ''}`))
export const getMyVaovao = (page: number, q: string, statut: string, lang: string) => {
  const query = new URLSearchParams({ page: String(page), q, lang })
  if (statut) query.set('statut', statut)
  return data(apiClient<ApiSuccess<VaovaoList>>(`${root}/mes-articles?${query}`))
}
export const getVaovaoArticle = (id: string) => data(apiClient<ApiSuccess<VaovaoArticle>>(articlePath(id)))
export const getVaovaoPublication = (id: string, lang: string) => data(apiClient<ApiSuccess<VaovaoArticle>>(`${root}/publications/${encodeURIComponent(id)}?lang=${encodeURIComponent(lang)}`))
export const recordVaovaoConsultation = (id: string) =>
  apiClient<void>(`${root}/publications/${encodeURIComponent(id)}/consultations`, { method: 'POST', expectedStatus: 204 })
export function getVaovaoStatistics(filters: VaovaoStatisticsFilters, lang: string) {
  const query = new URLSearchParams({ lang })
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value)
  return data(apiClient<ApiSuccess<VaovaoStatistics>>(`${root}/statistiques?${query}`))
}
export const getVaovaoReasons = (id: string, page: number) => data(apiClient<ApiSuccess<VaovaoReasons>>(`${articlePath(id)}/motifs?page=${page}`))
export const getVaovaoFeatured = (lang: string, page = 1) => data(apiClient<ApiSuccess<VaovaoPublicationList>>(`${root}/mise-en-avant?${new URLSearchParams({ lang, page: String(page) })}`))
export const getVaovaoFeature = (id: string) => data(apiClient<ApiSuccess<VaovaoFeature>>(`${root}/admin/articles/${encodeURIComponent(id)}/mise-en-avant`))
export const changeVaovaoFeature = (id: string, revision: number, featureRevision: number, pin: string, dates?: { date_debut: string; date_fin: string }) =>
  data(apiClient<ApiSuccess<VaovaoFeature>>(`${root}/admin/articles/${encodeURIComponent(id)}/mise-en-avant${dates ? '' : '/arret'}`, {
    method: dates ? 'PUT' : 'POST', body: { revision, revision_mise_en_avant: featureRevision, pin, ...dates }, retryAfterRefresh: false,
  }))
export const getVaovaoNotifications = (page: number, unreadOnly: boolean) => data(apiClient<ApiSuccess<VaovaoNotificationsList>>(`${root}/notifications?${new URLSearchParams({ page: String(page), ...(unreadOnly ? { non_lues: '1' } : {}) })}`))
export const readVaovaoNotification = (id: string, revision: number) => data(apiClient<ApiSuccess<VaovaoNotification>>(`${root}/notifications/${encodeURIComponent(id)}/lecture`, { method: 'PATCH', body: { revision } }))
export const getVaovaoComments = (id: string, page: number, moderation = false, etat = '') => {
  const query = new URLSearchParams({ page: String(page) })
  if (moderation && etat) query.set('etat', etat)
  const path = moderation ? `${root}/admin/articles/${encodeURIComponent(id)}` : articlePath(id)
  return data(apiClient<ApiSuccess<VaovaoCommentsList>>(`${path}/commentaires?${query}`))
}
export const createVaovaoComment = (id: string, contenu: string, cle_requete: string) =>
  data(apiClient<ApiSuccess<VaovaoComment>>(`${articlePath(id)}/commentaires`, { method: 'POST', body: { contenu, cle_requete }, retryAfterRefresh: false }))
export const moderateVaovaoComment = (id: string, commentId: string, revision: number, action: VaovaoCommentAction, motif: string) =>
  data(apiClient<ApiSuccess<VaovaoComment>>(`${root}/admin/articles/${encodeURIComponent(id)}/commentaires/${encodeURIComponent(commentId)}`, { method: 'PATCH', body: { revision, action, ...(motif.trim() ? { motif: motif.trim() } : {}) }, retryAfterRefresh: false }))
export const getVaovaoPublications = (page: number, filters: VaovaoPublicationFilters, lang: string, archives = false) => {
  const query = new URLSearchParams({ page: String(page), lang })
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value)
  return data(apiClient<ApiSuccess<VaovaoPublicationList>>(`${root}/${archives ? 'archives' : 'publications'}?${query}`))
}
export const createVaovao = (body: VaovaoFields) => data(apiClient<ApiSuccess<VaovaoArticle>>(`${root}/articles`, { method: 'POST', body }))
export const updateVaovao = (id: string, revision: number, body: VaovaoFields) => data(apiClient<ApiSuccess<VaovaoArticle>>(articlePath(id), { method: 'PATCH', body: { ...body, revision } }))
export const submitVaovao = (id: string, revision: number) => data(apiClient<ApiSuccess<VaovaoArticle>>(`${articlePath(id)}/soumissions`, { method: 'POST', body: { revision } }))
export const deleteVaovao = (id: string, revision: number, pin?: string) => apiClient<void>(articlePath(id), {
  method: 'DELETE', body: { revision, ...(pin === undefined ? {} : { pin }) }, expectedStatus: 204, retryAfterRefresh: false,
})
export const getPendingVaovao = (page: number, q: string, lang: string) => data(apiClient<ApiSuccess<VaovaoPendingList>>(`${root}/admin/articles?${new URLSearchParams({ page: String(page), q, lang })}`))
export const getVaovaoSubmission = (id: string, number: string) => data(apiClient<ApiSuccess<VaovaoArticle>>(`${root}/admin/articles/${encodeURIComponent(id)}/soumissions/${encodeURIComponent(number)}`))
export const getVaovaoHistory = (id: string, page: number) => data(apiClient<ApiSuccess<VaovaoHistory>>(`${root}/admin/articles/${encodeURIComponent(id)}/historique?page=${page}`))
export const decideVaovao = (id: string, number: number, action: VaovaoDecision, revision: number, pin: string, motif: string) =>
  data(apiClient<ApiSuccess<VaovaoDecisionResult>>(`${root}/admin/articles/${encodeURIComponent(id)}/soumissions/${number}/${action}`, {
    method: 'POST', body: { revision, pin, ...(action === 'approbation' ? {} : { motif }) }, retryAfterRefresh: false,
  }))
export function uploadVaovaoMedia(id: string, revision: number, file: File, replaceId?: string) {
  const body = new FormData()
  body.append('revision', String(revision))
  body.append('fichier', file)
  const path = `${articlePath(id)}/medias${replaceId ? `/${encodeURIComponent(replaceId)}` : ''}`
  return data(apiClient<ApiSuccess<{ revision: number; media: VaovaoMedia }>>(path, { method: replaceId ? 'PUT' : 'POST', body }))
}
export const retireVaovaoMedia = (id: string, media: string, revision: number) => data(apiClient<ApiSuccess<{ revision: number; id_media: string }>>(`${articlePath(id)}/medias/${encodeURIComponent(media)}`, { method: 'DELETE', body: { revision } }))
export const updateVaovaoMedia = (id: string, media: string, revision: number, texte_alternatif: string | null) => data(apiClient<ApiSuccess<{ revision: number; media: VaovaoMedia }>>(`${articlePath(id)}/medias/${encodeURIComponent(media)}`, { method: 'PATCH', body: { revision, texte_alternatif } }))
export const downloadVaovaoMedia = (id: string, media: string, number?: number | null) => apiClient<Blob>(`${articlePath(id)}/medias/${encodeURIComponent(media)}${number == null ? '' : `?numero_soumission=${number}`}`, { responseType: 'blob' })
