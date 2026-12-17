export const receptionModes=['ESPECES','MVOLA','ORANGE_MONEY','AIRTEL_MONEY','VIREMENT_BANCAIRE','CHEQUE','AUTRE'] as const
export type ReceptionMode=typeof receptionModes[number]
export type ReceptionScope='EGLISE'|'ZA'
export interface ReceptionMean{mode:ReceptionMode;perimetre:ReceptionScope;actif:boolean;revision:number}
export interface ReceptionDestination{id:string;libelle:string;mode:ReceptionMode;perimetre:ReceptionScope;devise:string|null;titulaire:string|null;coordonnees_publiques:string|null;instructions:string|null;publie:boolean}
export interface ManagedReceptionDestination extends ReceptionDestination{identifiant_prive:string;actif:boolean;revision:number;id_decision:string|null}
export interface DestinationData{libelle:string;mode:ReceptionMode;perimetre:ReceptionScope;devise:string|null;titulaire:string;identifiant_prive:string;coordonnees_publiques:string|null;instructions:string|null;actif:boolean;publie:boolean}
export interface ReceptionProposal{id:string;type:'MOYEN'|'DESTINATION';id_destination:string|null;mode:ReceptionMode;perimetre:ReceptionScope;revision_cible:number|null;avant:Record<string,unknown>|null;donnees:Record<string,unknown>;motif:string;id_auteur:string;personne_auteur:string;date_creation:string;statut:'A_VALIDER'|'VALIDEE'|'REFUSEE';id_validateur:string|null;personne_validateur:string|null;motif_decision:string|null;date_decision:string|null;revision:number}
export interface ReceptionConfigHistory{id:string;id_proposition:string;action:'PROPOSEE'|'VALIDEE'|'REFUSEE';id_acteur:string;avant:Record<string,unknown>|null;apres:Record<string,unknown>;date_action:string}
