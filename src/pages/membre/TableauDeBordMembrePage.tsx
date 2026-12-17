import { useCallback, useState, type ReactNode } from 'react'
import { ChevronRight, GitBranch, House, LayoutGrid, Lightbulb, Network, Newspaper, Star, UserRound, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getProfilPersonne } from '../../api/personnes'
import { getSosoPublics } from '../../api/sosoKevitra'
import { getVaovaoCategories, getVaovaoFeatured, getVaovaoPublications } from '../../api/vaovao'
import { VaovaoCategoryPill, VaovaoDate, VaovaoThumbnail } from '../../components/vaovao/VaovaoShared'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useVaovaoResource } from '../../hooks/useVaovaoResource'
import type { VaovaoPublication } from '../../types/vaovao'
import './MembreAccueil.css'

const copy = {
  fr: {
    hello: 'Bonjour', welcome: 'Bienvenue sur PITIK’ORANA.', motto: 'Unis, solidaires et avançons ensemble.',
    allNews: 'Voir toutes les actualités', allSuggestions: 'Voir toutes les suggestions',
    genealogy: 'Ma généalogie', tree: 'Voir mon arbre généalogique', quick: 'Accès rapides',
    open: 'Consulter', featured: 'À la une', featuredTitle: 'Actualités à la une', latestTitle: 'Dernières actualités', noNews: 'Aucune actualité dans cette sélection.',
    noSuggestions: 'Aucune consultation ouverte pour le moment.', consultation: 'Consultation ouverte',
    until: 'Jusqu’au', support: 'Soutiens', contributions: 'Contributions',
    shortcuts: ['Explorez les liens familiaux.', 'Découvrez les consultations.', 'Suivez la vie de l’Église.', 'Consultez vos informations.'] as const,
    loading: 'Chargement…', unavailable: 'Contenu temporairement indisponible.',
  },
  mg: {
    hello: 'Manao ahoana', welcome: 'Tongasoa eto amin’ny PITIK’ORANA.', motto: 'Miray hina, mifanohana ary miara-mandroso.',
    allNews: 'Jereo ny rehetra', allSuggestions: 'Jereo ny rehetra',
    genealogy: 'Ny tetiarako', tree: 'Hijery ny tetiarako', quick: 'Fidirana haingana',
    open: 'Hijery', featured: 'Misongadina', featuredTitle: 'Vaovao misongadina', latestTitle: 'Vaovao farany', noNews: 'Tsy misy vaovao amin’ity sokajy ity.',
    noSuggestions: 'Tsy misy fakan-kevitra misokatra amin’izao fotoana izao.', consultation: 'Fakan-kevitra misokatra',
    until: 'Hatramin’ny', support: 'Fanohanana', contributions: 'Fandraisana anjara',
    shortcuts: ['Jereo ny fifandraisan’ny fianakaviana.', 'Jereo ny fakan-kevitra.', 'Araho ny fiainan’ny Fiangonana.', 'Jereo ny mombamomba anao.'] as const,
    loading: 'Eo am-pakana…', unavailable: 'Tsy azo alaina vetivety ny votoaty.',
  },
}

function Header({ title, icon: Icon, to, label }: { title: string; icon: typeof Network; to?: string; label?: string }) {
  return <header className="acc-heading"><h3><Icon size={22} aria-hidden="true" />{title}</h3>
    {to && <Link to={to} aria-label={label + ' · ' + title}>{label}<ChevronRight size={16} aria-hidden="true" /></Link>}
  </header>
}

function Content({ resource, children }: { resource: { loading: boolean; error: unknown; reload: () => void }; children: ReactNode }) {
  const { language, t } = useLanguage()
  if (resource.loading) return <p role="status">{copy[language].loading}</p>
  if (resource.error) return <div className="acc-error" role="alert"><p>{copy[language].unavailable}</p><button type="button" onClick={resource.reload}>{t('vaovao.retry')}</button></div>
  return children
}

function PublicationCard({ article, featured = false }: { article: VaovaoPublication; featured?: boolean }) {
  const { language } = useLanguage()
  const c = copy[language]
  return <article className="acc-story">
    <VaovaoThumbnail publication={article} />
    <div className="acc-story-body">
      <div className="acc-meta">
        <VaovaoCategoryPill code={article.categorie_code} label={article.categorie_libelle} />
        {featured && <span className="acc-feature-label">{c.featured}</span>}
      </div>
      <h4>{article.titre}</h4><small><VaovaoDate value={article.date_publication} /></small>
      {article.resume && <p className="acc-excerpt">{article.resume}</p>}
      <Link to={'/vaovao/publications/' + encodeURIComponent(article.id)} aria-label={c.open + ' · ' + article.titre}>{c.open}<ChevronRight size={15} aria-hidden="true" /></Link>
    </div>
  </article>
}

