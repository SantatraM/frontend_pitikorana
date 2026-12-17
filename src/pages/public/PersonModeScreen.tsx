import { ArrowLeft, ArrowRight, Check, FileText, ListOrdered, Table2, UserPlus } from 'lucide-react';
import type { Translator } from '../../i18n/types';
import './PersonSearchScreen.css';
import './PersonModeScreen.css';

interface Props {
  t: Translator;
  onBack: () => void;
  onGuided: () => void;
  onGrouped: () => void;
}

/** Presentation only: the parent retains the draft and existing navigation actions. */
export function PersonModeScreen({t, onBack, onGuided, onGrouped}: Props) {
  return (
    <section className="person-search-screen person-mode-screen">
      <button className="ps-back" type="button" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" />{t('admin.newPersonBackSearch')}</button>
      <header className="ps-header">
        <div className="ps-heading">
          <span className="ps-person-icon"><UserPlus size={34} aria-hidden="true" /></span>
          <div><h1>{t('admin.newPersonTitle')}</h1><p className="pm-subtitle">{t('admin.newPersonModeSubtitle')}</p><p className="pm-intro">{t('admin.newPersonModeHelp')}</p></div>
        </div>
        <ol className="pm-process" aria-label={t('admin.newPersonModeSubtitle')}>
          <li className="complete"><span><Check size={23} aria-hidden="true" /></span>{t('admin.modeProcessSearch')}</li>
          <li className="active" aria-current="step"><span>2</span>{t('admin.modeProcessMode')}</li>
          <li><span>3</span>{t('admin.modeProcessEntry')}</li>
          <li><span>4</span>{t('admin.modeProcessValidation')}</li>
        </ol>
      </header>

      <div className="pm-grid">
        <section className="pm-card pm-guided" aria-labelledby="person-guided-title">
          <header className="pm-card-header">
            <span className="pm-card-icon"><ListOrdered size={34} aria-hidden="true" /></span>
            <div className="pm-title-area"><span className="pm-recommended">{t('admin.recommended')}</span><h2 id="person-guided-title">{t('admin.guidedModeTitle')}</h2></div>
          </header>
          <p className="pm-description">{t('admin.guidedModeDescription')}</p>
          <ul className="pm-checklist">
            <li><Check size={21} aria-hidden="true" />{t('admin.guidedIdentityFamily')}</li>
            <li><Check size={21} aria-hidden="true" />{t('admin.guidedProfilePhoto')}</li>
            <li><Check size={21} aria-hidden="true" />{t('admin.guidedPrivacyValidation')}</li>
          </ul>
          <span className="pm-meta">{t('admin.modeGuidedSteps')}</span>
          <button className="pm-start pm-start-guided" type="button" onClick={onGuided}><ArrowRight size={22} aria-hidden="true" />{t('admin.guidedStart')}</button>
        </section>

        <section className="pm-card pm-grouped" aria-labelledby="person-grouped-title">
          <header className="pm-card-header">
            <span className="pm-card-icon"><FileText size={34} aria-hidden="true" /></span>
            <div className="pm-title-area"><h2 id="person-grouped-title">{t('admin.groupedModeTitle')}</h2></div>
          </header>
          <p className="pm-description">{t('admin.groupedModeDescription')}</p>
          <ul className="pm-checklist">
            <li><Check size={21} aria-hidden="true" />{t('admin.modeGroupedBenefitOne')}</li>
            <li><Check size={21} aria-hidden="true" />{t('admin.modeGroupedBenefitTwo')}</li>
            <li><Check size={21} aria-hidden="true" />{t('admin.modeGroupedBenefitThree')}</li>
          </ul>
          <span className="pm-meta">{t('admin.modeOnePage')}</span>
          <button className="pm-start pm-start-grouped" type="button" onClick={onGrouped}><Table2 size={22} aria-hidden="true" />{t('admin.groupedStart')}</button>
        </section>
      </div>
    </section>
  );
}
