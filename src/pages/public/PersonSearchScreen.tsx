import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Eye, Info, List, MapPin, Plus, Search, UserPlus } from 'lucide-react';
import type { Translator } from '../../i18n/types';
import type { PersonneRecherchee } from '../../types/demandeInscription';
import './PersonSearchScreen.css';

interface Props {
  t: Translator;
  progress: ReactNode;
  query: string;
  setQuery: (value: string) => void;
  search: (event: FormEvent<HTMLFormElement>) => void;
  searching: boolean;
  searched: boolean;
  error: string | null;
  results: PersonneRecherchee[];
  onCreate: () => void;
}

/** Search-stage presentation only; the page retains its API, draft and stage state. */
export function PersonSearchScreen({t, progress, query, setQuery, search, searching, searched, error, results, onCreate}: Props) {
  const completed = searched && !searching && !error;
  const createAction = <button type="button" className="ps-create" onClick={onCreate}><Plus size={21} aria-hidden="true" />{t('admin.duplicateCreate')}</button>;
  return (
    <section className="person-search-screen">
      <Link className="ps-back" to="/personnes"><ArrowLeft size={18} aria-hidden="true" />{t('admin.newPersonBack')}</Link>
      <header className="ps-header">
        <div className="ps-heading">
          <span className="ps-person-icon"><UserPlus size={34} aria-hidden="true" /></span>
          <div><h1>{t('admin.newPersonTitle')}</h1><p>{t('admin.newPersonSubtitle')}</p></div>
        </div>
        <div className="ps-progress">{progress}</div>
      </header>

      <section className="ps-search" aria-labelledby="person-search-heading">
        <span className="ps-search-icon"><Search size={31} aria-hidden="true" /></span>
        <div className="ps-search-copy"><h2 id="person-search-heading">{t('admin.duplicateSearchTitle')}</h2><p>{t('admin.duplicateSearchDescription')}</p></div>
        <form onSubmit={search} className="ps-search-form" aria-busy={searching}>
          <div className="ps-input"><Search size={22} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('admin.duplicateSearchPlaceholder')} aria-label={t('admin.duplicateSearchPlaceholder')} /></div>
          <button className="ps-search-button" disabled={searching}><Search size={21} aria-hidden="true" />{searching ? t('personSearch.loading') : t('admin.duplicateSearchAction')}</button>
        </form>
        {searching && <p className="ps-status" role="status">{t('personSearch.loading')}</p>}
        {error && <p className="ps-error" role="alert">{error}</p>}
      </section>

      {completed && (results.length > 0 ? (
        <section className="ps-results" aria-labelledby="person-results-heading">
          <header className="ps-results-header">
            <h2 id="person-results-heading"><span className="ps-list-icon"><List size={25} aria-hidden="true" /></span>{t('admin.duplicateResults').replace('{count}', String(results.length))}</h2>
            {createAction}
          </header>
          <p className="ps-info"><Info size={20} aria-hidden="true" /><span>{t('personSearch.resultsInfo')}</span></p>
          <div className="ps-result-list">
            {results.map(person => (
              <article className="ps-result" key={person.id}>
                <span className="ps-avatar" aria-hidden="true">{[person.nom[0], person.prenom?.[0]].filter(Boolean).join('').toUpperCase()}</span>
                <div className="ps-identity">
                  <h3>{[person.nom, person.prenom].filter(Boolean).join(' ')}</h3>
                  {(person.annee_naissance != null || person.lieu_naissance) && <div className="ps-details">
                    {person.annee_naissance != null && <span><CalendarDays size={15} aria-hidden="true" />{t('registration.newForm.birthYear')} : {person.annee_naissance}</span>}
                    {person.lieu_naissance && <span><MapPin size={15} aria-hidden="true" />{person.lieu_naissance}</span>}
                  </div>}
                </div>
                <Link className="ps-view" to={`/personnes/${person.id}`}><Eye size={20} aria-hidden="true" />{t('admin.duplicateView')}</Link>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="ps-empty" aria-labelledby="person-empty-heading">
          <span className="ps-search-icon"><Search size={28} aria-hidden="true" /></span>
          <div><h2 id="person-empty-heading">{t('admin.duplicateEmptyTitle')}</h2><p>{t('admin.duplicateEmptyDescription')}</p></div>
          {createAction}
        </section>
      ))}
    </section>
  );
}
