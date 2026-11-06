export type RecoveryState='EN_ATTENTE'|'APPROUVEE'|'CODE_EMIS'|'AUTORISEE'|'EN_EXECUTION'|'UTILISEE'|'REFUSEE'|'EXPIREE'|'BLOQUEE'|'ANNULEE'|'A_RECONCILIER'
export interface RecoveryStatus {reference:string;etat:RecoveryState;date_creation:string;date_modification:string}
export interface RecoveryTicket extends RecoveryStatus {suivi:string}
export interface RecoveryAccount {id:string;nom:string;prenom:string|null;role:string;statut:string;telephone_auth?:string|null;telephone_confirme?:boolean}
export interface RecoveryDetail extends RecoveryStatus {declaration:Record<string,string>;code_version:number;code_expiration:string|null;essais:number;cible:RecoveryAccount|null;approbations:{id_admin:string;methode:string;note:string|null;date_verification:string}[];approbations_requises:number;historique:{id:string;action:string;date_creation:string;id_admin:string|null}[]}
export interface RecoveryList {demandes:{id:string;declaration:Record<string,string>;etat:RecoveryState;date_creation:string;date_modification:string;date_purge:string|null}[];page:number;total:number;total_pages:number}
export interface RecoveryIssued {reference:string;code:string;expiration:string;version:number}
export interface RecoveryOperation {id:string;etat:'EN_EXECUTION'|'TERMINEE'|'REFUSEE'|'A_RECONCILIER'}
