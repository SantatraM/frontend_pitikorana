import { VaovaoAuthor } from '../../components/vaovao/VaovaoAuthor'
import { ArrowRight, Eye, FileText, MessageSquare, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { VAOVAO_CATEGORY_PARAM } from '../../utils/moduleNavigation'
import { getVaovaoCategories, getVaovaoPublications, getVaovaoStatistics } from '../../api/vaovao'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import type { VaovaoPublication, VaovaoPublicationFilters } from '../../types/vaovao'
import { VaovaoCategoryPill, VaovaoDate, VaovaoDateLines, VaovaoLoadState, VaovaoPager, VaovaoShell, VaovaoThumbnail } from '../../components/vaovao/VaovaoShared'
import { VaovaoFeatured } from '../../components/vaovao/VaovaoFeature'
import { VAOVAO_STATISTICS_ENABLED } from '../../components/vaovao/vaovaoScope'

const emptyFilters: VaovaoPublicationFilters = { q: '', categorie: '', langue: '', du: '', au: '' }

function ArchiveRail({ filters }: { filters: VaovaoPublicationFilters }) {
  const { t, language } = useLanguage()
  const { du, au, categorie } = filters
  const loader = useCallback(() => getVaovaoStatistics({ du, au, categorie }, language), [du, au, categorie, language])
  const resource = useVaovaoResource(loader)
  const totals = resource.data?.totaux
  return <aside className="vaovao-rail">
    <Link className="vaovao-button vaovao-primary vaovao-rail-action" to="/vaovao/statistiques"><FileText size={18} aria-hidden="true"/>{t('vaovao.reference.exports')}</Link>
    <section className="vaovao-card"><h2>{t('vaovao.stats.title')}</h2><p className="vaovao-hint">{t('vaovao.reference.exportScope')}</p>
      <VaovaoLoadState {...resource}/>
      {!resource.loading && !resource.error && totals && <dl className="vaovao-archive-counts">
        <div><dt><FileText size={17} aria-hidden="true"/>{t('vaovao.stats.articles')}</dt><dd>{totals.articles}</dd></div>
        <div><dt><Eye size={17} aria-hidden="true"/>{t('vaovao.stats.views')}</dt><dd>{totals.consultations ?? t('vaovao.reference.unavailable')}</dd></div>
        <div><dt><MessageSquare size={17} aria-hidden="true"/>{t('vaovao.stats.comments')}</dt><dd>{totals.commentaires ?? t('vaovao.reference.unavailable')}</dd></div>
      </dl>}
    </section>
    {!resource.loading && !resource.error && resource.data && <section className="vaovao-card"><h2>{t('vaovao.stats.categories')}</h2>
      <ul className="vaovao-archive-categories">{resource.data.categories.map(category => <li key={category.id_categorie}><span>{category.libelle}</span><strong>{category.articles}</strong></li>)}</ul>
    </section>}
  </aside>
}

function PublicationRows({ articles, archives }: { articles: VaovaoPublication[]; archives: boolean }) {
  const { t, language } = useLanguage()
  if (!archives) return <div className="vaovao-magazine-grid">
    {articles.map(article => {
      const destination = '/vaovao/publications/' + article.id
      return <article className="vaovao-magazine-card" key={article.id}>
        <VaovaoThumbnail publication={article} compactWithoutImage/>
        <div className="vaovao-magazine-copy">
          <div className="vaovao-magazine-meta"><VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle}/><VaovaoDate value={article.date_publication}/></div>
          <h3><Link to={destination}>{article.titre}</Link></h3>
          {article.resume && <p>{article.resume}</p>}
          <Link className="vaovao-magazine-open" to={destination}>{t('vaovao.readMore')}<ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </article>
    })}
  </div>
  const month = new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'mg-MG', { month: 'long', year: 'numeric', timeZone: 'Indian/Antananarivo' })
  const monthOf = (value: string) => {
    const date = new Date(value)
    return Number.isFinite(date.getTime()) ? month.format(date) : ''
  }
  return <div className={archives ? 'vaovao-publication-rows vaovao-timeline' : 'vaovao-publication-rows'}>
    {articles.map((article, index) => {
      const monthLabel = monthOf(article.date_publication)
      return <div key={article.id}>
        {archives && (index === 0 || monthOf(articles[index - 1].date_publication) !== monthLabel) && <h2 className="vaovao-month">{monthLabel}</h2>}
        <article className="vaovao-card vaovao-publication-row">
          <div><VaovaoDateLines value={article.date_publication}/>{archives && article.date_archivage && <small className="vaovao-hint">{t('vaovao.archivedOn')} · <VaovaoDate value={article.date_archivage}/></small>}</div><VaovaoThumbnail publication={article}/>
          <div className="vaovao-row-copy"><h3><Link to={`/vaovao/publications/${article.id}`}>{article.titre}</Link></h3><VaovaoAuthor auteur={article.auteur}/><p>{article.resume}</p></div>
          <div className="vaovao-row-end"><VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle}/>
            <Link className="vaovao-button" to={'/vaovao/publications/' + article.id}>{t('vaovao.open')}<ArrowRight size={15} aria-hidden="true"/></Link>
          </div>
        </article>
      </div>
    })}
  </div>
}

