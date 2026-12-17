export type TononaNature = 'LELA_VOLA' | 'FITAOVANA_ZAVATRA' | 'ASA_FAHAIZA_MANAO' | 'FITATERANA' | 'HAFA'
export interface TononaValues {
  nature: TononaNature
  montant: string | null
  designation: string | null
  quantite: string | null
  unite: string | null
  description: string | null
  date_prevue: string | null
  id_ressource: string | null
  id_ligne_budget: string | null
}
export interface Tonona extends TononaValues {
  id: string; reference: string; id_tetikasa: string; devise: string | null
  statut: 'EN_ATTENTE' | 'PARTIELLEMENT_REALISE' | 'REALISE' | 'ANNULE'; revision: number; motif_annulation: string | null
  realise_montant?: string | null; realise_quantite?: string | null; reliquat?:string|null; reliquat_annule?:boolean; peut_modifier?:boolean; peut_annuler?:boolean
  date_creation: string; date_modification: string
  projet: { id: string; titre: string | null; statut: string | null }
}
export interface TononaDetail extends Tonona {
  historique: Array<{action:'CREATION'|'MODIFICATION'|'ANNULATION'|'REALISATION';donnees_avant:(TononaValues & Partial<Tonona>)|null;donnees_apres:TononaValues & Partial<Tonona>;id_compte_acteur:string;date_action:string;revision:number}>
}
