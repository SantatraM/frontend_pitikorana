import { tetiaranaFr } from '../../i18n/tetiarana'
import type { TranslationKey } from '../../i18n/types'
export function actionKey(action: string): TranslationKey { return action === 'PERSONNE_CREEE_ASSOCIEE' ? 'tetiarana.personCreatedAssociated' : action in tetiaranaFr.actions ? `tetiarana.actions.${action}` as TranslationKey : 'tetiarana.unknown' }
export function reasonKey(reason: string | null): TranslationKey { return reason && reason in tetiaranaFr.reasons ? `tetiarana.reasons.${reason}` as TranslationKey : 'tetiarana.unknown' }
