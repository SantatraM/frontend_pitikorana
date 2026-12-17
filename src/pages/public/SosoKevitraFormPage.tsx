import './SosoKevitraContainer.css'
import { ArrowLeft, ClipboardList, Pencil } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { SosoKevitraEditor } from '../../components/sosoKevitra/SosoKevitraEditor'
import { useLanguage } from '../../hooks/useLanguage'
import './SosoKevitra.css'
import './SosoKevitraList.css'
import './MesSosoKevitra.css'

export function SosoKevitraFormPage() {
  const { id } = useParams()
  const { search } = useLocation()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const back = id ? '/soso-kevitra/' + encodeURIComponent(id) : '/soso-kevitra/mes'

  return (
    <section className="sk-list-page sk-mine sk-mine-dashboard soso-module-container">
      <header className="sk-list-header">
        <span className="sk-list-heading-icon"><ClipboardList aria-hidden="true" /></span>
        <div>
          <h1>{t(id ? 'soso.editTitle' : 'soso.new')}</h1>
          <p>{t(id ? 'soso.editSubtitle' : 'soso.formSubtitle')}</p>
        </div>
      </header>
      <div className="sk-mine-primary-column">
        <nav className="sk-mine-table-links" aria-label={t('soso.back')}>
          <Link to={back}><ArrowLeft size={15} aria-hidden="true" />{t('soso.back')}</Link>
        </nav>
        <section className="sk-mine-editor" aria-labelledby="sk-suggestion-editor-title">
          <header className="sk-mine-editor-heading">
            <span><Pencil size={23} aria-hidden="true" /></span>
            <div>
              <h2 id="sk-suggestion-editor-title">{t(id ? 'soso.editTitle' : 'soso.createTitle')}</h2>
              <p>{t(id ? 'soso.editSubtitle' : 'soso.mineComposition.editorSubtitle')}</p>
            </div>
          </header>
          <SosoKevitraEditor
            key={id ?? 'new'}
            initialId={id}
            stepped
            photoError={new URLSearchParams(search).get('photos') === 'error'}
            onCancel={() => navigate(back)}
            onDone={savedId => navigate('/soso-kevitra/' + encodeURIComponent(savedId))}
            onDelete={id ? () => navigate('/soso-kevitra/mes') : undefined}
          />
        </section>
      </div>
    </section>
  )
}
