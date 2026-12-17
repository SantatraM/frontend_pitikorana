import type {TononaNature} from './tonona'
export interface FinanceContext {
 gestionnaire:boolean;pin_eligible:boolean
 historique_habilitations:Array<{action:string;date_action:string;id_acteur:string;donnees_avant:unknown;donnees_apres:unknown}>
 habilitations:Array<{id:string;id_compte:string;nom:string;prenom:string|null;perimetre:'EGLISE'|'ZA';etat:'ACTIF'|'REVOQUE';revision:number}>
 comptes_reception:Array<{id:string;libelle:string;perimetre:'EGLISE'|'ZA'}>
}
export interface Reception {
 confirmateur_nom?:string|null;validateur_nom?:string|null;date_confirmation?:string;date_validation?:string|null
 preuve_reception?:{precision_moyen?:string};destination_snapshot?:{libelle?:string|null}
 annulation_rectificative:boolean
 id:string;reference:string;statut:'A_VALIDER'|'A_CORRIGER'|'REFUSEE'|'VALIDEE';revision:number
 montant:string|null;quantite:string|null;unite:string|null;prix_unitaire:string|null;valeur_non_monetaire:string|null;source_valeur:string|null
 date_reception:string;id_confirmateur:string;id_corrigee:string|null;reference_recu:string|null;reference_externe:string|null;mode:string|null;motif_decision:string|null
 id_compte_reception:string|null
}
export interface ParticipationDetail {
 id_ligne_budget?:string|null;objet_flux?:string;statut?:string
 precision_moyen?:string|null
 date_declaree:string;intermediaire:string|null
 devise:string;tonona_revision:number|null;tonona_statut:string|null
 id:string;reference:string;id_projet:string|null;id_tonona:string|null;id_contributeur:string|null;contributeur:string
 tonona_non_quantifiee:boolean
 nature:TononaNature;montant_declare:string|null;quantite_declaree:string|null;unite:string|null;description:string|null;designation:string|null
 mode:string|null;reference_externe_declaree:string|null;id_compte_reception:string|null
 projet:{titre:string|null;perimetre_financier:string|null;statut?:string;cloture_etat?:string};permissions:{confirmer:boolean;valider:boolean};receptions:Reception[]
 pieces:Array<{id:string;nom:string;id_auteur:string;mime:string;taille:number}>
 historique:Array<{action:string;date_action:string;donnees_avant:unknown;donnees_apres:unknown}>
}
export interface ParticipationFilters{categorie?:string;q?:string;contributeur?:string;reference?:string;projet_texte?:string;nature?:string;mode?:string;statut?:string;du?:string;au?:string}
export interface ReceptionSummary{id:string;reference:string;statut:string;montant:string|null;quantite:string|null;unite:string|null;mode:string|null;reference_externe:string|null;reference_recu:string|null;id_corrigee:string|null;annulation_rectificative:boolean;version_officielle:boolean}
export interface ParticipationRow {id:string;reference:string;id_projet:string|null;titre:string|null;nature:TononaNature;statut:string;date_creation:string;officielle:boolean;date_declaree?:string;contributeur?:string|null;devise?:string;mode?:string|null;montant_declare?:string|null;quantite_declaree?:string|null;unite?:string|null;reference_externe_declaree?:string|null;receptions_resume?:ReceptionSummary[]}
export interface ReceiptSnapshot {reference:string;participation:string;contributeur:string;projet:string|null;nature:TononaNature;montant:string|null;quantite:string|null;unite:string|null;valeur_non_monetaire:string|null;devise:string;date_reception:string;date_validation?:string;correction_de:string|null}
export interface PersonalReceipt {id:string;reference_recu:string;recu_snapshot:ReceiptSnapshot;date_validation:string}
export interface ProjectTotals {monnaie:string;valeur_non_monetaire:string;valeurs_inconnues:number;receptions:number}
