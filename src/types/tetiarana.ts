export type FamilyType = 'RAZAMBE' | 'TARANAKA' | 'SAMPANA'
export interface TreePerson { id: string; nom: string; prenom: string | null; type_familial?: FamilyType | null; sexe?:string|null;photo?:{url_photo:string}|null }
export interface RazambeItem { element_id: string; libelle: string; etat: 'ASSOCIE' | 'SANS_ASSOCIATION'; racine: TreePerson | null }
export interface RazambeList { items: RazambeItem[]; total: number; page: number; limit: number }
export interface TreeLink { source: string; cible: string; type: 'ENFANT' | 'PARENT' | 'FRATRIE' | 'CONJOINT'; a_examiner?: boolean }
export interface TreeFrontier { element_id: string; etat: RazambeItem['etat']; racine: TreePerson | null; personnes: TreePerson[]; liens: TreeLink[]; developpables: string[]; continuation: { parent_id: string; apres: string } | null }
export interface PlanEntry { element_id: string; type: FamilyType; personne_id: string | null; action: 'EXCLURE' | 'CREER' | 'CONSERVER'; filiation_confirmee: boolean; raison: string | null; candidats: TreePerson[] }
export interface Simulation { empreinte: string; plan: PlanEntry[] }
export interface InitializationCounts { elements_traites: number; personnes_creees: number; associations_creees: number; filiations_creees: number; filiations_reutilisees: number; elements_exclus: number; echecs: number }
export interface RecoveredOperation { operation_id: string; created_at?: string; etat: 'EN_ATTENTE' | 'EN_COURS' | 'TERMINEE' | 'ECHOUEE' | 'INTERROMPUE' | 'NON_CONFIRME'; cloturee?: boolean; code_echec?: string | null; resume?: { absences_attestees: number }; actions?: { reconcilier: boolean; reprendre: boolean; cloturer: boolean }; resultat?: MutationResult | null }
export interface MutationResult { compteurs?: InitializationCounts; operation_id: string; element_id?: string; personne_id?: string | null; operations?: { element_id: string; personne_id: string; action: string }[]; exclus?: { element_id: string; raison: string }[] }
export interface HistoryIdentity { nom: string | null; prenom: string | null }
export interface TreeHistory { acteur?: HistoryIdentity | null; ancienne_personne?: HistoryIdentity | null; nouvelle_personne?: HistoryIdentity | null; identites_reference?: 'ACTUELLE'; id: string; operation_id: string; acteur_id: string; action: string; element_id: string | null; avant: { personne_id?: string } | null; apres: { personne_id?: string } | null; motif: string | null; created_at: string }
