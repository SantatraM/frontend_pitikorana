import {awaitingDecision,awaitingLabel,supportCountLabel,contributionCountLabel} from './SosoObservationText'
import { ChevronRight, ThumbsUp, Image as ImageIcon, MessageCircle, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import type { ReactNode } from 'react'
import type { SosoMyItem, SosoPerson, SosoPublicItem, SosoStatut } from '../../types/sosoKevitra'
export const personName=(person?:SosoPerson|null)=>[person?.prenom,person?.nom_usage||person?.nom].filter(Boolean).join(' ')||'—'
export const formatDate=(value:string|null|undefined,language:'fr'|'mg')=>value?new Intl.DateTimeFormat(language==='mg'?'mg-MG':'fr-FR',{dateStyle:'medium'}).format(new Date(value)):'—'
export function StatusBadge({status,label}:{status:SosoStatut|{code:string;libelle?:string|null};label?:string}){return <span className={`soso-status soso-status-${status.code.toLowerCase()}`}>{label??status.libelle??status.code}</span>}
export function SosoCard({item,language,summary=false}:{item:SosoPublicItem|SosoMyItem;language:'fr'|'mg';summary?:boolean}){const { t } = useLanguage();const publicItem='auteur'in item?item:null;const date='date_creation'in item?item.date_creation:item.date_publication;return <article className={`soso-card ${summary?'soso-card-summary':''}`}>{publicItem?.photo_principale?.url_photo?<img className="soso-card-image" src={publicItem.photo_principale.url_photo} alt=""/>:<div className="soso-card-placeholder"><ImageIcon size={24}/></div>}<div className="soso-card-body"><div className="soso-card-top"><StatusBadge status={item.statut} label={awaitingDecision(item)?awaitingLabel(language):undefined}/><time>{formatDate(date,language)}</time>{publicItem?.categorie_code && <span>{t(`soso.suggestionCategories.${publicItem.categorie_code}`)}</span>}</div><h2><Link to={`/soso-kevitra/${item.id}`}>{item.titre||'—'}</Link></h2>{publicItem&&<><p className="soso-excerpt">{publicItem.description||publicItem.objectif||'—'}</p><p className="soso-author"><UserRound size={15}/>{personName(publicItem.auteur)}</p></>}</div>{!summary&&<Link className="soso-card-meta" aria-label={`${t('soso.open')} ${item.titre ?? ''}${publicItem ? `, ${contributionCountLabel(publicItem.nombre_contributions,language)} (${publicItem.nombre_contributions})` : ''}`} to={`/soso-kevitra/${item.id}`}><span><ThumbsUp size={18}/><strong>{publicItem?.nombre_soutiens??0}</strong><small>{' '+supportCountLabel(publicItem?.nombre_soutiens??0,language)}</small></span>{publicItem && <span title={t('soso.contributions')}><MessageCircle size={16}/><strong>{publicItem.nombre_contributions}</strong></span>}<ChevronRight/></Link>}</article>}
export function SosoPageHeading({title,subtitle,children}:{title:string;subtitle:string;children?:ReactNode}){return <header className="soso-hero"><div className="soso-heading-copy"><span className="soso-heading-icon"><MessageCircle size={25}/></span><div><p className="soso-eyebrow">Soso-kevitra</p><h1>{title}</h1><p>{subtitle}</p></div></div>{children}</header>}
export function canSupportSuggestion(
  item: Pick<SosoPublicItem, 'auteur' | 'consultation_ouverte'>,
  viewerId?: string,
) {
  return Boolean(viewerId && viewerId !== item.auteur.id && item.consultation_ouverte)
}
