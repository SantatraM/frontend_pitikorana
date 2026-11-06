import { apiClient, ApiError } from './apiClient'
import type { ApiSuccess } from '../types/api'
import type { RecoveryStatus,RecoveryTicket,RecoveryAccount,RecoveryDetail,RecoveryList,RecoveryIssued } from '../types/passwordRecovery'
import type { Translator } from '../i18n/types'
const base='/api/recuperation'
export const recoveryGet=<T>(path:string,signal?:AbortSignal)=>apiClient<ApiSuccess<T>>(base+path,{signal})
export const recoveryPost=<T>(path:string,body:object)=>apiClient<ApiSuccess<T>>(base+path,{method:'POST',body,headers:{'X-Recovery-Intent':'reset'},retryAfterRefresh:false})
export async function recoveryAdminPost<T>(path:string,body:object){const proof=await recoveryGet<{token:string}>('/admin/csrf');if(!proof.data?.token)throw new Error('unavailable');return apiClient<ApiSuccess<T>>(base+path,{method:'POST',body,headers:{'X-Recovery-Intent':'reset','X-Recovery-CSRF':proof.data.token},retryAfterRefresh:false})}
export const recoveryConfiguration=(signal?:AbortSignal)=>recoveryGet<{email_active:boolean}>('/configuration',signal)
export const createRecovery=(body:object)=>recoveryPost<RecoveryTicket>('/demandes',body)
export const recoveryStatus=(reference:string,suivi:string)=>recoveryPost<RecoveryStatus>('/statut',{reference,suivi})
export const recoveryList=(query:string,signal?:AbortSignal)=>recoveryGet<RecoveryList>('/admin/demandes?'+query,signal)
export const recoveryDetail=(id:string,signal?:AbortSignal)=>recoveryGet<RecoveryDetail>('/admin/demandes/'+id,signal)
export const searchRecoveryAccounts=(query:string)=>recoveryGet<RecoveryAccount[]>('/admin/comptes?recherche='+encodeURIComponent(query))
export const recoveryAccount=(id:string)=>recoveryGet<RecoveryAccount>('/admin/comptes/'+id)
export const approveRecovery=(id:string,body:object)=>recoveryAdminPost<RecoveryStatus>('/admin/demandes/'+id+'/approuver',body)
export const refuseRecovery=(id:string,version:number)=>recoveryAdminPost<RecoveryStatus>('/admin/demandes/'+id+'/refuser',{version})
export const issueRecovery=(id:string,version:number)=>recoveryAdminPost<RecoveryIssued>('/admin/demandes/'+id+'/code',{version})
export function recoveryErrorText(error:unknown,t:Translator){if(error instanceof ApiError){switch(error.response?.code){case 'RECOVERY_RATE_LIMIT':return t('recovery.rateLimited');case 'RECOVERY_SELF_APPROVAL':return t('recovery.selfApproval');case 'RECOVERY_APPROVALS_REQUIRED':return t('recovery.needApprovals');case 'RECOVERY_IDENTITY_REQUIRED':return t('recovery.identityRequired');case 'RECOVERY_CONFLICT':return t('recovery.conflict');case 'RECOVERY_UNCERTAIN':return t('recovery.uncertain');case 'RECOVERY_EMAIL_NOT_CONFIGURED':return t('recovery.emailNotConfigured');case 'RECOVERY_ASSISTED_REQUIRED':return t('recovery.assistedRequired');case 'RECOVERY_PASSWORD_POLICY':return t('recovery.passwordPolicy');case 'RECOVERY_PASSWORD_INVALID':return t('recovery.passwordHelp');case 'RECOVERY_INVALID':return t('recovery.invalid');case 'RECOVERY_FORBIDDEN':return t('recovery.forbidden');}}return t('recovery.unavailable')}
