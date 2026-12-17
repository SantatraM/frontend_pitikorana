import {TetikasaTransparencyPage} from '../pages/public/TetikasaTransparencyPage'
import { TetikasaCashPage } from '../pages/public/TetikasaCashPage'
import { PasswordRecoveryPage } from '../pages/public/PasswordRecoveryPage'
import { PasswordRecoveryAdminPage } from '../pages/admin/PasswordRecoveryAdminPage'
import { DemandeInformationPage } from '../pages/public/DemandeInformationPage'
import { DemandesInformationPage } from '../pages/admin/DemandesInformationPage'
import { DemandeInformationDetailPage } from '../pages/admin/DemandeInformationDetailPage'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { TononakoPage } from '../pages/public/TononakoPage'
import { TetikasaParticipationsPage } from '../pages/public/TetikasaParticipationsPage'
import { TetiaranaLayout } from '../components/tetiarana/Shared'

import {GenealogyCorrectionsPage} from '../pages/tetiarana/GenealogyCorrectionsPage'

import { TetiaranaAdmin } from '../pages/tetiarana/TetiaranaAdmin'
import { TetiaranaInitialization } from '../pages/tetiarana/TetiaranaInitialization'
import { AppLayout } from '../components/layout/AppLayout'
import { PersonnesLayout } from '../components/layout/PersonnesLayout'
import { AdminLayout } from '../components/admin/AdminLayout'
import { MembreLayout } from '../components/membre/MembreLayout'
import { TableauDeBordAdminPage } from '../pages/admin/TableauDeBordAdminPage'
import { DemandesInscriptionPage } from '../pages/admin/DemandesInscriptionPage'
import { DemandeInscriptionDetailPage } from '../pages/admin/DemandeInscriptionDetailPage'
import { ReferentielsPage } from '../pages/admin/ReferentielsPage'
import { UtilisateursPage } from '../pages/admin/UtilisateursPage'
import { MonProfilAdminPage } from '../pages/admin/MonProfilAdminPage'
import {TetikasaHabilitationsPage} from '../pages/public/TetikasaHabilitationsPage'
import {TetikasaReceptionMeansPage} from '../pages/public/TetikasaReceptionMeansPage'
import { MonPinPage } from '../pages/admin/MonPinPage'
import { ModifierMonProfilAdminPage } from '../pages/admin/ModifierMonProfilAdminPage'
import { TableauDeBordMembrePage } from '../pages/membre/TableauDeBordMembrePage'
import { MonProfilMembrePage } from '../pages/membre/MonProfilMembrePage'
import { ModifierMonProfilMembrePage } from '../pages/membre/ModifierMonProfilMembrePage'
import { ConnexionPage } from '../pages/public/ConnexionPage'
import { AccueilPublicPage, BienvenuePage, PresentationPublicPage } from '../pages/public/AccueilPublicPages'
import { InitialisationPage } from '../pages/public/InitialisationPage'
import { InscriptionPage } from '../pages/public/InscriptionPage'
import { NotFoundPage } from '../pages/public/NotFoundPage'
import { SuiviInscriptionPage } from '../pages/public/SuiviInscriptionPage'
import { TetiaranaPeoplePage,LegacyPeopleEntry } from '../pages/tetiarana/TetiaranaPeoplePage'
import {TetiaranaPersonPage,TetiaranaPersonAlias} from '../pages/tetiarana/TetiaranaPersonPage'
import {TetiaranaFamilyEntry} from '../pages/tetiarana/TetiaranaFamilyEntry'
import { PersonnesSansComptePage } from '../pages/public/PersonnesSansComptePage'

import { PersonneModifierPage } from '../pages/public/PersonneModifierPage'
import {TetiaranaAdministration} from '../pages/tetiarana/TetiaranaAdministration'
import { PersonneFoyerPage } from '../pages/public/PersonneFoyerPage'
import { PersonneNouvellePage } from '../pages/public/PersonneNouvellePage'
import { BrancheFamilialePage } from '../pages/public/BrancheFamilialePage'
import { BranchesFamilialesPage } from '../pages/public/BranchesFamilialesPage'
import { AlahadinTaranakaPage } from '../pages/public/AlahadinTaranakaPage'
import { AlahadinTaranakaDetailPage } from '../pages/public/AlahadinTaranakaDetailPage'
import { SosoKevitraListPage } from '../pages/public/SosoKevitraListPage'
import { MesSosoKevitraPage } from '../pages/public/MesSosoKevitraPage'
import { SosoKevitraFormPage } from '../pages/public/SosoKevitraFormPage'
import { SosoKevitraDetailPage } from '../pages/public/SosoKevitraDetailPage'
import { SosoKevitraGestionPage } from '../pages/public/SosoKevitraGestionPage'
import { TetikasaDetailPage } from '../pages/public/TetikasaDetailPage'
import { TetikasaListPage } from '../pages/public/TetikasaListPage'
import { TetikasaCreatePage } from '../pages/public/TetikasaCreatePage'
import { TetikasaEditPage } from '../pages/public/TetikasaEditPage'
import { FandraisanAnjaraPage } from '../pages/public/FandraisanAnjaraPage'
import { FandraisanAnjaraRazambeDetailPage } from '../pages/public/FandraisanAnjaraRazambeDetailPage'
import { FandraisanAnjaraListPage } from '../pages/public/FandraisanAnjaraListPage'
import { FandraisanAnjaraCreatePage } from '../pages/public/FandraisanAnjaraCreatePage'
import { FandraisanAnjaraDetailPage } from '../pages/public/FandraisanAnjaraDetailPage'
import { ProtectedRoute } from './ProtectedRoute'
import { RoleRoute } from './RoleRoute'
import { useAuth } from '../hooks/useAuth'
import { isBusinessManagerRole } from '../types/auth'
import { VaovaoListPage } from '../pages/vaovao/VaovaoListPage'
import { VaovaoEditorPage } from '../pages/vaovao/VaovaoEditorPage'
import { VaovaoDetailPage } from '../pages/vaovao/VaovaoDetailPage'
import { VaovaoHistoryPage } from '../pages/vaovao/VaovaoHistoryPage'
import { VaovaoPublicationsPage } from '../pages/vaovao/VaovaoPublicationsPage'
import { VaovaoNotificationsPage } from '../pages/vaovao/VaovaoNotificationsPage'
import { VaovaoStatisticsPage } from '../pages/vaovao/VaovaoStatisticsPage'
import { VAOVAO_STATISTICS_ENABLED } from '../components/vaovao/vaovaoScope'

