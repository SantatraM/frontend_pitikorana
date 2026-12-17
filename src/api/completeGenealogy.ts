import {apiClient} from './apiClient'
import type {TreeLink,TreePerson} from '../types/tetiarana'
export type Boundary={personne_id:string;direction:'ASCENDANTS'|'DESCENDANTS'|'LATERAUX';apres:string|null}
export type CompleteTree={racine:TreePerson;personnes:TreePerson[];liens:TreeLink[];frontieres?:Boundary[];relations_accessibles?:boolean}
export async function completeGenealogy(id:string,boundary?:Boundary,signal?:AbortSignal){const q=new URLSearchParams();if(boundary){q.set('noeud',boundary.personne_id);q.set('direction',boundary.direction);if(boundary.apres)q.set('apres',boundary.apres)}const r=await apiClient<{data:CompleteTree}>('/api/tetiarana/personnes/'+encodeURIComponent(id)+'/complet?'+q,{signal});return r.data}
