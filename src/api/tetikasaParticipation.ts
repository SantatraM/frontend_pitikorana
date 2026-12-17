import {apiClient} from './apiClient'
import type {FinanceContext,ParticipationFilters,ParticipationDetail,ParticipationRow,PersonalReceipt,ProjectTotals} from '../types/tetikasaParticipation'
const base='/api/tetikasa/participations'
type Result<T>={success:boolean;data:T}
export const financeGet=<T>(path:string)=>apiClient<Result<T>>(base+path,{cache:'no-store'}).then(r=>r.data)
export const financeWrite=<T>(path:string,data:object,key:string,method='POST')=>apiClient<Result<T>>(base+path,{method,body:data,headers:{'Idempotency-Key':key},retryAfterRefresh:false}).then(r=>r.data)
export const getFinanceContext=()=>financeGet<FinanceContext>('/contexte')
export const getParticipations=(gestion=false,project?:string,page=1,filters:ParticipationFilters={})=>{const query=new URLSearchParams({gestion:gestion?'1':'0',page:String(page)});if(project)query.set('projet',project);for(const[key,value]of Object.entries(filters))if(value)query.set(key,value);return financeGet<{items:ParticipationRow[];page:number;total?:number;page_size?:number}>('?'+query)}
export const getParticipation=(id:string)=>financeGet<ParticipationDetail>('/'+encodeURIComponent(id))
export const getPersonalReceipts=(page=1)=>financeGet<PersonalReceipt[]>('/personnel?page='+page)
export const getProjectTotals=(id:string)=>financeGet<ProjectTotals>('/projets/'+encodeURIComponent(id)+'/totaux')
export const sendPiece=(id:string,file:File,key:string)=>apiClient<Result<{id:string;etat:string}>>(`${base}/${encodeURIComponent(id)}/pieces`,{method:'POST',body:file,headers:{'Idempotency-Key':key,'Content-Type':file.type,'X-Nom-Fichier':encodeURIComponent(file.name)},retryAfterRefresh:false}).then(r=>r.data)
export async function downloadFinance(path:string,name:string){const file=await apiClient<Blob>(base+path,{responseType:'blob'});if(path.endsWith('/recu.pdf')&&(file.type.split(';')[0]!=='application/pdf'||await file.slice(0,5).text()!=='%PDF-'))throw new Error('Réponse PDF invalide');const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
