import { Eye, FileDown, FileText, MessageSquare, Printer } from 'lucide-react'
import { useCallback, useState } from 'react'
import { getVaovaoCategories, getVaovaoStatistics } from '../../api/vaovao'
import { VaovaoFeedback, VaovaoLoadState, VaovaoPager, VaovaoShell, VaovaoStatusBadge } from '../../components/vaovao/VaovaoShared'
import { downloadStatistics, printStatistics, statisticsCsv, statisticsDate, statisticsPdf,
  statisticsPeriod, statisticsReport, statisticsValue } from '../../components/vaovao/vaovaoStatisticsExport'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import type { VaovaoStatistics, VaovaoStatisticsCounts, VaovaoStatisticsFilters } from '../../types/vaovao'

const emptyFilters: VaovaoStatisticsFilters = { du: '', au: '', categorie: '' }
const pageSize = 20

function Breakdown({ title, label, rows, chart = false }: {
  title: string
  label: string
  rows: (VaovaoStatisticsCounts & { id: string; label: string })[]
  chart?: boolean
}) {
  const { t } = useLanguage()
  const largest = rows.reduce((max, row) => Math.max(max, row.articles), 1)
  return <section className="vaovao-card">
    <h2>{title}</h2>
    <div className="vaovao-stat-table-wrap" tabIndex={0} role="region" aria-label={title}>
      <table className="vaovao-stat-table">
        <thead><tr><th scope="col">{label}</th><th scope="col">{t('vaovao.stats.articles')}</th>
          <th scope="col">{t('vaovao.stats.views')}</th><th scope="col">{t('vaovao.stats.comments')}</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <th scope="row">{row.label}</th>
          <td>{row.articles}{chart && <div className="vaovao-stat-track" aria-hidden="true">
            <span style={{ width: 100 * row.articles / largest + '%' }}/></div>}</td>
          <td>{statisticsValue(row.consultations, t)}</td><td>{statisticsValue(row.commentaires, t)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>
}

function Results({ data, filters, category }: {
  data: VaovaoStatistics
  filters: VaovaoStatisticsFilters
  category: string
}) {
  const { t, language } = useLanguage()
  const [page, setPage] = useState(1)
  const [exportError, setExportError] = useState<unknown>(null)
  const [printing, setPrinting] = useState(false)
  const totalPages = Math.ceil(data.articles.length / pageSize)
  const visiblePage = Math.min(page, Math.max(1, totalPages))
  const rows = data.articles.slice((visiblePage - 1) * pageSize, visiblePage * pageSize)
  const categoryLabel = data.articles[0] && filters.categorie ? data.articles[0].categorie_libelle : category

  async function exportResults(format: 'csv' | 'pdf' | 'print') {
    setExportError(null)
    try {
      const report = statisticsReport(data, filters, categoryLabel, t)
      if (format === 'print') {
        setPrinting(true)
        await printStatistics(report, language)
      } else if (format === 'csv') {
        downloadStatistics(new Blob([statisticsCsv(report)], { type: 'text/csv;charset=utf-8' }), 'csv')
      } else {
        downloadStatistics(new Blob([statisticsPdf(report)], { type: 'application/pdf' }), 'pdf')
      }
    } catch {
      setExportError(t('vaovao.stats.exportError'))
    } finally {
      setPrinting(false)
    }
  }

  return <>
    <dl className="vaovao-stat-counters">
      <div className="vaovao-card"><dt><FileText size={18} aria-hidden="true"/>{t('vaovao.stats.articles')}</dt><dd>{data.totaux.articles}</dd></div>
      <div className="vaovao-card"><dt><Eye size={18} aria-hidden="true"/>{t('vaovao.stats.views')}</dt><dd>{statisticsValue(data.totaux.consultations, t)}</dd></div>
      <div className="vaovao-card"><dt><MessageSquare size={18} aria-hidden="true"/>{t('vaovao.stats.comments')}</dt><dd>{statisticsValue(data.totaux.commentaires, t)}</dd></div>
    </dl>
    {(!data.disponibilite.consultations || !data.disponibilite.commentaires) && <div className="vaovao-stat-notice" role="status">
      {!data.disponibilite.consultations && <p>{t('vaovao.stats.viewsUnavailable')}</p>}
      {!data.disponibilite.commentaires && <p>{t('vaovao.stats.commentsUnavailable')}</p>}
    </div>}
    <div className="vaovao-card vaovao-stat-toolbar">
      <p>{statisticsPeriod(filters, t)} · {categoryLabel}</p>
      <div className="vaovao-actions vaovao-export-actions">
        <button type="button" onClick={() => void exportResults('csv')}><FileDown size={16} aria-hidden="true"/>{t('vaovao.stats.csv')}</button>
        <button type="button" className="vaovao-primary" onClick={() => void exportResults('pdf')}><FileDown size={16} aria-hidden="true"/>{t('vaovao.stats.pdf')}</button>
        <button type="button" disabled={printing} onClick={() => void exportResults('print')}><Printer size={16} aria-hidden="true"/>{t('vaovao.stats.print')}</button>
      </div>
    </div>
    <VaovaoFeedback error={exportError}/>
    {data.articles.length === 0 ? <p className="vaovao-card">{t('vaovao.empty')}</p> : <>
      <div className="vaovao-stat-breakdowns">
        <Breakdown title={t('vaovao.stats.categories')} label={t('vaovao.stats.category')}
          rows={data.categories.map(row => ({ ...row, id: row.id_categorie, label: row.libelle }))}/>
        <Breakdown title={t('vaovao.stats.periods')} label={t('vaovao.stats.month')} chart
          rows={data.periodes.map(row => ({ ...row, id: row.mois, label: row.mois }))}/>
      </div>
      <section className="vaovao-card">
        <h2>{t('vaovao.stats.results')}</h2>
        <div className="vaovao-stat-table-wrap" tabIndex={0} role="region" aria-label={t('vaovao.stats.results')}>
          <table className="vaovao-stat-table"><thead><tr>
            <th scope="col">{t('vaovao.fields.titre')}</th><th scope="col">{t('vaovao.stats.date')}</th>
            <th scope="col">{t('vaovao.stats.category')}</th><th scope="col">{t('vaovao.stats.status')}</th>
            <th scope="col">{t('vaovao.stats.views')}</th><th scope="col">{t('vaovao.stats.comments')}</th>
          </tr></thead><tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row">{row.titre}</th><td>{statisticsDate(row.date_publication)}</td><td>{row.categorie_libelle}</td>
            <td><VaovaoStatusBadge status={row.statut}/></td><td>{statisticsValue(row.consultations, t)}</td>
            <td>{statisticsValue(row.commentaires, t)}</td>
          </tr>)}</tbody></table>
        </div>
        {totalPages > 1 && <VaovaoPager pagination={{ page: visiblePage, limit: pageSize, total: data.articles.length, total_pages: totalPages }}
          onPage={setPage}/>}
      </section>
    </>}
  </>
}

