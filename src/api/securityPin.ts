import { apiClient } from './apiClient'

export async function getPersonalPinStatus(signal: AbortSignal) {
  const response = await apiClient<{ configured: boolean }>('/api/securite/pin', {
    method: 'GET',
    cache: 'no-store',
    expectedStatus: 200,
    signal,
  })
  if (typeof response?.configured !== 'boolean') throw new Error('Réponse de statut PIN invalide')
  return response.configured
}

export function createPersonalPin(pin: string, password: string, signal: AbortSignal) {
  return apiClient<{ success: true }>('/api/securite/pin', {
    method: 'POST',
    body: { pin, mot_de_passe: password },
    expectedStatus: 201,
    signal,
  })
}
