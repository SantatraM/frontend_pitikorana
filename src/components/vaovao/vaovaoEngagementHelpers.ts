import type { VaovaoNotification } from '../../types/vaovao'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function toVaovaoMadagascarInstant(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || value.slice(0, 10) < '0001-01-01' || value.slice(0, 10) > '9998-12-31') return null
  const date = new Date(`${value}:00+03:00`)
  if (!Number.isFinite(date.getTime()) || new Date(date.getTime() + 10800000).toISOString().slice(0, 16) !== value) return null
  return date.toISOString()
}
export function vaovaoFeatureDateInput(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return ''
  return new Date(Date.parse(value) + 10800000).toISOString().slice(0, 16)
}
export function validVaovaoFeatureRange(start: string, end: string, now = Date.now()) {
  const from = toVaovaoMadagascarInstant(start), to = toVaovaoMadagascarInstant(end)
  return !!from && !!to && Date.parse(from) < Date.parse(to) && now < Date.parse(to)
}
export function vaovaoNotificationLink(notification: VaovaoNotification, manager: boolean) {
  if (!UUID.test(notification.id_article) || !Number.isInteger(notification.numero_soumission) || notification.numero_soumission < 1) return null
  if (notification.type === 'SOUMISSION') return manager ? `/vaovao/admin/${notification.id_article}/soumissions/${notification.numero_soumission}` : null
  return ['PUBLICATION', 'REFUS', 'CORRECTION'].includes(notification.type) ? `/vaovao/${notification.id_article}` : null
}
