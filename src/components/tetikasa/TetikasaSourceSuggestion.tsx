import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {getSosoDetail} from '../../api/sosoKevitra'
import {useLanguage} from '../../hooks/useLanguage'
import type {SosoPhoto} from '../../types/sosoKevitra'
// Source illustrations are deliberately separate from the construction gallery.
export function TetikasaSourceSuggestion({id}:{id:string}){
 const {language,t}=useLanguage(),[source,setSource]=useState<{id:string;language:string;titre:string|null;photos:SosoPhoto[]}|null>(null),[state,setState]=useState('loading')
 useEffect(()=>{let active=true;setState('loading');setSource(null);void getSosoDetail(id,language).then(r=>{if(active&&r.data){setSource({id,language,titre:r.data.titre,photos:r.data.photos.filter(p=>p.url_photo)});setState('ready')}else if(active)setState('unavailable')}).catch(()=>{if(active)setState('unavailable')});return()=>{active=false}},[id,language])
 const current=source?.id===id&&source.language===language?source:null
 return <section className="tet-source-suggestion"><h2>{t('tetikasa.sourceSuggestion')}</h2>{state==='loading'?<p role="status">{t('tetikasa.loading')}</p>:!current?<p>{language==='fr'?'Suggestion source indisponible ou accès non autorisé.':'Tsy azo jerena ny soso-kevitra niandohana.'}</p>:<><Link to={'/soso-kevitra/'+encodeURIComponent(id)}>{current.titre||t('tetikasa.sourceSuggestion')}</Link>{current.photos.length>0&&<><p>{language==='fr'?'Illustrations de la suggestion source — distinctes du suivi des travaux.':'Sarin’ny soso-kevitra niandohana — tsy sarin’ny fanaraha-maso ny asa.'}</p><div className="tet-source-photos">{current.photos.map(p=><a key={p.id} href={p.url_photo} target="_blank" rel="noreferrer"><img src={p.url_photo} loading="lazy" alt={language==='fr'?'Illustration de la suggestion source':'Sarin’ny soso-kevitra niandohana'}/></a>)}</div></>}</>}</section>
}