function Actualites() {
  const { language, t } = useLanguage()
  const c = copy[language]
  const [category, setCategory] = useState('')
  const categories = useVaovaoResource(useCallback(() => getVaovaoCategories(language, true), [language]))
  const featured = useVaovaoResource(useCallback(() => getVaovaoFeatured(language), [language]))
  const latest = useVaovaoResource(useCallback(
    () => getVaovaoPublications(1, { categorie: category, q: '', langue: '', du: '', au: '' }, language),
    [category, language],
  ))

  const featuredArticles = featured.loading || featured.error ? [] : featured.data?.articles.slice(0, 2) ?? []
  const featuredIds = new Set(featuredArticles.map(article => article.id))
  const latestArticles = latest.data?.articles.filter(article => !featuredIds.has(article.id)).slice(0, 4) ?? []

  return <>
    {featuredArticles.length > 0 && <section className="acc-panel acc-featured">
      <Header title={c.featuredTitle} icon={Star} />
      <div className="acc-news acc-featured-news">
        {featuredArticles.map(article => <PublicationCard key={article.id} article={article} featured />)}
      </div>
    </section>}
    {Boolean(featured.error) && <section className="acc-panel" aria-label={c.featuredTitle}>
      <Content resource={featured}>{null}</Content>
    </section>}
    <section className="acc-panel">
      <Header title={c.latestTitle} icon={Newspaper} to="/vaovao" label={c.allNews} />
      <div className="acc-filters" role="group" aria-label={t('vaovao.fields.id_categorie')}>
        {[{ id: '', libelle: t('vaovao.reference.all') }, ...(categories.data ?? [])].map(item =>
          <button key={item.id} type="button" aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.libelle}</button>)}
      </div>
      {Boolean(categories.error) && <Content resource={categories}>{null}</Content>}
      <Content resource={latest}>{latestArticles.length ? <div className="acc-news">
        {latestArticles.map(article => <PublicationCard key={article.id} article={article} />)}
      </div> : <p>{c.noNews}</p>}</Content>
    </section>
  </>
}

function Suggestions() {
  const { language, t } = useLanguage()
  const c = copy[language]
  const resource = useVaovaoResource(useCallback(async () => (await getSosoPublics(language)).data ?? [], [language]))
  const open = resource.data?.filter(item => item.consultation_ouverte && item.date_fin_consultation && Date.parse(item.date_fin_consultation) > Date.now()).slice(0, 3) ?? []
  return <section className="acc-panel">
    <Header title={t('soso.moduleName')} icon={Lightbulb} to="/soso-kevitra" label={c.allSuggestions} />
    <Content resource={resource}>{open.length ? <ul className="acc-list">
      {open.map(item => <li key={item.id}>
        <div><h4>{item.titre ?? '—'}</h4><small>{c.consultation} · {c.until} {new Intl.DateTimeFormat(language === 'mg' ? 'mg-MG' : 'fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.date_fin_consultation!))}</small>
          {item.description && <p className="acc-excerpt">{item.description}</p>}
          <small>{c.support} {item.nombre_soutiens}{item.nombre_contributions != null && <> · {c.contributions} {item.nombre_contributions}</>}</small></div>
        <Link to={'/soso-kevitra/' + encodeURIComponent(item.id)} aria-label={c.open + ' · ' + (item.titre ?? '')}>{c.open}<ChevronRight size={15} aria-hidden="true" /></Link>
      </li>)}
    </ul> : <p className="acc-empty"><Lightbulb size={20} aria-hidden="true" />{c.noSuggestions}</p>}</Content>
  </section>
}

function Genealogy({ personId }: { personId: string }) {
  const { language, t } = useLanguage()
  const c = copy[language]
  const resource = useVaovaoResource(useCallback(async () => (await getProfilPersonne(personId, language)).data?.personne ?? null, [personId, language]))
  const family = [
    { key: 'razambe', icon: Network, label: t('admin.razambe'), value: resource.data?.razambe?.nom },
    { key: 'taranaka', icon: Users, label: t('admin.taranaka'), value: resource.data?.taranaka?.nom },
    { key: 'sampana', icon: GitBranch, label: t('admin.sampana'), value: resource.data?.sampana?.nom },
  ]
  return <section className="acc-panel"><Header title={c.genealogy} icon={Network} />
    <Content resource={resource}><dl className="acc-family">
      {family.map(({ key, icon: Icon, label, value }) => <div key={key} data-family={key}>
        <Icon size={19} aria-hidden="true" /><dt>{label}</dt><dd>{value ?? t('member.notProvided')}</dd>
      </div>)}
    </dl></Content>
    <Link className="acc-primary" to={'/tetiarana/personnes/' + encodeURIComponent(personId) + '?onglet=arbre'}><Network size={18} aria-hidden="true" />{c.tree}</Link>
  </section>
}

export function TableauDeBordMembrePage() {
  const { user } = useAuth()
  const { t, language } = useLanguage()
  const c = copy[language]
  const firstName = user?.personne.prenom?.trim()
  const shortcuts = [
    { to: '/tetiarana', label: 'Tetiarana', Icon: Network },
    { to: '/soso-kevitra', label: t('soso.moduleName'), Icon: Lightbulb },
    { to: '/vaovao', label: t('vaovao.moduleName'), Icon: Newspaper },
    { to: '/membre/profil', label: t('member.myProfile'), Icon: UserRound },
  ]
  return <div className="acc-home" key={user?.compte.id}>
    <header className="acc-welcome">
      <span className="acc-welcome-icon"><House size={24} aria-hidden="true" /></span>
      <div><h2>{c.hello}{firstName ? ', ' + firstName : ''} !</h2><p>{c.welcome}<br />{c.motto}</p></div>
    </header>
    <section className="acc-panel"><Header title={c.quick} icon={LayoutGrid} />
      <div className="acc-shortcuts">{shortcuts.map(({ to, label, Icon }, index) => (
        <Link key={to} to={to}>
          <Icon size={22} aria-hidden="true" />
          <span><strong>{label}</strong><small>{c.shortcuts[index]}</small></span>
        </Link>
      ))}</div>
    </section>
    <Actualites />
    <div className="acc-pair"><Suggestions />{user?.personne.id && <Genealogy personId={user.personne.id} />}</div>
  </div>
}
