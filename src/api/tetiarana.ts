import { apiClient, ApiError, AUTH_SESSION_EXPIRED_EVENT } from './apiClient'
import type { ApiSuccess } from '../types/api'
import type { RazambeList, TreeFrontier, Simulation, MutationResult, TreeHistory, TreePerson, RecoveredOperation } from '../types/tetiarana'

const base = '/api/tetiarana'
async function read<T>(path: string, signal?: AbortSignal) {
  const response = await apiClient<ApiSuccess<T>>(path, { signal })
  if (response.data === undefined) throw new Error('TETIARANA_EMPTY_RESPONSE')
  return response.data
}
export const listRazambe = (q: string, page: number, signal?: AbortSignal) => read<RazambeList>(`${base}/razambe?${new URLSearchParams({ q, page: String(page), limit: '20' })}`, signal)
export const treeFrontier = (id: string, parent?: string, after?: string, signal?: AbortSignal) => read<TreeFrontier>(`${base}/razambe/${encodeURIComponent(id)}/arbre?${new URLSearchParams({ limit: '20', ...(parent ? { parent_id: parent } : {}), ...(after ? { apres: after } : {}) })}`, signal)
export async function simulateTree(absences: string[], signal?: AbortSignal) {
  const result = await apiClient<ApiSuccess<Simulation>>(`${base}/admin/initialisation/simulation`, { method: 'POST', body: { absences_confirmees: absences }, signal })
  if (!result.data) throw new Error('TETIARANA_EMPTY_RESPONSE')
  return result.data
}
export const treeHistory = (id: string, before?: string, signal?: AbortSignal) => read<TreeHistory[]>(`${base}/admin/elements/${encodeURIComponent(id)}/historique?${new URLSearchParams({ limit: '20', ...(before ? { avant: before } : {}) })}`, signal)
export async function mutateTree(path: string, method: 'POST' | 'PUT', payload: object, signal?: AbortSignal) {
  try {
    const result = await apiClient<ApiSuccess<MutationResult>>(`${base}/admin/${path}`, { method, body: payload, signal, retryAfterRefresh: false })
    if (!result.data) throw new Error('TETIARANA_EMPTY_RESPONSE')
    return result.data
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT))
    throw error
  }
}
// Reuse the existing bounded, authorized person-search contract, with minimal projection.
export async function searchTreePeople(q: string, signal?: AbortSignal): Promise<TreePerson[]> {
  const data = await read<TreePerson[]>(`/api/demandes-inscription/recherche-personne?q=${encodeURIComponent(q)}`, signal)
  return data.map(({ id, nom, prenom }) => ({ id, nom, prenom }))
}
export async function treePerson(id: string, signal?: AbortSignal): Promise<TreePerson> {
  const p = await read<TreePerson>(`/api/personnes/${encodeURIComponent(id)}`, signal)
  return { id: p.id, nom: p.nom, prenom: p.prenom }
}

export const initializationOperations = (before?: { date: string; id: string }, signal?: AbortSignal) => read<RecoveredOperation[]>(`${base}/admin/initialisation/operations?${new URLSearchParams({ limit: '20', ...(before ? { avant_date: before.date, avant_id: before.id } : {}) })}`, signal)
export const initializationOperation = (id: string, signal?: AbortSignal) => read<RecoveredOperation>(`${base}/admin/initialisation/operations/${encodeURIComponent(id)}`, signal)

export async function reconcileInitialization(id: string) {
  const response = await apiClient<ApiSuccess<RecoveredOperation>>(`${base}/admin/initialisation/operations/${encodeURIComponent(id)}/reconciliation`, { method: 'POST', body: {}, retryAfterRefresh: false })
  if (!response.data) throw new Error('TETIARANA_EMPTY_RESPONSE')
  return response.data
}
export async function recoverInitializationAction(id: string, action: 'reprise' | 'cloture', pin: string) {
  try {
    const response = await apiClient<ApiSuccess<MutationResult | RecoveredOperation>>(`${base}/admin/initialisation/operations/${encodeURIComponent(id)}/${action}`, {
      method: 'POST', retryAfterRefresh: false,
      body: action === 'reprise' ? { pin, confirmation: 'REPRENDRE_TETIARANA', sauvegarde_verifiee: true } : { pin, confirmation: 'CLOTURER_TETIARANA', abandon_confirme: true },
    })
    if (!response.data) throw new Error('TETIARANA_EMPTY_RESPONSE')
    return response.data
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT))
    throw error
  }
}
