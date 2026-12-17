import {financeGet} from './tetikasaParticipation'
import type {ReceptionMean,ReceptionDestination,ManagedReceptionDestination,ReceptionProposal,ReceptionConfigHistory,ReceptionScope} from '../types/tetikasaReception'
export const getReceptionMeans=(scope:ReceptionScope)=>financeGet<ReceptionMean[]>('/moyens?perimetre='+scope)
export const getReceptionDestinations=(scope:ReceptionScope)=>financeGet<ReceptionDestination[]>('/destinations?perimetre='+scope)
export const getManagedReceptionDestinations=(scope:ReceptionScope)=>financeGet<ManagedReceptionDestination[]>('/destinations?gestion=1&perimetre='+scope)
export const getReceptionProposals=(page=1)=>financeGet<{items:ReceptionProposal[];page:number}>('/configuration/propositions?page='+page)
export const getReceptionConfigHistory=(page=1)=>financeGet<{items:ReceptionConfigHistory[];page:number}>('/configuration/historique?page='+page)
