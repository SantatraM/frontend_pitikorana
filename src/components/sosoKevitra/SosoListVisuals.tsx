import { BookOpen, CircleCheck, CircleX, Ellipsis, Hourglass, Megaphone, MessageCircle, UsersRound, Wrench } from 'lucide-react'
import type { SosoKevitraStatusCode, SosoSuggestionCategoryCode } from '../../types/sosoKevitra'

const categoryIcons = {
  TETIKASA: BookOpen,
  ASA: Wrench,
  FAMPAHAFANTARANA: Megaphone,
  FANDRAISAN_ANJARA: UsersRound,
  HAFA: Ellipsis,
}

export function SosoCategoryGlyph({ category }: { category: SosoSuggestionCategoryCode | null }) {
  const Icon = category ? categoryIcons[category] : MessageCircle
  return <Icon aria-hidden="true" />
}

export function SosoListStatus({ code, label }: { code: SosoKevitraStatusCode; label: string }) {
  const Icon = code === 'ACCEPTE' ? CircleCheck : code === 'REFUSE' ? CircleX : code === 'EN_CONSULTATION' ? MessageCircle : Hourglass
  return <span className="sk-list-status" data-status={code}><Icon size={15} aria-hidden="true" />{label}</span>
}
