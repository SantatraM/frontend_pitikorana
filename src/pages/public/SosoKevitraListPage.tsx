import {awaitingDecision,awaitingLabel} from '../../components/sosoKevitra/SosoObservationText'
import { SosoModuleHeading } from '../../components/sosoKevitra/SosoModuleHeading'
import './SosoKevitraContainer.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChartNoAxesColumn, Layers, List, MessageCircle, Search, SlidersHorizontal, Tag } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { SOSO_OPEN_QUERY } from '../../utils/moduleNavigation'
import { ApiError } from '../../api/apiClient'
import { getSosoPublics, removeSupportSoso, supportSoso } from '../../api/sosoKevitra'
import { SosoListCard } from '../../components/sosoKevitra/SosoListCard'
import { SosoListPreview } from '../../components/sosoKevitra/SosoListPreview'
import { canSupportSuggestion } from '../../components/sosoKevitra/SosoKevitraShared'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useLatestRequest } from '../../hooks/useLatestRequest'
import { sosoSuggestionCategoryCodes } from '../../types/sosoKevitra'
import type { SosoDetail, SosoKevitraStatusCode, SosoPublicItem, SosoSuggestionCategoryCode } from '../../types/sosoKevitra'
import './SosoKevitraList.css'

type Sort = 'popular' | 'recent' | 'oldest'

export function SosoKevitraListPage() {
  const { user } = useAuth()
  const viewerId = user?.personne.id
  return <SosoPublicList key={(viewerId ?? '') + ':' + (user?.compte.role ?? '')} viewerId={viewerId} />
}