function FilteredResults({ filters, category }: { filters: VaovaoStatisticsFilters; category: string }) {
  const { language } = useLanguage()
  const loader = useCallback(() => getVaovaoStatistics(filters, language), [filters, language])
  const result = useVaovaoResource(loader)
  return <><VaovaoLoadState {...result}/>
    {!result.loading && !result.error && result.data && <Results data={result.data} filters={filters} category={category}/>}
  </>
}

function Statistics() {
  const { t, language } = useLanguage()
  const [draft, setDraft] = useState(emptyFilters)
  const [filters, setFilters] = useState(emptyFilters)
  const [invalid, setInvalid] = useState(false)
  const loadCategories = useCallback(() => getVaovaoCategories(language, true), [language])
  const categories = useVaovaoResource(loadCategories)
  const category = categories.data?.find(item => item.id === filters.categorie)?.libelle
    ?? t(filters.categorie ? 'vaovao.stats.selectedCategory' : 'vaovao.allCategories')

  return <VaovaoShell screen="statistics-reference" title={t('vaovao.stats.title')}>
    <div className="vaovao-stats">
      <form className="vaovao-card vaovao-stat-filters" onSubmit={event => {
        event.preventDefault()
        const invalidRange = !!(draft.du && draft.au && draft.du > draft.au)
        setInvalid(invalidRange)
        if (!invalidRange) setFilters({ ...draft })
      }}>
        <label>{t('vaovao.from')}<input type="date" min="0001-01-01" max="9998-12-31" value={draft.du}
          onChange={event => setDraft({ ...draft, du: event.target.value })}/></label>
        <label>{t('vaovao.until')}<input type="date" min="0001-01-01" max="9998-12-31" value={draft.au}
          aria-invalid={invalid} aria-describedby={invalid ? 'vaovao-stat-period-error' : undefined}
          onChange={event => setDraft({ ...draft, au: event.target.value })}/></label>
        <label>{t('vaovao.stats.category')}<select value={draft.categorie} onChange={event => setDraft({ ...draft, categorie: event.target.value })}>
          <option value="">{t('vaovao.allCategories')}</option>
          {categories.data?.map(item => <option key={item.id} value={item.id}>{item.libelle}</option>)}
        </select></label>
        <div className="vaovao-actions">
          <button className="vaovao-primary" type="submit">{t('vaovao.applyFilters')}</button>
          <button type="button" onClick={() => { setDraft(emptyFilters); setFilters(emptyFilters); setInvalid(false) }}>
            {t('vaovao.resetFilters')}
          </button>
        </div>
      </form>
      <p className="vaovao-hint">{t('vaovao.reference.exportScope')}</p><p className="vaovao-hint">{t('vaovao.stats.hint')}</p>
      {invalid && <p id="vaovao-stat-period-error" role="alert">{t('vaovao.invalidPeriod')}</p>}
      {categories.error != null && <VaovaoLoadState {...categories}/>}
      <FilteredResults key={JSON.stringify([language, filters])} filters={filters} category={category}/>
    </div>
  </VaovaoShell>
}

export function VaovaoStatisticsPage() {
  const { user } = useAuth()
  return <Statistics key={user?.compte.id}/>
}
