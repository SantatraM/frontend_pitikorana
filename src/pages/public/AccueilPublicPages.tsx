import { ArrowRight, ChevronRight, CircleCheck, FileText, Phone, UserPlus, UserRound, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import './AccueilPublicPages.css'

const images = '/images/accueil'

function LanguagePicker() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <div className="entry-language" role="group" aria-label={t('common.languageChoice')}>
      <button type="button" aria-pressed={language === 'fr'} onClick={() => setLanguage('fr')}>FR</button>
      <button type="button" aria-pressed={language === 'mg'} onClick={() => setLanguage('mg')}>MG</button>
    </div>
  )
}

export function BienvenuePage() {
  const { t } = useLanguage()
  return (
    <div className="public-entry entry-welcome-screen">
      <main className="entry-welcome">
        <LanguagePicker />
        <div className="entry-welcome-identity">
          <img className="entry-emblem" src={`${images}/embleme.png`} alt="" width="254" height="245" />
          <h1>PITIK’ORANA</h1>
          <p>{t('publicEntry.institution')}</p>
          <p className="entry-motto" lang="mg">{t('publicEntry.motto')}</p>
        </div>
        <blockquote className="entry-quote entry-verse">
          <p>{t('publicEntry.verse')}</p>
          <cite>— {t('publicEntry.verseReference')}</cite>
        </blockquote>
        <div className="entry-church">
          <img src="/images/eglise-falimanjaka.png" alt="Église FJKM Falimanjaka" width="1368" height="912" />
        </div>
        <Link className="entry-start" to="/accueil">{t('publicEntry.start')} <ArrowRight aria-hidden="true" /></Link>
      </main>
    </div>
  )
}

export function AccueilPublicPage() {
  const { t } = useLanguage()
  return (
    <div className="public-entry entry-public-screen">
      <main className="entry-panel entry-home">
        <div className="entry-home-heading">
          <img src="/images/eglise-falimanjaka.png" alt="" width="1368" height="912" />
          <h1>{t('publicEntry.welcome')} <strong>PITIK’ORANA</strong></h1>
        </div>
        <blockquote className="entry-quote entry-mission"><p>{t('publicEntry.mission')}</p></blockquote>
        <div className="entry-access">
          <Link to="/connexion"><Users aria-hidden="true" /><span>{t('publicEntry.member')}</span></Link>
          <Link className="entry-visitor" to="/presentation"><UserRound aria-hidden="true" /><span>{t('publicEntry.visitor')}</span><CircleCheck className="entry-access-suffix" aria-hidden="true" /></Link>
          <Link to="/inscription"><FileText aria-hidden="true" /><span>{t('publicEntry.registration')}</span><ChevronRight className="entry-access-suffix" aria-hidden="true" /></Link>
          <Link to="/demande-information"><Phone aria-hidden="true" /><span>{t('publicEntry.contact')}</span><ChevronRight className="entry-access-suffix" aria-hidden="true" /></Link>
        </div>
        <div className="entry-community"><p>{t('publicEntry.banner')}</p></div>
      </main>
    </div>
  )
}

const values = [
  { text: 'publicEntry.family', image: 'taranaka' },
  { text: 'publicEntry.faith', image: 'finoana' },
  { text: 'publicEntry.solidarity', image: 'fifanampiana' },
  { text: 'publicEntry.participation', image: 'fandraisana' },
] as const

export function PresentationPublicPage() {
  const { t } = useLanguage()
  return (
    <div className="public-entry entry-public-screen">
      <main className="entry-panel entry-presentation">
        <div className="entry-presentation-intro">
          <div className="entry-presentation-heading">
            <h1><span>{t('publicEntry.discover')}</span> PITIK’ORANA</h1>
            <p className="entry-motto" lang="mg">{t('publicEntry.motto')}</p>
          </div>
          <div className="entry-church">
            <img src="/images/eglise-falimanjaka.png" alt="" width="1368" height="912" />
          </div>
        </div>
        <p className="entry-description">{t('publicEntry.description')}</p>
        <ul className="entry-values">
          {values.map(({ image, text }) => (
            <li key={text}>
              <span className="entry-value-icon"><img src={`${images}/${image}.png`} alt="" /></span>
              <strong>{t(text)}</strong>
            </li>
          ))}
        </ul>
        <Link className="entry-apply" to="/inscription"><UserPlus aria-hidden="true" /><span>{t('publicEntry.apply')}</span><ArrowRight aria-hidden="true" /></Link>
      </main>
    </div>
  )
}