function RootRedirect() {
  const { user, isLoading } = useAuth()

  if (isLoading) return <main className="auth-loading" aria-live="polite">Vérification de la session…</main>
  if (!user) return <BienvenuePage />
  return <Navigate to={isBusinessManagerRole(user.compte.role) ? '/admin' : '/membre'} replace />
}
export function AppRouter() {
  return <BrowserRouter><Routes><Route element={<AppLayout />}>
    <Route index element={<RootRedirect />} />
    <Route path="accueil" element={<AccueilPublicPage />} />
    <Route path="presentation" element={<PresentationPublicPage />} />
    {['mot-de-passe-oublie','recuperation/demande','recuperation/statut','recuperation/code','recuperation/email','nouveau-mot-de-passe'].map(path=><Route key={path} path={path} element={<PasswordRecoveryPage key={path}/>}/>)}
    <Route path="connexion" element={<ConnexionPage />} />
    <Route path="initialisation" element={<InitialisationPage />} />
    <Route path="inscription" element={<InscriptionPage />} />
    <Route path="suivi-inscription" element={<SuiviInscriptionPage />} />
    <Route element={<PersonnesLayout />}><Route path="demande-information" element={<DemandeInformationPage />} /></Route>
    <Route element={<ProtectedRoute />}>
      <Route element={<PersonnesLayout />}>
        <Route path="personnes" element={<LegacyPeopleEntry/>} />
        <Route element={<RoleRoute role={["ADMIN", "PASTEUR"]} />}><Route path="personnes/sans-compte" element={<PersonnesSansComptePage />} /></Route>
        <Route path="personnes/:id/arbre" element={<TetiaranaPersonAlias treeDefault/>} />
        <Route path="personnes/:id/foyer" element={<PersonneFoyerPage />} />
        <Route path="personnes/:id" element={<TetiaranaPersonAlias/>} />
        <Route path="alahadin-taranaka" element={<AlahadinTaranakaPage />} />
        <Route path="alahadin-taranaka/:id" element={<AlahadinTaranakaDetailPage />} />
        <Route path="soso-kevitra" element={<SosoKevitraListPage />} />
        <Route path="soso-kevitra/mes" element={<MesSosoKevitraPage />} />
        <Route path="soso-kevitra/nouveau" element={<SosoKevitraFormPage />} />
        <Route path="soso-kevitra/:id/modifier" element={<SosoKevitraFormPage />} />
        <Route path="soso-kevitra/a-traiter" element={<SosoKevitraGestionPage />} />
        <Route path="soso-kevitra/:id" element={<SosoKevitraDetailPage />} />
        <Route path="vaovao" element={<VaovaoPublicationsPage />} />
        <Route path="vaovao/archives" element={<VaovaoPublicationsPage archives />} />
        <Route path="vaovao/statistiques" element={VAOVAO_STATISTICS_ENABLED ? <VaovaoStatisticsPage /> : <Navigate to="/vaovao" replace />} />
        <Route path="vaovao/notifications" element={<VaovaoNotificationsPage />} />
        <Route path="vaovao/publications/:id" element={<VaovaoDetailPage published />} />
        <Route path="vaovao/mes" element={<VaovaoListPage />} />
        <Route path="vaovao/nouveau" element={<VaovaoEditorPage />} />
        <Route path="vaovao/:id/modifier" element={<VaovaoEditorPage />} />
        <Route path="vaovao/:id" element={<VaovaoDetailPage />} />
        <Route element={<RoleRoute role={["ADMIN", "PASTEUR"]} />}>
          <Route path="vaovao/admin" element={<VaovaoListPage administrative />} />
          <Route path="vaovao/admin/:id/soumissions/:numero" element={<VaovaoDetailPage administrative />} />
          <Route path="vaovao/admin/:id/historique" element={<VaovaoHistoryPage />} />
        </Route>
        <Route path="branches" element={<BranchesFamilialesPage />} />
        <Route element={<TetiaranaLayout />}>
          <Route path="tetiarana" element={<TetiaranaPeoplePage/>} />
          <Route path="tetiarana/personnes/:id" element={<TetiaranaPersonPage/>} />
          <Route path="tetiarana/corrections" element={<GenealogyCorrectionsPage />} />
          <Route path="tetiarana/:id" element={<TetiaranaFamilyEntry/>} />
          <Route element={<RoleRoute role={["ADMIN", "PASTEUR"]} />}>
            <Route path="tetiarana/gestion" element={<TetiaranaAdmin />} /><Route path="tetiarana/administration" element={<TetiaranaAdministration/>}/>
            <Route path="tetiarana/initialisation" element={<TetiaranaInitialization />} />
          </Route>
        </Route>
        <Route path="tetikasa" element={<TetikasaListPage />} />
        <Route element={<RoleRoute role={["ADMIN", "PASTEUR"]} />}><Route path="tetikasa/habilitations" element={<TetikasaHabilitationsPage/>}/><Route path="tetikasa/moyens-reception" element={<TetikasaReceptionMeansPage/>}/></Route>
        <Route path="tetikasa/tononako" element={<TononakoPage />} />


        <Route path="tetikasa/mangarahara/:vue" element={<TetikasaTransparencyPage />} />
        <Route path="tetikasa/finances" element={<TetikasaCashPage />} />
        <Route path="tetikasa/participations" element={<TetikasaParticipationsPage />} />
        <Route path="tetikasa/participations/gestion" element={<TetikasaParticipationsPage gestion />} />
        <Route path="tetikasa/:idProjet/participer" element={<TetikasaParticipationsPage />} />
        <Route element={<RoleRoute role={["ADMIN", "PASTEUR", "BUREAU_ZANAKA_AMPIELEZANA"]} />}><Route path="tetikasa/nouveau" element={<TetikasaCreatePage />} /></Route>
        <Route path="tetikasa/:id" element={<TetikasaDetailPage />} />
        <Route path="tetikasa/:id/modifier" element={<TetikasaEditPage />} />
        <Route path="fandraisan-anjara" element={<FandraisanAnjaraPage />} />
        <Route path="fandraisan-anjara/liste" element={<FandraisanAnjaraListPage />} />
        <Route element={<RoleRoute role={["ADMIN", "PASTEUR", "BUREAU_ZANAKA_AMPIELEZANA"]} />}><Route path="fandraisan-anjara/nouvelle" element={<FandraisanAnjaraCreatePage />} /></Route>
        <Route path="fandraisan-anjara/razambe/non-determine" element={<FandraisanAnjaraRazambeDetailPage nonDetermine />} />
        <Route path="fandraisan-anjara/razambe/:id" element={<FandraisanAnjaraRazambeDetailPage />} />
        <Route path="fandraisan-anjara/:id" element={<FandraisanAnjaraDetailPage />} />
        <Route path="branches/:id_element" element={<BrancheFamilialePage />} />
        <Route path="personnes/nouvelle" element={<PersonneNouvellePage />} />
        <Route path="personnes/:id/modifier" element={<PersonneModifierPage />} />
      </Route>
    </Route>
    <Route element={<ProtectedRoute />}>
      <Route element={<RoleRoute role="MEMBRE" />}><Route element={<MembreLayout />}><Route path="membre" element={<TableauDeBordMembrePage />} /><Route path="membre/profil" element={<MonProfilMembrePage />} /><Route path="membre/profil/modifier" element={<ModifierMonProfilMembrePage />} /></Route></Route>
      <Route element={<RoleRoute role={["ADMIN", "PASTEUR", "BUREAU_ZANAKA_AMPIELEZANA"]} />}><Route element={<AdminLayout />}><Route path="admin" element={<TableauDeBordAdminPage />} /><Route path="admin/profil" element={<MonProfilAdminPage />} /><Route path="admin/profil/modifier" element={<ModifierMonProfilAdminPage />} /><Route element={<RoleRoute role={["ADMIN", "PASTEUR"]} />}><Route path="admin/profil/pin" element={<MonPinPage />} /><Route path="admin/demandes-information" element={<DemandesInformationPage />} /><Route path="admin/demandes-information/:id" element={<DemandeInformationDetailPage />} /></Route><Route path="admin/demandes-inscription" element={<DemandesInscriptionPage />} /><Route path="admin/demandes-inscription/:id" element={<DemandeInscriptionDetailPage />} /><Route element={<RoleRoute role="ADMIN" />}><Route path="admin/reinitialisations" element={<PasswordRecoveryAdminPage/>}/><Route path="admin/reinitialisations/:id" element={<PasswordRecoveryAdminPage/>}/><Route path="admin/referentiels" element={<ReferentielsPage />} /><Route path="utilisateurs" element={<UtilisateursPage />} /></Route></Route></Route>
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Route></Routes></BrowserRouter>
}


