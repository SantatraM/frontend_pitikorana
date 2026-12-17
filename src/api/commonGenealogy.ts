import {apiClient} from './apiClient'
import type {TreeFrontier} from '../types/tetiarana'
export type GenealogyMode='ASCENDANTS'|'FAMILLE'|'DESCENDANTS'
export async function personFrontier(id:string,mode:GenealogyMode,parent?:string,after?:string,signal?:AbortSignal){const r=await apiClient<{data:TreeFrontier}>('/api/tetiarana/personnes/'+encodeURIComponent(id)+'/arbre?'+new URLSearchParams({mode,limit:'20',...(parent?{parent_id:parent}:{}),...(after?{apres:after}:{})}),{signal});if(!r.data)throw Error('TREE_UNAVAILABLE');return r.data}