function Publications({ archives }: { archives: boolean }) {
  const { t, language } = useLanguage()
  const { key: locationKey } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const category = archives ? '' : searchParams.get(VAOVAO_CATEGORY_PARAM) ?? ''
  const [pagination, setPagination] = useState({ key: locationKey, page: 1 })
  const page = pagination.key === locationKey ? pagination.page : 1
  const setPage = (next: number) => setPagination({ key: locationKey, page: next })
  const [draft, setDraft] = useState({ ...emptyFilters, categorie: category })
  const [applied, setApplied] = useState(emptyFilters)
  const filters = useMemo(() => archives ? applied : { ...applied, categorie: category }, [archives, applied, category])
  useEffect(() => { setPagination({ key: locationKey, page: 1 }) }, [locationKey])
  useEffect(() => {
    if (!archives) setDraft(current => ({ ...current, categorie: category }))
  }, [archives, category])

  const apply = (next: VaovaoPublicationFilters) => {
    setPage(1)
    if (archives) {
      setApplied(next)
      return
    }
    setApplied({ ...next, categorie: '' })
    if (category !== next.categorie) {
      setSearchParams(current => {
        const params = new URLSearchParams(current)
        if (next.categorie) params.set(VAOVAO_CATEGORY_PARAM, next.categorie)
        else params.delete(VAOVAO_CATEGORY_PARAM)
        return params
      }, { preventScrollReset: true })
    }
  }
  const [invalidPeriod, setInvalidPeriod] = useState(false)
  const categoryLoader = useCallback(() => getVaovaoCategories(language, true), [language])
  const categories = useVaovaoResource(categoryLoader)
  const loader = useCallback(() => getVaovaoPublications(page, filters, language, archives), [page, filters, language, archives])
  const resource = useVaovaoResource(loader)
  return <VaovaoShell screen={archives ? 'archives-reference' : 'home vaovao-magazine-feed'} title={t(archives ? 'vaovao.reference.archiveTitle' : 'vaovao.moduleName')}
    subtitle={archives ? undefined : t('vaovao.reference.homeIntro')}
    headerAction={!archives ? <Link className="vaovao-button vaovao-magazine-create" to="/vaovao/nouveau"><Plus size={18} aria-hidden="true"/>{t('vaovao.newArticle')}</Link> : undefined}>
    <div className={archives && VAOVAO_STATISTICS_ENABLED ? 'vaovao-reference-columns' : undefined}><div>
    {archives ? <h2>{t('vaovao.reference.browse')}</h2> : <div className="vaovao-category-tabs">
      <div className="vaovao-category-options">
      {[{ id: '', libelle: t('vaovao.reference.all') }, ...(categories.data ?? [])].map(category => <button
        key={category.id} type="button" aria-pressed={filters.categorie === category.id}
        onClick={() => { setDraft({ ...draft, categorie: category.id }); apply({ ...filters, categorie: category.id }) }}>{category.libelle}</button>)}</div>
    </div>}
    <details className="vaovao-publication-filters" open={archives || undefined}>
      <summary>{t('vaovao.reference.filters')}</summary>
    <form className="vaovao-filters" onSubmit={(event) => {
      event.preventDefault()
      if (draft.du && draft.au && draft.du > draft.au) { setInvalidPeriod(true); return }
      setInvalidPeriod(false); apply({ ...draft, q: draft.q.trim() })
    }}>
      <label>{t('vaovao.search')}<input type="search" value={draft.q} maxLength={200} onChange={(event) => setDraft({ ...draft, q: event.target.value })}/></label>
      <label>{t('vaovao.fields.id_categorie')}<select value={draft.categorie} onChange={(event) => setDraft({ ...draft, categorie: event.target.value })}>
        <option value="">{t('vaovao.allCategories')}</option>
        {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.libelle}</option>)}
      </select></label>
      <label>{t('vaovao.fields.id_langue')}<select value={draft.langue} onChange={(event) => setDraft({ ...draft, langue: event.target.value })}>
        <option value="">{t('vaovao.allLanguages')}</option><option value="fr">{t('vaovao.french')}</option><option value="mg">{t('vaovao.malagasy')}</option>
      </select></label>
      <label>{t('vaovao.from')}<input type="date" min="0001-01-01" max="9998-12-31" value={draft.du} onChange={(event) => setDraft({ ...draft, du: event.target.value })}/></label>
      <label>{t('vaovao.until')}<input type="date" min="0001-01-01" max="9998-12-31" value={draft.au} aria-invalid={invalidPeriod} aria-describedby={invalidPeriod ? 'vao-period-error' : undefined} onChange={(event) => setDraft({ ...draft, au: event.target.value })}/></label>
      <button type="submit">{t('vaovao.applyFilters')}</button>
      <button type="button" onClick={() => { setDraft(emptyFilters); apply(emptyFilters); setInvalidPeriod(false) }}>{t('vaovao.resetFilters')}</button>
    </form>
    <p className="vaovao-hint">{t('vaovao.periodHint')}</p>
    {invalidPeriod && <p className="vaovao-field-error" id="vao-period-error" role="alert">{t('vaovao.invalidPeriod')}</p>}
    </details>
    {!archives && <><VaovaoFeatured/><h2 className="vaovao-magazine-heading">{t('vaovao.reference.recent')}</h2></>}
    <VaovaoLoadState {...categories}/><VaovaoLoadState {...resource}/>
    {!resource.loading && !resource.error && resource.data && <>
      {!resource.data.articles.length && <p className="vaovao-card">{t('vaovao.empty')}</p>}
      <PublicationRows articles={resource.data.articles} archives={archives}/>
      <VaovaoPager pagination={resource.data.pagination} onPage={setPage}/>
    </>}
    </div>{archives && VAOVAO_STATISTICS_ENABLED && <ArchiveRail filters={filters}/>}</div>
  </VaovaoShell>
}

export function VaovaoPublicationsPage({ archives = false }: { archives?: boolean }) {
  const { user } = useAuth()
  return <Publications key={`${archives}/${user?.compte.id}/${user?.compte.role}`} archives={archives}/>
}
