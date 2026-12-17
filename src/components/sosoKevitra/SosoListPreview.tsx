import {supportCountLabel,contributionCountLabel} from './SosoObservationText'
import {consultationDateTime} from './SosoObservationText'
import { useEffect, useState } from 'react'
import { ArrowRight, CalendarDays, Info, MapPin, MessageCircle, ThumbsUp, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../api/apiClient'
import { getSosoDetail } from '../../api/sosoKevitra'
import { useLanguage } from '../../hooks/useLanguage'
import type { SosoDetail, SosoPublicItem } from '../../types/sosoKevitra'
import { canSupportSuggestion, formatDate, personName } from './SosoKevitraShared'
import { SosoCategoryGlyph, SosoListStatus } from './SosoListVisuals'

interface Props {
  item: SosoPublicItem
  statusLabel: (item: Pick<SosoPublicItem, 'statut' | 'statut_fonctionnel'>) => string
  revision: number
  viewerId?: string
  supportPending: boolean
  onDetail: (detail: SosoDetail, revision: number) => void
  onSupport: (item: SosoPublicItem) => void
}

export function SosoListPreview({ item, statusLabel, revision, viewerId, supportPending, onDetail, onSupport }: Props) {
  const { language, t } = useLanguage()
  const [detail, setDetail] = useState<SosoDetail | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const id = item.id

  useEffect(() => {
    let active = true
    getSosoDetail(id, language).then(response => {
      if (!active) return
      if (!response.data || response.data.id !== id) throw new Error(t('soso.notFound'))
      setDetail(response.data)
      setError('')
      onDetail(response.data, revision)
    }).catch(caught => {
      if (active) setError(caught instanceof ApiError ? caught.message : t('soso.loadError'))
    })
    return () => { active = false }
  }, [id, language, t, onDetail, revision, attempt])

  const detailPath = '/soso-kevitra/' + encodeURIComponent(id)
  const contributionsPath = detailPath + '#soso-contributions'

  return (
    <aside id="soso-list-preview" tabIndex={-1} className="sk-list-preview" aria-label={t('soso.list.preview')} aria-busy={!detail && !error}>
      {error ? (
        <div className="sk-list-state">
          <p role="alert">{error}</p>
          <button type="button" onClick={() => { setError(''); setAttempt(current => current + 1) }}>{t('soso.list.retry')}</button>
          <Link to={detailPath}>{t('soso.list.fullDetail')}</Link>
        </div>
      ) : !detail ? <p className="sk-list-state" role="status">{t('soso.loading')}</p> : (
        <>
          <header className="sk-preview-header">
            <span className="sk-category-icon" data-category={detail.categorie_code ?? undefined}
              role="img" aria-label={detail.categorie_code ? t(`soso.suggestionCategories.${detail.categorie_code}`) : t('soso.moduleName')}>
              <SosoCategoryGlyph category={detail.categorie_code} />
            </span>
            <div className="sk-preview-header-copy">
              <div className="sk-preview-heading">
                <h2><Link to={detailPath}>{detail.titre || '—'}</Link></h2>
                <SosoListStatus code={detail.statut_fonctionnel} label={statusLabel(detail)} />
              </div>
              <div className="sk-list-card-meta">
                <span><UserRound size={17} aria-hidden="true" />{t('soso.by')} {personName(detail.auteur)}</span>
                {detail.date_publication && <time dateTime={detail.date_publication}><CalendarDays size={17} aria-hidden="true" />{formatDate(detail.date_publication, language)}</time>}
              </div>
            </div>
          </header>
          {detail.description && <p className="sk-preview-description">{detail.description}</p>}

          <section className="sk-preview-engagement" aria-label={t('soso.community')}>
            <div className="sk-preview-metrics">
              <div className="sk-preview-metric">
                <ThumbsUp size={28} aria-hidden="true" /><strong>{item.nombre_soutiens}</strong>{supportCountLabel(item.nombre_soutiens,language)}
              </div>
              <div className="sk-preview-metric">
                <MessageCircle size={28} aria-hidden="true" /><strong>{item.nombre_contributions ?? detail.nombre_contributions}</strong>{contributionCountLabel(item.nombre_contributions,language)}
              </div>
            </div>
            <div className="sk-preview-actions">
              {canSupportSuggestion(detail, viewerId) && (
                <button type="button" className="sk-preview-support-button" disabled={supportPending} aria-pressed={item.utilisateur_soutient}
                  onClick={() => onSupport({ ...item, consultation_ouverte: detail.consultation_ouverte })}>
                  <ThumbsUp size={22} aria-hidden="true" />{t(item.utilisateur_soutient ? 'soso.removeSupport' : 'soso.support')}
                </button>
              )}
              {detail.consultation_ouverte && <Link to={contributionsPath} state={{ openContribution: true }}>
                <MessageCircle size={22} aria-hidden="true" />{t('soso.list.contribute')}
              </Link>}
            </div>
          </section>

          <section className="sk-preview-contributions">
            <div className="sk-preview-section-heading">
              <h3>{t('soso.list.recentContributions')} ({item.nombre_contributions ?? detail.nombre_contributions})</h3>
              {detail.contributions.length > 0 && <Link to={contributionsPath}>{t('soso.list.viewAll')} →</Link>}
            </div>
            {detail.contributions.length ? (
              <ul>
                {[...detail.contributions].sort((a, b) => b.date_creation.localeCompare(a.date_creation)).slice(0, 3).map(contribution => (
                  <li key={contribution.id}>
                    <span className="sk-preview-person" aria-hidden="true">
                      {[contribution.auteur.prenom, contribution.auteur.nom_usage || contribution.auteur.nom].map(part => part?.[0]).join('').toLocaleUpperCase()}
                    </span>
                    <div>
                      <strong>{personName(contribution.auteur)}</strong>
                      {contribution.etat !== 'VISIBLE' && <small className="sk-preview-contribution-status">{t(contribution.etat === 'MASQUE' ? 'soso.hidden' : 'soso.list.withdrawn')}</small>}
                      {contribution.titre && <p>{contribution.titre}</p>}
                      {contribution.description && <p>{contribution.description}</p>}
                    </div>
                    <time dateTime={contribution.date_creation}>{formatDate(contribution.date_creation, language)}</time>
                  </li>
                ))}
              </ul>
            ) : <p>{t('soso.noContributions')}</p>}
          </section>

          <footer className="sk-preview-summary">
            <h3><Info size={19} aria-hidden="true" />{t('soso.list.about')}</h3>
            {detail.lieu && !detail.lieu_non_defini && <p><MapPin size={17} aria-hidden="true" />{t('soso.location')} · {detail.lieu}</p>}
            {detail.date_fin_consultation && <p><CalendarDays size={17} aria-hidden="true" />{t('soso.endDate')} · <time dateTime={detail.date_fin_consultation}>{consultationDateTime(detail.date_fin_consultation, language)}</time></p>}
            <Link to={detailPath}>{t('soso.list.fullDetail')}<ArrowRight size={16} aria-hidden="true" /></Link>
          </footer>
        </>
      )}
    </aside>
  )
}
