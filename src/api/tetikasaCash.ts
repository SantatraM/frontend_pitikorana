import {apiClient} from './apiClient'
const base='/api/tetikasa/finances'
type Result<T>={success:boolean;data:T}
export const cashGet=<T>(path:string)=>apiClient<Result<T>>(base+path,{cache:'no-store'}).then(r=>r.data)
export const cashWrite=<T>(path:string,body:object,key:string,method='POST')=>apiClient<Result<T>>(base+path,{method,body,headers:{'Idempotency-Key':key},retryAfterRefresh:false}).then(r=>r.data)
export const cashUpload=(expense:string,file:File,key:string)=>apiClient<Result<{id:string;etat:string}>>(`${base}/depenses/${encodeURIComponent(expense)}/pieces`,{method:'POST',body:file,headers:{'Content-Type':file.type,'X-Nom-Fichier':encodeURIComponent(file.name),'Idempotency-Key':key},retryAfterRefresh:false}).then(r=>r.data)
