import {supportCountLabel,contributionCountLabel} from './SosoObservationText'
import { CalendarDays, ChevronRight, MessageCircle, ThumbsUp, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import type { SosoPublicItem } from '../../types/sosoKevitra'
import { personName } from './SosoKevitraShared'
import { SosoCategoryGlyph, SosoListStatus } from './SosoListVisuals'

interface Props {
  item: SosoPublicItem
  language: 'fr' | 'mg'
  statusLabel: string
  selected: boolean
  onSelect: () => void
  canSupport: boolean
  supportPending: boolean
  onSupport: () => void
}

export function SosoListCard({ item, language, statusLabel, selected, onSelect, canSupport, supportPending, onSupport }: Props) {
  const { t } = useLanguage()
  const category = item.categorie_code
  const categoryLabel = category ? t(`soso.suggestionCategories.${category}`) : undefined
  const detailPath = '/soso-kevitra/' + encodeURIComponent(item.id)
  const date = item.date_publication && new Intl.DateTimeFormat(language === 'mg' ? 'mg-MG' : 'fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(item.date_publication))
  const supportLabel = t(item.utilisateur_soutient ? 'soso.removeSupport' : 'soso.support')
  const supportMetric = <><span><ThumbsUp size={23} aria-hidden="true" /><strong>{item.nombre_soutiens}</strong></span><small>{supportCountLabel(item.nombre_soutiens,language)}</small></>
  const contributionMetric = <><span><MessageCircle size={23} aria-hidden="true" /><strong>{item.nombre_contributions}</strong></span><small>{contributionCountLabel(item.nombre_contributions,language)}</small></>

  return (
    <article className="sk-list-card" data-selected={selected} onClick={event => {
      if (event.target instanceof Element && !event.target.closest('a, button')) onSelect()
    }}>
      <button type="button" className="sk-category-icon" data-category={category ?? undefined} title={categoryLabel}
        aria-pressed={selected} aria-label={[t('soso.list.select'), item.titre, categoryLabel].filter(Boolean).join(' · ')} onClick={onSelect}>
        <SosoCategoryGlyph category={category} />
      </button>
      <div className="sk-list-card-copy">
        <div className="sk-list-card-heading">
          <h2><Link to={detailPath}>{item.titre || '—'}</Link></h2>
          <SosoListStatus code={item.statut_fonctionnel} label={statusLabel} />
        </div>
        <p className="sk-list-excerpt">{item.description || item.objectif}</p>
        <div className="sk-list-card-footer">
          <div className="sk-list-card-meta">
            <span><UserRound size={17} aria-hidden="true" />{t('soso.by')} {personName(item.auteur)}</span>
            {date && <time dateTime={item.date_publication ?? undefined}><CalendarDays size={17} aria-hidden="true" />{date}</time>}
          </div>
          <div className="sk-list-counts">
            {canSupport ? (
              <button type="button" className="sk-list-metric sk-list-metric-support" title={supportLabel}
                aria-label={supportLabel + ' · ' + item.nombre_soutiens} disabled={supportPending}
                aria-pressed={item.utilisateur_soutient} onClick={onSupport}>{supportMetric}</button>
            ) : <div className="sk-list-metric sk-list-metric-support">{supportMetric}</div>}
            {item.consultation_ouverte ? (
              <Link className="sk-list-metric" to={detailPath + '#soso-contributions'} state={{ openContribution: true }}
                aria-label={t('soso.list.contribute') + (typeof item.nombre_contributions === 'number' ? ' · ' + item.nombre_contributions : '')}
                title={t('soso.list.contribute')}>
                {typeof item.nombre_contributions === 'number' ? contributionMetric : <MessageCircle size={23} aria-hidden="true" />}
              </Link>
            ) : typeof item.nombre_contributions === 'number' && <div className="sk-list-metric">{contributionMetric}</div>}
          </div>
        </div>
      </div>
      <Link className="sk-list-open" to={detailPath} aria-label={t('soso.open') + ' ' + (item.titre ?? '')}><ChevronRight size={24} aria-hidden="true" /></Link>
    </article>
  )
}
