import { UserRound } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import type { VaovaoAuthorIdentity } from '../../types/vaovao'

export function VaovaoAuthor({ auteur }: { auteur?: VaovaoAuthorIdentity | null }) {
  const { t } = useLanguage()
  const name = [auteur?.nom, auteur?.prenom].filter((part): part is string => typeof part === 'string').map(part => part.trim()).filter(Boolean).join(' ')
  const label = name || t('vaovao.reading.authorUnavailable')
  return <span className="vaovao-author" aria-label={`${t('vaovao.reading.authorLabel')} : ${label}`}>
    <UserRound size={14} aria-hidden="true"/><span>{label}</span>
  </span>
}
