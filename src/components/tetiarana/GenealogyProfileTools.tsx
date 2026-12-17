import {Link} from 'react-router-dom'
import {useLanguage} from '../../hooks/useLanguage'
import {useAuth} from '../../hooks/useAuth'
import {GenealogyPrivacy} from './GenealogyPrivacy'
import {useGen} from './genConsolidation'
import './GenConsolidation.css'
export function GenealogyProfileTools({personId}:{personId:string}){const c=useGen(),{user}=useAuth();if(!user)return null;return <section className="gen-profile-tools"><Link className="gen-outline" to={'/tetiarana/corrections?personne='+encodeURIComponent(personId)}>{c.propose}</Link><p>{c.noCertification}</p>{user.personne.id===personId&&<GenealogyPrivacy personId={personId}/>}</section>}

export function GenealogyProposeLink({personId,provenance=false}:{personId?:string;provenance?:boolean}){const c=useGen(),{t}=useLanguage(),{user}=useAuth();if(!user)return null;return <aside className="gen-profile-tools"><Link className="gen-outline" to={'/tetiarana/corrections'+(personId?'?personne='+encodeURIComponent(personId):'')}>{c.propose}</Link>{provenance&&<><p>{c.noCertification}</p><p>{t('tetiarana.provenance')}</p></>}</aside>}
