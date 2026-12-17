import type { ReactNode } from 'react';
import { Activity, ArrowLeft, Award, BookOpen, BriefcaseBusiness, Building2, CalendarDays, Camera, ClipboardCheck, Globe, GraduationCap, House, Layers, Link, LockKeyhole, Mail, Map, MapPin, MessageCircle, Phone, Search, Star, Tag, UserPlus, UserRound, UsersRound, VenusAndMars } from 'lucide-react';
import type { Translator } from '../../i18n/types';
import './PersonSearchScreen.css';
import './PersonIdentityPresentation.css';

export function IdentityStageHeading({t, progress, onBack, subtitle, backLabel}: {t: Translator; progress: ReactNode; onBack: () => void; subtitle?: string; backLabel?: string}) {
  return <>
    <button className="ps-back" type="button" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" />{backLabel ?? t('admin.guidedBackMode')}</button>
    <header className="ps-header">
      <div className="ps-heading"><span className="ps-person-icon"><UserPlus size={34} aria-hidden="true" /></span><div><h1>{t('admin.newPersonTitle')}</h1><p>{subtitle ?? t('admin.guidedStepOneSubtitle')}</p></div></div>
      <div className="ps-progress">{progress}</div>
    </header>
  </>;
}

export function IdentitySection({kind, title, description, children}: {kind: 'identity' | 'coordinates' | 'family' | 'activity' | 'skill' | 'interest' | 'photo' | 'privacy' | 'review'; title: string; description: string; children: ReactNode}) {
  const Icon = {identity: UserRound, coordinates: MapPin, family: UsersRound, activity: BriefcaseBusiness, skill: Award, interest: Star, photo: Camera, privacy: LockKeyhole, review: ClipboardCheck}[kind];
  return <section className={`pif-card pif-${kind}`}>
    <header className="pif-band"><span className="pif-icon"><Icon size={24} aria-hidden="true" /></span><div><h2>{title}</h2><p>{description}</p></div></header>
    <div className="pif-content">{children}</div>
  </section>;
}

const controlIcons = { person: UserRound, tag: Tag, sex: VenusAndMars, status: Activity, calendar: CalendarDays, location: MapPin, house: House, globe: Globe, map: Map, city: Building2, phone: Phone, message: MessageCircle, email: Mail, link: Link, family: UsersRound, search: Search, domain: Layers, work: Building2, study: GraduationCap, training: BookOpen, experience: BriefcaseBusiness, award: Award };

/** Decorative wrapper only: the existing labelled native control stays unchanged. */
export function IdentityControl({icon, children}: {icon: keyof typeof controlIcons; children: ReactNode}) {
  const Icon = controlIcons[icon];
  return <div className={`pif-control-wrap${icon === 'message' ? ' pif-message' : ''}`}><span className="pif-control-icon" aria-hidden="true"><Icon size={18} /></span>{children}</div>;
}
