export interface VaovaoAuthorIdentity { nom: string | null; prenom: string | null }
export const VAOVAO_STATUSES = ['BROUILLON', 'EN_ATTENTE', 'A_CORRIGER', 'REFUSE', 'PUBLIE', 'ARCHIVE'] as const
export type VaovaoStatus = typeof VAOVAO_STATUSES[number]
export type VaovaoDecision = 'approbation' | 'refus' | 'correction'
export type VaovaoAction = 'SOUMISSION' | 'PUBLICATION' | 'REFUS' | 'CORRECTION' | 'SUPPRESSION' | 'ARCHIVAGE'
export interface VaovaoFragment { texte: string; marques?: ('gras' | 'italique')[]; lien?: string }
export type VaovaoBlock =
  | { type: 'paragraphe' | 'citation'; fragments: VaovaoFragment[] }
  | { type: 'titre'; niveau: 2 | 3 | 4; fragments: VaovaoFragment[] }
  | { type: 'liste'; ordonnee: boolean; elements: { blocs: VaovaoBlock[] }[] }
  | { type: 'image'; idMedia: string; legende?: string }
  | { type: 'piece_jointe'; idMedia: string; legende?: string }
export interface VaovaoContent { version: 1; blocs: VaovaoBlock[] }
export interface VaovaoFields {
  titre: string | null; resume: string | null; contenu: VaovaoContent | null
  id_langue: string | null; id_categorie: string | null
}
export interface VaovaoMedia {
  id: string; type_media: 'IMAGE' | 'PDF'; type_mime: string; taille_octets: number | string
  nom_fichier: string; ordre: number; texte_alternatif: string | null
}
export interface VaovaoItem extends Omit<VaovaoFields, 'contenu'> {
  auteur?: VaovaoAuthorIdentity | null
  id: string; statut: VaovaoStatus; revision: number; numero_derniere_soumission: number | null
  date_creation: string; date_modification: string; date_publication: string | null
  date_archivage_prevue: string | null; date_archivage: string | null
  actions: { modifier: boolean; supprimer: boolean; supprimer_pin_requis?: boolean }
}
export interface VaovaoArticle extends VaovaoItem {
  contenu: VaovaoContent | null; id_compte_auteur: string; numero_soumission: number | null
  source: 'COPIE_TRAVAIL' | 'SOUMISSION'; medias: VaovaoMedia[]
  categorie_libelle?: string; categorie_code?: string
}
export interface VaovaoPublication {
  auteur?: VaovaoAuthorIdentity | null
  id: string; statut: 'PUBLIE' | 'ARCHIVE'; revision: number; numero_soumission: number
  titre: string; resume: string; id_langue: string; id_categorie: string; langue_code: 'fr' | 'mg'
  categorie_code: string; categorie_libelle: string; date_publication: string; date_archivage: string | null
}
export interface VaovaoPublicationFilters { q: string; categorie: string; langue: string; du: string; au: string }
export interface VaovaoPublicationList { articles: VaovaoPublication[]; pagination: VaovaoPagination }
export interface VaovaoReasons {
  decisions: { numero_soumission: number; action: 'REFUS' | 'CORRECTION'; motif: string; date_action: string }[]
  pagination: VaovaoPagination
}
export type VaovaoCommentState = 'A_MODERER' | 'VALIDE' | 'MASQUE'
export type VaovaoCommentAction = 'VALIDER' | 'MASQUER'
export interface VaovaoComment {
  id: string; contenu: string; etat: VaovaoCommentState; revision: number
  date_publication: string; auteur_est_moi: boolean
  actions: { valider: boolean; masquer: boolean }
}
export interface VaovaoCommentsList { commentaires: VaovaoComment[]; pagination: VaovaoPagination }
export interface VaovaoFeature {
  id_article: string; revision_article: number
  periode: { revision: number; date_debut: string; date_fin: string; date_arret: string | null } | null
}
export type VaovaoNotificationType = 'SOUMISSION' | 'PUBLICATION' | 'REFUS' | 'CORRECTION'
export interface VaovaoNotification {
  id: string; id_article: string; type: VaovaoNotificationType; numero_soumission: number
  date_creation: string; date_lecture: string | null; revision: number
}
export interface VaovaoNotificationsList { notifications: VaovaoNotification[]; pagination: VaovaoPagination }
export interface VaovaoCategory { id: string; code: string; ordre: number; libelle: string }
export interface VaovaoPagination { page: number; limit: number; total: number; total_pages: number }
export interface VaovaoList { articles: VaovaoItem[]; pagination: VaovaoPagination }
export interface VaovaoPendingItem {
  auteur?: VaovaoAuthorIdentity | null
  id: string; id_compte_auteur: string; statut: 'EN_ATTENTE'; revision: number; numero_soumission: number
  titre: string; resume: string; id_langue: string; id_categorie: string; date_soumission: string
  categorie_code: string; categorie_libelle: string
}
export interface VaovaoPendingList { articles: VaovaoPendingItem[]; pagination: VaovaoPagination }
export interface VaovaoEvent {
  id: string; id_article: string; id_compte_acteur: string | null; numero_soumission: number | null
  revision_article: number; action: VaovaoAction; statut_avant: VaovaoStatus; statut_apres: VaovaoStatus
  motif: string | null; date_action: string
}
export interface VaovaoHistory {
  id_article: string; statut: VaovaoStatus; date_suppression: string | null
  evenements: VaovaoEvent[]; pagination: VaovaoPagination
}
export interface VaovaoDecisionResult {
  id: string; statut: VaovaoStatus; revision: number; numero_derniere_soumission: number
  date_modification: string; date_publication: string | null; date_archivage_prevue: string | null
}
export interface VaovaoStatisticsFilters { du: string; au: string; categorie: string }
export interface VaovaoStatisticsCounts { articles: number; consultations: number | null; commentaires: number | null }
export interface VaovaoStatisticsArticle extends Omit<VaovaoStatisticsCounts, 'articles'> {
  id: string; titre: string; statut: 'PUBLIE' | 'ARCHIVE'
  id_categorie: string; categorie_libelle: string; date_publication: string
}
export interface VaovaoStatistics {
  totaux: VaovaoStatisticsCounts
  categories: (VaovaoStatisticsCounts & { id_categorie: string; libelle: string })[]
  periodes: (VaovaoStatisticsCounts & { mois: string })[]
  articles: VaovaoStatisticsArticle[]
  disponibilite: { consultations: boolean; commentaires: boolean }
}
