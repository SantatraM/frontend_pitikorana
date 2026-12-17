import { ChevronLeft, ChevronRight, Eye, MoreHorizontal, Plus, RotateCcw, Search, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../api/apiClient'
import { getPersonnes } from '../../api/personnes'
import { getElements, type ElementReference } from '../../api/referentielsInscription'
import { useAuth } from '../../hooks/useAuth'
import { isBusinessManagerRole } from '../../types/auth'
import { useLanguage } from '../../hooks/useLanguage'
import type { Personne } from '../../types/personne'
import './Personnes.css'
import './PersonnesList.css'
import '../../components/tetiarana/GenConsolidation.css'

const PAGE_SIZE = 8
const initials = (personne: Personne) => `${personne.nom[0] ?? ''}${personne.prenom?.[0] ?? ''}`
const relation = (personne: Personne) => [personne.razambe?.nom, personne.taranaka?.nom, personne.sampana?.nom].filter(Boolean).join(' / ') || '—'

export function PersonnesPage() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [items, setItems] = useState<Personne[]>([])
  const [elements, setElements] = useState<ElementReference[]>([])
  const [search, setSearch] = useState('')
  const [razambe, setRazambe] = useState('')
  const [taranaka, setTaranaka] = useState('')
  const [sampana, setSampana] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void Promise.all([getPersonnes(), getElements()])
      .then(([people, refs]) => { setItems(people.data ?? []); setElements(refs.data ?? []) })
      .catch((caught) => setError(caught instanceof ApiError ? caught.message : t('admin.peopleLoadError')))
      .finally(() => setLoading(false))
  }, [t])

  const razambes = useMemo(() => elements.filter((element) => !element.parent), [elements])
  const taranakas = useMemo(() => elements.filter((element) => element.parent?.id === razambe), [elements, razambe])
  const sampanas = useMemo(() => elements.filter((element) => element.parent?.id === taranaka), [elements, taranaka])
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return items.filter((personne) => (!query || [personne.nom, personne.prenom, personne.nom_usage, personne.autres_appellations].filter(Boolean).join(' ').toLocaleLowerCase().includes(query)) && (!razambe || personne.razambe?.id === razambe) && (!taranaka || personne.taranaka?.id === taranaka) && (!sampana || personne.sampana?.id === sampana))
  }, [items, search, razambe, taranaka, sampana])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const reset = () => { setRazambe(''); setTaranaka(''); setSampana(''); setPage(1) }
  const showing = t('admin.showingPeople').replace('{start}', String(filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0)).replace('{end}', String(Math.min(currentPage * PAGE_SIZE, filtered.length))).replace('{total}', String(filtered.length))

  if (loading) return <section className="admin-people-page personnes-list-page" aria-busy="true"><div className="admin-people-sheet"><p className="admin-state" role="status">{t('admin.loadingPeople')}</p></div></section>
  return <section className="admin-people-page personnes-list-page"><div className="admin-people-sheet">
    <header className="admin-page-heading">
      <div className="people-heading-content">
        <span className="people-heading-icon" aria-hidden="true"><UsersRound size={28} /></span>
        <div><h2>{t('admin.peopleMenu')}</h2><p>{user?.compte.role === 'MEMBRE' ? t('member.peopleDescription') : t('admin.peopleDescription')}</p></div>
      </div>
      {isBusinessManagerRole(user?.compte.role) || user?.compte.role === 'MEMBRE' ? <Link className="admin-button admin-button-primary people-add-button" to="/personnes/nouvelle"><Plus size={19} aria-hidden="true" />{t('admin.addPerson')}</Link> : null}
    </header>
    <section className="admin-people-tools">
      <label className="admin-search"><Search size={20} aria-hidden="true" /><span className="sr-only">{t('admin.searchPeople')}</span><input placeholder={t('admin.searchPeople')} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></label>
      <div className="admin-people-filters">
        <label>{t('admin.razambe')}<select value={razambe} onChange={(event) => { setRazambe(event.target.value); setTaranaka(''); setSampana(''); setPage(1) }}><option value="">{t('admin.all')}</option>{razambes.map((element) => <option key={element.id} value={element.id}>{element.nom}</option>)}</select></label>
        <label>{t('admin.taranaka')}<select value={taranaka} disabled={!razambe} onChange={(event) => { setTaranaka(event.target.value); setSampana(''); setPage(1) }}><option value="">{t('admin.all')}</option>{taranakas.map((element) => <option key={element.id} value={element.id}>{element.nom}</option>)}</select></label>
        <label>{t('admin.sampana')}<select value={sampana} disabled={!taranaka} onChange={(event) => { setSampana(event.target.value); setPage(1) }}><option value="">{t('admin.all')}</option>{sampanas.map((element) => <option key={element.id} value={element.id}>{element.nom}</option>)}</select></label>
        <button className="admin-reset-filter" type="button" onClick={reset}><RotateCcw size={17} aria-hidden="true" />{t('admin.resetFilters')}</button>
      </div>
    </section>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    {visible.length === 0 ? <p className="admin-empty">{t('admin.noPeople')}</p> : <>
      <div className="admin-people-table-wrap">
        <table className="admin-people-table">
          <thead><tr><th scope="col">{t('registration.newForm.name')}</th><th scope="col">{t('registration.newForm.firstName')}</th><th scope="col">{t('admin.attachment')}</th><th scope="col">{t('registration.newForm.city')}</th><th scope="col">{t('admin.status')}</th><th scope="col">{t('admin.actions')}</th></tr></thead>
          <tbody>{visible.map((personne) => <tr key={personne.id}>
            <td><Link className="admin-person-cell admin-person-name-link" to={`/personnes/${personne.id}`}><span className="admin-person-initials" aria-hidden="true">{initials(personne)}</span><strong>{personne.nom}</strong></Link></td>
            <td>{personne.prenom ?? '—'}</td>
            <td className="people-family-cell">{relation(personne)}</td>
            <td>{personne.ville?.nom ?? '—'}</td>
            <td><LifeStatusBadge statut={personne.statut} /></td>
            <td><PersonActions id={personne.id} canEdit={isBusinessManagerRole(user?.compte.role) && user?.compte.role !== 'BUREAU_ZANAKA_AMPIELEZANA'} t={t} /></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="admin-people-mobile-list">{visible.map((personne) => <article key={personne.id}>
        <div className="people-mobile-identity"><Link className="admin-person-cell admin-person-name-link" to={`/personnes/${personne.id}`}><span className="admin-person-initials" aria-hidden="true">{initials(personne)}</span><strong>{personne.nom} {personne.prenom ?? ''}</strong></Link><LifeStatusBadge statut={personne.statut} /></div>
        <p>{relation(personne)}</p>
        <div className="people-mobile-footer"><small>{personne.ville?.nom ?? '—'}</small><PersonActions id={personne.id} canEdit={isBusinessManagerRole(user?.compte.role) && user?.compte.role !== 'BUREAU_ZANAKA_AMPIELEZANA'} t={t} /></div>
      </article>)}</div>
      <footer className="admin-pagination"><span>{showing}</span><div role="group" aria-label={t('admin.page')}>
        <button type="button" aria-label={t('admin.previous')} onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1}><ChevronLeft size={18} aria-hidden="true" /></button>
        {Array.from({ length: totalPages }, (_, index) => index + 1).map((value) => <button type="button" className={value === currentPage ? 'active' : ''} aria-current={value === currentPage ? 'page' : undefined} key={value} onClick={() => setPage(value)}>{value}</button>)}
        <button type="button" aria-label={t('admin.next')} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage === totalPages}><ChevronRight size={18} aria-hidden="true" /></button>
      </div></footer>
    </>}
  </div></section>
}

function LifeStatusBadge({ statut }: { statut: Personne['statut'] }) {
  // Colour only explicit life-status values; an absent or unknown value stays neutral.
  const value = statut?.libelle?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase()
  const tone = ['vivant', 'velona'].includes(value ?? '') ? 'living' : ['decede', 'nodimandry', 'maty'].includes(value ?? '') ? 'deceased' : 'neutral'
  return <span className={`people-life-badge people-life-${tone}`}>{statut?.libelle ?? '—'}</span>
}

function PersonActions({ id, canEdit, t }: { id: string; canEdit: boolean; t: ReturnType<typeof useLanguage>['t'] }) {
  return <span className="admin-person-actions">
    <Link className="admin-person-view" to={`/personnes/${id}`} aria-label={t('admin.viewPersonRecord')} title={t('admin.viewPersonRecord')}><Eye size={18} aria-hidden="true" /></Link>
    {canEdit ? <Link className="admin-more-action" to={`/personnes/${id}/modifier`} aria-label={t('admin.editPerson')} title={t('admin.editPerson')}><MoreHorizontal size={19} aria-hidden="true" /></Link> : null}
  </span>
}
