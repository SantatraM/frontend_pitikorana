import {apiClient} from './apiClient'
import type {ApiSuccess} from '../types/api'
import type {ElementReference} from './referentielsInscription'
export const getPublicFamilyReferences=()=>apiClient<ApiSuccess<ElementReference[]>>('/api/demandes-inscription/referentiels-familiaux')
export type RegistrationCandidate={id:string;nom:string;prenom:string|null;date_naissance:string|null;annee_naissance:number|null;compte_existant:boolean}
export type RegistrationChoice={ready:boolean;personne_existante_id:string|null;identite_confirmee:boolean;creation_distincte_confirmee:boolean}
export const registrationMatches=(id:string,signal?:AbortSignal)=>apiClient<ApiSuccess<RegistrationCandidate[]>>('/api/demandes-inscription/'+encodeURIComponent(id)+'/rapprochements',{signal})
