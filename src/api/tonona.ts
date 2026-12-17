import { apiClient } from './apiClient'
import type { ApiSuccess } from '../types/api'
import type { Tonona, TononaDetail, TononaValues } from '../types/tonona'

const base='/api/tetikasa'
export const getMyTonona=(projectId?:string,page=1)=>apiClient<ApiSuccess<{items:Tonona[];pagination:{page:number;total:number;limit:number}}>>(`${base}/tonona?page=${page}${projectId?`&id_tetikasa=${encodeURIComponent(projectId)}`:''}`)
export const getTonona=(id:string)=>apiClient<ApiSuccess<TononaDetail>>(`${base}/tonona/${encodeURIComponent(id)}`)
export const createTonona=(projectId:string,data:TononaValues,key:string)=>apiClient<ApiSuccess<{tonona:Tonona;idempotent_replay:boolean}>>(`${base}/${encodeURIComponent(projectId)}/tonona`,{method:'POST',headers:{'Idempotency-Key':key},body:data,retryAfterRefresh:false})
export const updateTonona=(id:string,data:TononaValues,revision:number)=>apiClient<ApiSuccess<Tonona>>(`${base}/tonona/${encodeURIComponent(id)}`,{method:'PUT',body:{...data,revision}})
export const cancelTonona=(id:string,motif:string,revision:number)=>apiClient<ApiSuccess<Tonona>>(`${base}/tonona/${encodeURIComponent(id)}/annuler`,{method:'POST',body:{motif_annulation:motif,revision}})
