import {useEffect,useState,useId,type ReactNode} from 'react'
import {Link,NavLink,useLocation} from 'react-router-dom'
import {ChevronDown} from 'lucide-react'
import {useAuth} from '../../hooks/useAuth'
import {useLanguage} from '../../hooks/useLanguage'
import {cashGet} from '../../api/tetikasaCash'
import type {CashContext} from '../../types/tetikasaCash'
import {navigationFr,navigationMg,projectAccess} from './tetikasaNavigationData'
import './TetikasaNavigation.css'
export function useTetikasaNavigationText(){return useLanguage().language==='mg'?navigationMg:navigationFr}
export function useTetikasaAccess(){
 const{user}=useAuth(),{pathname}=useLocation(),[context,setContext]=useState<CashContext|null>(null)
 const manager=user?.compte.role==='ADMIN'||user?.compte.role==='PASTEUR'
 useEffect(()=>{let active=true;setContext(null);if(user?.compte.statut==='ACTIF'&&!manager)void cashGet<CashContext>('/contexte').then(ctx=>{if(active)setContext(ctx)}).catch(()=>{});return()=>{active=false}},[user?.compte.id,user?.compte.role,user?.compte.statut,manager,pathname])
 return projectAccess(user?.compte.role,user?.compte.statut,context)
}
export function TetikasaSpaceLinks({className='tet-ui-toolbar'}:{className?:string}){const c=useTetikasaNavigationText(),access=useTetikasaAccess();return <nav className={className}><NavLink to="/tetikasa">{c.list}</NavLink><NavLink to="/tetikasa/participations" end>{c.mine}</NavLink><NavLink to="/tetikasa/tononako">{c.promises}</NavLink><NavLink to="/tetikasa/mangarahara/projets">{c.transparency}</NavLink>{access.cash&&<NavLink to="/tetikasa/finances">{c.cash}</NavLink>}{access.receptions&&<NavLink to="/tetikasa/participations/gestion">{c.receptions}</NavLink>}{access.grants&&<NavLink to="/tetikasa/habilitations">{c.grants}</NavLink>}</nav>}
export function TetikasaProjectMenu({icon,label,onNavigate}:{icon:ReactNode;label:string;onNavigate?:()=>void}){
 const{pathname}=useLocation(),c=useTetikasaNavigationText(),access=useTetikasaAccess()
 const submenuId=useId()
 const[expanded,setExpanded]=useState(pathname.startsWith('/tetikasa'))
 useEffect(()=>{if(pathname.startsWith('/tetikasa'))setExpanded(true)},[pathname])
 const links=[['/tetikasa',c.list],['/tetikasa/participations',c.mine],['/tetikasa/tononako',c.promises],['/tetikasa/mangarahara/projets',c.transparency]],management=[...(access.cash?[['/tetikasa/finances',c.cash]]:[]),...(access.receptions?[['/tetikasa/participations/gestion',c.receptions]]:[]),...(access.grants?[['/tetikasa/habilitations',c.grants],['/tetikasa/moyens-reception',c.means]]:[])]
 const active=(path:string)=>path==='/tetikasa'?pathname==='/tetikasa'||pathname==='/tetikasa/nouveau'||/^\/tetikasa\/[0-9a-f-]{36}(?:\/|$)/i.test(pathname):path.includes('/mangarahara/')?pathname.startsWith('/tetikasa/mangarahara/'):pathname===path
 const children=(entries:string[][])=>entries.map(([path,title])=><Link key={path} to={path} className={active(path)?'active':undefined} aria-current={active(path)?'page':undefined} onClick={onNavigate}>{title}</Link>)
 return <div className="tet-projects-menu"><div className="tet-projects-menu-row"><NavLink to="/tetikasa" className={({isActive})=>isActive?'active':undefined} onClick={onNavigate}>{icon}{label}</NavLink><button type="button" aria-label={c.expand} aria-expanded={expanded} aria-controls={submenuId} onClick={()=>setExpanded(v=>!v)}><ChevronDown aria-hidden="true" style={{transform:expanded?'rotate(180deg)':undefined}}/></button></div><div id={submenuId} className="information-navigation-children" hidden={!expanded}><div role="group" aria-label={c.member}>{children(links)}</div>{management.length>0&&<div role="group" aria-label={c.management}>{children(management)}</div>}</div></div>
}