function SosoPublicList({ viewerId }: { viewerId?: string }) {
  const { language, t } = useLanguage()
  const [items, setItems] = useState<SosoPublicItem[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<SosoSuggestionCategoryCode | ''>('')
  const [status, setStatus] = useState<SosoKevitraStatusCode | ''>('')
  const [sort, setSort] = useState<Sort>('popular')
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedId = searchParams.get('suggestion')
  const openOnly = searchParams.get(SOSO_OPEN_QUERY.key) === SOSO_OPEN_QUERY.value
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [supportPending, setSupportPending] = useState<string | null>(null)
  const [supportError, setSupportError] = useState('')
  const [supportRevisions, setSupportRevisions] = useState<Record<string, number>>({})
  const latestSupportRevisions = useRef<Record<string, number>>({})
  const { startRequest, isCurrentRequest } = useLatestRequest()

  const load = useCallback(async () => {
    const request = startRequest()
    setLoading(true)
    setError('')
    try {
      const response = await getSosoPublics(language)
      if (isCurrentRequest(request)) setItems(response.data ?? [])
    } catch (caught) {
      if (isCurrentRequest(request)) setError(caught instanceof ApiError ? caught.message : t('soso.loadError'))
    } finally {
      if (isCurrentRequest(request)) setLoading(false)
    }
  }, [language, t, startRequest, isCurrentRequest])

  useEffect(() => { void load() }, [load])

  const statusLabel = (item: Pick<SosoPublicItem, 'statut' | 'statut_fonctionnel'> & Partial<Pick<SosoPublicItem,'date_fin_consultation'|'consultation_ouverte'>>) => awaitingDecision(item) ? awaitingLabel(language) : item.statut_fonctionnel === item.statut.code
    ? item.statut.libelle || item.statut.code
    : t('soso.list.underReview')
  const statuses = new Map(items.map(item => [item.statut_fonctionnel, statusLabel(item)]))

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    const now = Date.now()
    return items.filter(item => {
      const searchable = [item.titre, item.description, item.objectif, item.auteur.nom, item.auteur.prenom, item.auteur.nom_usage]
      return (!category || item.categorie_code === category)
        && (openOnly
          ? item.consultation_ouverte && item.date_fin_consultation != null && Date.parse(item.date_fin_consultation) > now
          : !status || item.statut_fonctionnel === status)
        && (!needle || searchable.filter(Boolean).join(' ').toLocaleLowerCase().includes(needle))
    }).sort((a, b) => {
      const recentFirst = (b.date_publication ?? '').localeCompare(a.date_publication ?? '')
      const bySupport = sort === 'popular' ? b.nombre_soutiens - a.nombre_soutiens : 0
      return bySupport || (sort === 'oldest' ? -recentFirst : recentFirst) || a.id.localeCompare(b.id)
    })
  }, [items, query, category, status, sort, openOnly])

  const selected = !loading && !error ? filtered.find(item => item.id === requestedId) ?? filtered[0] : undefined
  const selectedId = selected?.id
  const selectSuggestion = useCallback((id: string) => {
    setSearchParams(current => {
      const next = new URLSearchParams(current)
      next.set('suggestion', id)
      return next
    }, { replace: true })
  }, [setSearchParams])

  useEffect(() => {
    if (selectedId && selectedId !== requestedId) selectSuggestion(selectedId)
  }, [requestedId, selectedId, selectSuggestion])

  const syncDetail = useCallback((detail: SosoDetail, revision: number) => {
    if ((latestSupportRevisions.current[detail.id] ?? 0) !== revision) return
    setItems(current => current.map(item => item.id === detail.id ? {
      ...item,
      nombre_soutiens: detail.nombre_soutiens,
      nombre_contributions: detail.nombre_contributions,
      utilisateur_soutient: detail.utilisateur_soutient,
      consultation_ouverte: detail.consultation_ouverte,
      statut: detail.statut,
      statut_fonctionnel: detail.statut_fonctionnel,
    } : item))
  }, [])

  const toggleSupport = async (item: SosoPublicItem) => {
    if (supportPending || !canSupportSuggestion(item, viewerId)) return
    setSupportPending(item.id)
    setSupportError('')
    try {
      const response = await (item.utilisateur_soutient ? removeSupportSoso(item.id) : supportSoso(item.id))
      const support = response.data
      if (support) {
        const revision = (latestSupportRevisions.current[item.id] ?? 0) + 1
        latestSupportRevisions.current[item.id] = revision
        setSupportRevisions(current => ({ ...current, [item.id]: revision }))
        setItems(current => current.map(row => row.id === item.id ? { ...row, ...support } : row))
      }
    } catch (caught) {
      setSupportError(caught instanceof ApiError ? caught.message : t('soso.actionError'))
    } finally {
      setSupportPending(null)
    }
  }

  return (
    <section className="sk-list-page soso-module-container sk-all-suggestions">
      <SosoModuleHeading title={t('soso.list.title')} subtitle={t('soso.list.subtitle')} create />

      <div className="sk-list-filters">
        <label className="sk-list-search">
          <Search size={17} aria-hidden="true" />
          <input type="search" aria-label={t('soso.search')} placeholder={t('soso.search')} value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <div className="sk-list-select"><Layers size={21} aria-hidden="true" />
          <select aria-label={t('soso.suggestionCategory')} value={category} onChange={event => setCategory(event.target.value as SosoSuggestionCategoryCode | '')}>
            <option value="">{t('soso.list.allCategories')}</option>
            {sosoSuggestionCategoryCodes.map(code => <option value={code} key={code}>{t(`soso.suggestionCategories.${code}`)}</option>)}
          </select>
        </div>
        <div className="sk-list-select"><Tag size={21} aria-hidden="true" />
          <select aria-label={t('soso.list.status')} value={openOnly ? SOSO_OPEN_QUERY.value : status} onChange={event => {
            const next = event.target.value
            const open = next === SOSO_OPEN_QUERY.value
            setStatus(open ? '' : next as SosoKevitraStatusCode | '')
            if (open !== openOnly) {
              setSearchParams(current => {
                const params = new URLSearchParams(current)
                if (open) params.set(SOSO_OPEN_QUERY.key, SOSO_OPEN_QUERY.value)
                else params.delete(SOSO_OPEN_QUERY.key)
                return params
              }, { preventScrollReset: true })
            }
          }}>
            <option value="">{t('soso.allStatuses')}</option>
            <option value={SOSO_OPEN_QUERY.value}>{t('sidebarActions.openConsultations')}</option>
            {[...statuses].map(([code, label]) => <option value={code} key={code}>{label}</option>)}
          </select>
        </div>
        <div className="sk-list-select"><ChartNoAxesColumn size={21} aria-hidden="true" />
          <select aria-label={t('soso.list.sort')} value={sort} onChange={event => setSort(event.target.value as Sort)}>
            <option value="popular">{t('soso.list.popular')}</option>
            <option value="recent">{t('soso.list.recent')}</option>
            <option value="oldest">{t('soso.list.oldest')}</option>
          </select>
        </div>
        <span className="sk-list-filter-icon" aria-hidden="true"><SlidersHorizontal size={17} /></span>
      </div>

      <div className="sk-list-layout" data-has-preview={Boolean(selected)}>
        <div className="sk-list-main">
          {!loading && !error && <p className="sk-list-result-count" role="status"><List size={22} aria-hidden="true" />{filtered.length} {t(filtered.length === 1 ? 'soso.list.oneResult' : 'soso.list.resultCount')}</p>}
          {selected && <a className="sk-list-preview-jump" href="#soso-list-preview">{t('soso.list.preview')}</a>}
          <div className="sk-list-results" aria-busy={loading}>
            {supportError && <p className="form-error" role="alert">{supportError}</p>}
            {loading ? <p className="sk-list-state" role="status">{t('soso.loading')}</p>
              : error ? <div className="sk-list-state"><p role="alert">{error}</p><button type="button" onClick={() => void load()}>{t('soso.list.retry')}</button></div>
              : openOnly && !filtered.length ? <p className="sk-list-state" role="status">{t('sidebarActions.noOpenConsultations')}</p>
              : !items.length ? (
                <div className="sk-list-state">
                  <MessageCircle size={27} aria-hidden="true" />
                  <h2>{t('soso.empty')}</h2>
                  <p>{t('soso.emptyHelp')}</p>
                </div>
              ) : !filtered.length ? <p className="sk-list-state" role="status">{t('soso.list.noResults')}</p>
              : filtered.map(item => (
                <SosoListCard
                  key={item.id}
                  item={item}
                  language={language}
                  statusLabel={statusLabel(item)}
                  selected={item.id === selectedId}
                  onSelect={() => selectSuggestion(item.id)}
                  canSupport={canSupportSuggestion(item, viewerId)}
                  supportPending={supportPending !== null}
                  onSupport={() => void toggleSupport(item)}
                />
              ))}
          </div>
        </div>
        {selected && <SosoListPreview
          key={selected.id + ":" + language}
          item={selected}
          statusLabel={statusLabel}
          revision={supportRevisions[selected.id] ?? 0}
          viewerId={viewerId}
          supportPending={supportPending !== null}
          onDetail={syncDetail}
          onSupport={item => void toggleSupport(item)}
        />}
      </div>
    </section>
  )
}
