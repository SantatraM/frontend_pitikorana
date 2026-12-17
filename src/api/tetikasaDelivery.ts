import {apiClient} from './apiClient'
import type {DeliveryOverview,TransparencyPage} from '../types/tetikasaDelivery'
const base='/api/tetikasa/suivi'
export const deliveryGet=<T>(path:string)=>apiClient<{success:boolean;data:T}>(base+path,{cache:'no-store'}).then(r=>r.data)
export const getDelivery=(id:string)=>deliveryGet<DeliveryOverview>('/projets/'+encodeURIComponent(id))
export const getDeliveryIndicators=(id:string)=>deliveryGet<Pick<DeliveryOverview,'projet'|'finances'|'avancement'>>('/projets/'+encodeURIComponent(id)+'/indicateurs')
export const getTransparency=(kind:string,query:URLSearchParams)=>deliveryGet<TransparencyPage>('/mangarahara/'+encodeURIComponent(kind)+'?'+query.toString())
export const deliveryWrite=(path:string,body:object,key:string,method='POST')=>apiClient<{success:boolean;data:unknown}>(base+path,{method,body,headers:{'Idempotency-Key':key},retryAfterRefresh:false}).then(r=>r.data)
export const deliveryUpload=(id:string,file:File,meta:object,key:string)=>apiClient<{success:boolean;data:unknown}>(`${base}/projets/${encodeURIComponent(id)}/pieces`,{method:'POST',body:file,headers:{'Idempotency-Key':key,'Content-Type':file.type,'X-Nom-Fichier':encodeURIComponent(file.name),'X-Suivi-Meta':encodeURIComponent(JSON.stringify(meta))},retryAfterRefresh:false}).then(r=>r.data)
export const getDeliveryFile=(id:string)=>apiClient<Blob>(base+'/pieces/'+encodeURIComponent(id),{responseType:'blob',cache:'no-store'})
export async function downloadDelivery(id:string,name:string){const blob=await apiClient<Blob>(base+'/pieces/'+encodeURIComponent(id),{responseType:'blob'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
