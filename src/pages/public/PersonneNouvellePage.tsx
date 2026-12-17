import "./PersonReviewPresentation.css";
import "./PersonProfilePresentation.css";
import { House, Image, Link2, Mail, MapPin, MessageCircle, PencilLine, Phone, UserRound, Award, BriefcaseBusiness, Camera, Star, Trash2, Upload, ArrowLeft, ArrowRight, Check, Eye, Info, List, Network, Plus, Search, UserPlus, X } from "lucide-react";
import "./PersonRelationModal.css";
import { IdentityStageHeading, IdentitySection, IdentityControl } from "./PersonIdentityPresentation";
import { PersonModeScreen } from "./PersonModeScreen";
import { PersonSearchScreen } from "./PersonSearchScreen";
import { useEffect, useRef, useState, type FormEvent, type ReactNode, type Dispatch, type SetStateAction } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../api/apiClient";
import { errorText } from "../../components/tetiarana/hooks";
import { rechercherPersonnesInscription } from "../../api/demandesInscription";
import { createPersonne, createPersonneComplete } from "../../api/personnes";
import { uploadPhotoPersonne } from "../../api/photosPersonne";
import { loadPersonCatalogReferences, loadPersonCoreReferences } from "../../api/personFormReferences";
import {
  type ElementReference,
  type LienReference,
  type PaysReference,
  type RegionReference,
  type SexeReference,
  type StatutReference,
  type TypeElementReference,
  type VilleReference,
} from "../../api/referentielsInscription";
import { BranchCreateModal, type BranchType, type FamilyProposal } from "../../components/branches/BranchCreateModal";
import { useLanguage } from "../../hooks/useLanguage";
import type { PersonneRecherchee } from "../../types/demandeInscription";
import type { TypeRelation } from "../../types/relationsPersonne";
import type {
  Activite,
  CentreInteret,
  Competence,
  DomaineActivite,
} from "../../types/adminReferentiels";

type Stage =
  "search" | "mode" | "guided" | "profile" | "validation" | "grouped";
type RelationModalStep = "search" | "provisional" | "define";
type DraftRelation = { person: PersonneRecherchee; typeId: string };
type ProvisionalDraft = Pick<
  Draft,
  | "nom"
  | "prenom"
  | "nom_usage"
  | "autres_appellations"
  | "id_sexe"
  | "id_statut"
  | "date_naissance"
  | "annee_naissance"
  | "lieu_naissance"
>;
type Confidentialite = Record<
  "email" | "facebook" | "telephone" | "whatsapp" | "adresse" | "photo",
  "PRIVE" | "MEMBRES"
>;
type Draft = {
  nom: string;
  prenom: string;
  nom_usage: string;
  autres_appellations: string;
  id_sexe: string;
  id_statut: string;
  date_naissance: string;
  annee_naissance: string;
  lieu_naissance: string;
  date_deces: string;
  annee_deces: string;
  adresse: string;
  id_pays: string;
  id_region: string;
  id_ville: string;
  id_lien: string;
  id_razambe: string;
  id_taranaka: string;
  id_sampana: string;
  telephone: string;
  whatsapp: string;
  email: string;
  facebook: string;
  lien_facebook: string;
  relations: DraftRelation[];
  activites: {
    id_activite: string;
    lieu_travail: string | null;
    etude_en_cours: string | null;
    formations: string | null;
    experience_anterieur: string | null;
    diplome_ou_apprentissage: string | null;
  }[];
  competences: { id_competence: string; partageable: boolean }[];
  centres: { id_centre_interet: string }[];
  confidentialite: Confidentialite;
  photo: File | null;
};
const defaultConfidentialite: Confidentialite = {
  email: "PRIVE",
  facebook: "PRIVE",
  telephone: "PRIVE",
  whatsapp: "PRIVE",
  adresse: "PRIVE",
  photo: "PRIVE",
};
const emptyDraft: Draft = {
  nom: "",
  prenom: "",
  nom_usage: "",
  autres_appellations: "",
  id_sexe: "",
  id_statut: "",
  date_naissance: "",
  annee_naissance: "",
  lieu_naissance: "",
  date_deces: "",
  annee_deces: "",
  adresse: "",
  id_pays: "",
  id_region: "",
  id_ville: "",
  id_lien: "",
  id_razambe: "",
  id_taranaka: "",
  id_sampana: "",
  telephone: "",
  whatsapp: "",
  email: "",
  facebook: "",
  lien_facebook: "",
  relations: [],
  activites: [],
  competences: [],
  centres: [],
  confidentialite: defaultConfidentialite,
  photo: null,
};
const emptyProvisional: ProvisionalDraft = {
  nom: "",
  prenom: "",
  nom_usage: "",
  autres_appellations: "",
  id_sexe: "",
  id_statut: "",
  date_naissance: "",
  annee_naissance: "",
  lieu_naissance: "",
};

const isSupportedPhoto = (file: File) =>
  ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
  file.size <= 5 * 1024 * 1024;

const formatFileSize = (size: number) => {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} Ko`;
  return `${(size / (1024 * 1024)).toFixed(1)} MiB`;
};

const text = (person: PersonneRecherchee) =>
  [person.nom, person.prenom].filter(Boolean).join(" ");
const initials = (person: PersonneRecherchee) =>
  `${person.nom[0] ?? ""}${person.prenom?.[0] ?? ""}`.toUpperCase();
function refLabel(
  item: {
    traductions?: { libelle: string; langue?: { code: string } | null }[];
    nom?: string;
    libelle?: string;
    code?: string;
  },
  language: string,
) {
  return (
    item.traductions?.find((x) => x.langue?.code === language)?.libelle ??
    item.traductions?.[0]?.libelle ??
    item.nom ??
    item.libelle ??
    item.code ??
    "—"
  );
}

export function PersonneNouvellePage() {
  const { t, language } = useLanguage();
  const [stage, setStage] = useState<Stage>("search");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [sexes, setSexes] = useState<SexeReference[]>([]);
  const [statuts, setStatuts] = useState<StatutReference[]>([]);
  const [liens, setLiens] = useState<LienReference[]>([]);
  const [elements, setElements] = useState<ElementReference[]>([]);
  const [typesElement, setTypesElement] = useState<TypeElementReference[]>([]);
  const [pays, setPays] = useState<PaysReference[]>([]);
  const [regions, setRegions] = useState<RegionReference[]>([]);
  const [villes, setVilles] = useState<VilleReference[]>([]);
  const [types, setTypes] = useState<TypeRelation[]>([]);
  const [domains, setDomains] = useState<DomaineActivite[]>([]);
  const [activities, setActivities] = useState<Activite[]>([]);
  const [skills, setSkills] = useState<Competence[]>([]);
  const [interests, setInterests] = useState<CentreInteret[]>([]);
  const [activityDomain, setActivityDomain] = useState("");
  const [activitySearch, setActivitySearch] = useState("");
  const [skillSearch, setSkillSearch] = useState("");
  const [interestSearch, setInterestSearch] = useState("");
  const [activitiesExpanded, setActivitiesExpanded] = useState(false);
  const [skillsExpanded, setSkillsExpanded] = useState(false);
  const [interestsExpanded, setInterestsExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PersonneRecherchee[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [modalStep, setModalStep] = useState<RelationModalStep>("search");
  const [relationQuery, setRelationQuery] = useState("");
  const [relationResults, setRelationResults] = useState<PersonneRecherchee[]>(
    [],
  );
  const [relationSearched, setRelationSearched] = useState(false);
  const [selected, setSelected] = useState<PersonneRecherchee | null>(null);
  const [typeId, setTypeId] = useState("");
  const [relationError, setRelationError] = useState<string | null>(null);
  const [provisional, setProvisional] =
    useState<ProvisionalDraft>(emptyProvisional);
  const [creatingProvisional, setCreatingProvisional] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [creatingComplete, setCreatingComplete] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [pendingFamily,setPendingFamily]=useState<FamilyProposal|null>(null);
  const completeActive=useRef(false);
  const frozenComplete=useRef<Parameters<typeof createPersonneComplete>[0]|null>(null);
  const [pendingUncertain,setPendingUncertain]=useState(false);
  const [familyNotice,setFamilyNotice]=useState('');
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [photoWarning, setPhotoWarning] = useState<string | null>(null);
  const [branchCreate, setBranchCreate] = useState<{ type: BranchType; razambeId: string; taranakaId: string } | null>(null);
  const [branchCreateHint, setBranchCreateHint] = useState<string | null>(null);
  const [relationSearching, setRelationSearching] = useState(false);
  const relationSearchActive = useRef(false);
  useEffect(()=>{if(!pendingUncertain&&!creatingComplete)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[pendingUncertain,creatingComplete]);
  useEffect(() => {
    void loadPersonCoreReferences(language)
      .then((references) => {
        setSexes(references.sexes.data ?? []);
        setStatuts(references.statuts.data ?? []);
        setLiens(references.liens.data ?? []);
        setElements(references.elements.data ?? []);
        setTypesElement(references.typesElement.data ?? []);
        setPays(references.pays.data ?? []);
        setRegions(references.regions.data ?? []);
        setVilles(references.villes.data ?? []);
        setTypes(references.relationTypes.data ?? []);
      })
      .catch(() => undefined);
  }, [language]);
  useEffect(() => {
    void loadPersonCatalogReferences()
      .then((references) => {
        setDomains(references.domains.data ?? []);
        setActivities(references.activities.data ?? []);
        setSkills(references.competences.data ?? []);
        setInterests(references.centres.data ?? []);
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!draft.photo) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(draft.photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [draft.photo]);
  const update = (key: Exclude<keyof Draft, "relations">, value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const search = async (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2) {
      setError(t("admin.duplicateSearchMinimum"));
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const r = await rechercherPersonnesInscription(q);
      setResults(r.data ?? []);
      setSearched(true);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : t("admin.duplicateUnavailable"),
      );
    } finally {
      setSearching(false);
    }
  };
  const relationSearch = async (event: FormEvent) => {
    event.preventDefault();
    if (relationSearchActive.current) return;
    const q = relationQuery.trim();
    if (q.length < 2) {
      setRelationError(t("admin.duplicateSearchMinimum"));
      return;
    }
    relationSearchActive.current = true;
    setRelationSearching(true);
    setRelationError(null);
    try {
      const r = await rechercherPersonnesInscription(q);
      setRelationResults(r.data ?? []);
      setRelationSearched(true);
    } catch (e) {
      setRelationError(
        e instanceof ApiError ? e.message : t("admin.duplicateUnavailable"),
      );
    } finally {
      relationSearchActive.current = false;
      setRelationSearching(false);
    }
  };
  const razambes = elements.filter(
    (e) => e.type_element?.code === "RAZAMBE",
  );
  const taranakas = elements.filter(
    (e) =>
      e.type_element?.code === "TARANAKA" &&
      e.parent?.id === draft.id_razambe,
  );
  const sampanas = elements.filter(
    (e) =>
      e.type_element?.code === "SAMPANA" &&
      e.parent?.id === draft.id_taranaka,
  );
  const openBranchCreate = (type: BranchType) => {
    if(pendingFamily){setFamilyNotice(t('tetiarana.onePendingRepresentative'));return;}
    if (type === "TARANAKA" && !draft.id_razambe) {
      setBranchCreateHint(t("admin.selectRazambeFirst"));
      return;
    }
    if (type === "SAMPANA" && (!draft.id_razambe || !draft.id_taranaka)) {
      setBranchCreateHint(t("admin.selectRazambeAndTaranakaFirst"));
      return;
    }
    setBranchCreateHint(null);
    setBranchCreate({ type, razambeId: draft.id_razambe, taranakaId: draft.id_taranaka });
  };
  const onBranchCreated = (element: ElementReference, metadata?: {filiation_differee:boolean}) => {
    setFamilyNotice(t('tetiarana.familyCreated')+(metadata?.filiation_differee?' '+t('tetiarana.filiationDeferred'):''));
    setElements((items) => items.some((item) => item.id === element.id) ? items : [...items, element]);
    setDraft((current) => {
      if (branchCreate?.type === "RAZAMBE") return { ...current, id_razambe: element.id, id_taranaka: "", id_sampana: "" };
      if (branchCreate?.type === "TARANAKA") return { ...current, id_taranaka: element.id, id_sampana: "" };
      return { ...current, id_sampana: element.id };
    });
    setBranchCreate(null);
  };
  const isDeceasedStatus = (statutId: string) =>
    statuts.some(
      (statut) =>
        statut.id === statutId &&
        statut.code?.trim().toUpperCase() === "DECEDE",
    );
  const deceased = isDeceasedStatus(draft.id_statut);
  const openModal = () => {
    setModal(true);
    setModalStep("search");
    setRelationError(null);
    setSelected(null);
    setTypeId("");
  };
  const addRelation = () => {
    if (!selected || !typeId) return;
    setDraft((current) => ({
      ...current,
      relations: [...current.relations, { person: selected, typeId }],
    }));
    setModal(false);
  };
  const createProvisional = async () => {
    if (creatingProvisional) return;
    if (!provisional.nom.trim()) {
      setRelationError(t("registration.newForm.requiredName"));
      return;
    }
    setCreatingProvisional(true);
    setRelationError(null);
    try {
      const none = (value: string) => value.trim() || null;
      const response = await createPersonne({
        nom: provisional.nom.trim(),
        prenom: none(provisional.prenom),
        nom_usage: none(provisional.nom_usage),
        autres_appellations: none(provisional.autres_appellations),
        id_sexe: provisional.id_sexe || null,
        id_statut: provisional.id_statut || null,
        date_naissance: provisional.date_naissance || null,
        annee_naissance: provisional.annee_naissance
          ? Number(provisional.annee_naissance)
          : null,
        lieu_naissance: none(provisional.lieu_naissance),
        date_deces: null,
        annee_deces: null,
        adresse: null,
        id_ville: null,
        id_lien: null,
        id_element: null,
      });
      if (!response.data) throw new Error(t("admin.duplicateUnavailable"));
      const person = response.data;
      setSelected({
        id: person.id,
        nom: person.nom,
        prenom: person.prenom,
        nom_usage: person.nom_usage,
        annee_naissance: person.annee_naissance,
        lieu_naissance: person.lieu_naissance,
      });
      setModalStep("define");
    } catch (caught) {
      setRelationError(
        caught instanceof ApiError
          ? caught.message
          : t("admin.duplicateUnavailable"),
      );
    } finally {
      setCreatingProvisional(false);
    }
  };
  const createComplete = async () => {
    if (completeActive.current || creatingComplete || createdId) return;
    if (!frozenComplete.current && !draft.nom.trim()) {
      setCreateError(t("registration.newForm.requiredName"));
      return;
    }
    const none = (value: string) => value.trim() || null;
    completeActive.current=true;
    setCreatingComplete(true);
    setCreateError(null);
    try {
      const completePayload: Parameters<typeof createPersonneComplete>[0] = {
        ...(pendingFamily?{element_represente:pendingFamily}:{}),
        personne: {
          nom: draft.nom.trim(),
          prenom: none(draft.prenom),
          nom_usage: none(draft.nom_usage),
          autres_appellations: none(draft.autres_appellations),
          id_sexe: draft.id_sexe || null,
          id_statut: draft.id_statut || null,
          date_naissance: draft.date_naissance || null,
          annee_naissance: draft.annee_naissance
            ? Number(draft.annee_naissance)
            : null,
          lieu_naissance: none(draft.lieu_naissance),
          date_deces: deceased ? draft.date_deces || null : null,
          annee_deces:
            deceased && draft.annee_deces
              ? Number(draft.annee_deces)
              : null,
          adresse: none(draft.adresse),
          id_ville: draft.id_ville || null,
          id_lien: draft.id_lien || null,
          id_element:
            draft.id_sampana || draft.id_taranaka || draft.id_razambe || null,
        },
        contacts:
          draft.telephone ||
          draft.whatsapp ||
          draft.email ||
          draft.facebook ||
          draft.lien_facebook
            ? [
                {
                  telephone: none(draft.telephone),
                  whatsapp: none(draft.whatsapp),
                  email: none(draft.email),
                  facebook: none(draft.facebook),
                  lien_facebook: none(draft.lien_facebook),
                },
              ]
            : [],
        relations: draft.relations.map((r) => ({
          id_personne_liee: r.person.id,
          id_type_relation: r.typeId,
        })),
        activites: draft.activites,
        competences: draft.competences,
        centres_interet: draft.centres,
        confidentialite: draft.confidentialite,
      };
      if (pendingFamily && !frozenComplete.current) frozenComplete.current=structuredClone(completePayload);
      const result=await createPersonneComplete(frozenComplete.current ?? completePayload);
      setPendingUncertain(false);
      const id = result.data?.id_personne;
      if (!id) throw new Error(t("admin.completeUnavailable"));
      setCreatedId(id);
      setPendingFamily(null);
      frozenComplete.current=null;
      if(result.data && 'filiation_differee' in result.data) setFamilyNotice(t('tetiarana.familyCreated')+(result.data.filiation_differee?' '+t('tetiarana.filiationDeferred'):''));
      if (draft.photo) {
        try {
          await uploadPhotoPersonne(id, draft.photo);
          setDraft(emptyDraft);
        } catch {
          setPhotoWarning(t("admin.completePhotoWarning"));
        }
      } else setDraft(emptyDraft);
    } catch (caught) {
      const uncertain=Boolean(pendingFamily)&&(!(caught instanceof ApiError)||caught.status>=500);
      setPendingUncertain(uncertain);
      if (!uncertain) frozenComplete.current=null;
      setCreateError(
        pendingFamily && (!(caught instanceof ApiError)||caught.status>=500) ? t("tetiarana.uncertain") : caught instanceof ApiError
          ? pendingFamily ? caught.response?.code === "ELEMENT_DUPLICATE" ? t("tetiarana.familyElementDuplicate") : errorText(caught,t) : caught.message
          : t("admin.completeUnavailable"),
      );
    } finally {
      completeActive.current=false;
      setCreatingComplete(false);
    }
  };
  const stepper = (active: number) => (
    <ol className="admin-guided-stepper">
      {[
        [1, t("admin.guidedIdentityFamily")],
        [2, t("admin.guidedProfilePhoto")],
        [3, t("admin.guidedPrivacyValidation")],
      ].map(([n, label]) => {
        const step = Number(n);
        return (
          <li
            className={
              step === active ? "active" : step < active ? "complete" : ""
            }
            key={String(step)}
          >
            <span>{step < active ? "✓" : step}</span>
            <small>{label}</small>
          </li>
        );
      })}
    </ol>
  );
  const catalogLabel = (item: {
    traductions: { libelle: string; code_langue?: string }[];
  }) =>
    item.traductions.find((x) => x.code_langue === language)?.libelle ??
    item.traductions.find((x) => x.code_langue === "fr")?.libelle ??
    item.traductions[0]?.libelle ??
    "—";
  const availableActivities = activities.filter(
    (x) =>
      (!activityDomain || x.id_domaine_activite === activityDomain) &&
      catalogLabel(x).toLowerCase().includes(activitySearch.toLowerCase()) &&
      !draft.activites.some((a) => a.id_activite === x.id),
  );
  const availableSkills = skills.filter(
    (x) =>
      catalogLabel(x).toLowerCase().includes(skillSearch.toLowerCase()) &&
      !draft.competences.some((a) => a.id_competence === x.id),
  );
  const availableInterests = interests.filter(
    (x) =>
      catalogLabel(x).toLowerCase().includes(interestSearch.toLowerCase()) &&
      !draft.centres.some((a) => a.id_centre_interet === x.id),
  );
  const displayCatalog = <T,>(
    entries: T[],
    expanded: boolean,
    searchTerm: string,
  ) => (expanded || searchTerm.trim() ? entries : entries.slice(0, 6));
  const remainingCount = (entries: unknown[]) =>
    Math.max(entries.length - 6, 0);
  const branchCreateModal = <>{familyNotice&&<p className="form-info" role="status">{familyNotice}</p>}{branchCreate && <BranchCreateModal open elements={elements} typesElement={typesElement} initialType={branchCreate.type} initialRazambeId={branchCreate.razambeId} initialTaranakaId={branchCreate.taranakaId} onClose={() => setBranchCreate(null)} onCreated={onBranchCreated} onProposed={proposal=>{setPendingFamily(proposal);setFamilyNotice(t('tetiarana.proposalPending'));}} />}{pendingFamily&&<p className="form-info">{pendingFamily.element.nom} <button type="button" disabled={creatingComplete||pendingUncertain} onClick={()=>{setPendingFamily(null);setFamilyNotice('');frozenComplete.current=null}}>{t('tetiarana.cancel')}</button></p>}</>;
  const identitySections = <PersonIdentitySections draft={draft} setDraft={setDraft} update={update} t={t} language={language}
    sexes={sexes} statuts={statuts} liens={liens} pays={pays} regions={regions} villes={villes}
    razambes={razambes} taranakas={taranakas} sampanas={sampanas} types={types}
    pendingFamily={Boolean(pendingFamily)} deceased={deceased} isDeceasedStatus={isDeceasedStatus}
    openBranchCreate={openBranchCreate} openModal={openModal} branchCreateHint={branchCreateHint}
    emailType={stage === "grouped" ? "text" : "email"} />;
  const profileSections = <PersonProfileSections draft={draft} setDraft={setDraft} t={t} grouped={stage === "grouped"}
    domains={domains} activities={activities} skills={skills} interests={interests} catalogLabel={catalogLabel}
    activityDomain={activityDomain} setActivityDomain={setActivityDomain} activitySearch={activitySearch} setActivitySearch={setActivitySearch}
    skillSearch={skillSearch} setSkillSearch={setSkillSearch} interestSearch={interestSearch} setInterestSearch={setInterestSearch}
    activitiesExpanded={activitiesExpanded} setActivitiesExpanded={setActivitiesExpanded} skillsExpanded={skillsExpanded} setSkillsExpanded={setSkillsExpanded}
    interestsExpanded={interestsExpanded} setInterestsExpanded={setInterestsExpanded} availableActivities={availableActivities}
    availableSkills={availableSkills} availableInterests={availableInterests} displayCatalog={displayCatalog} remainingCount={remainingCount} photoPreview={photoPreview} />;
  const editGroupedReview = (target: "identity" | "coordinates" | "activity" | "skill" | "interest" | "photo") => {
    const section = document.querySelector<HTMLElement>(".admin-grouped-page .pif-" + target);
    section?.scrollIntoView({block: "start"});
    section?.querySelector<HTMLElement>("input,select,button")?.focus({preventScroll: true});
  };
  const reviewSections = (          <CompleteReview grouped={stage === "grouped"} onEditSection={stage === "grouped" ? editGroupedReview : undefined}
            draft={draft}
            t={t}
            language={language}
            sexes={sexes}
            statuts={statuts}
            liens={liens}
            elements={elements}
            pays={pays}
            regions={regions}
            villes={villes}
            activities={activities}
            skills={skills}
            interests={interests}
            label={catalogLabel}
            photoPreview={photoPreview}
            onEditIdentity={() => setStage("guided")}
            onEditProfile={() => setStage("profile")}
            onPrivacy={(key, value) =>
              setDraft((current) => ({
                ...current,
                confidentialite: { ...current.confidentialite, [key]: value },
              }))
            }
          />);
  if (stage === "validation")
    return (
      <section className="person-search-screen person-identity-screen person-review-screen">
        <IdentityStageHeading t={t} progress={stepper(3)} onBack={() => setStage("profile")} backLabel={t("registration.newForm.previous")} subtitle={t("personReview.subtitle")} />
        {createdId ? (
          <section className="admin-guided-card admin-complete-success">
            <h2>
              {photoWarning
                ? t("admin.completePartial")
                : t("admin.completeSuccess")}
            </h2>
            <p>{photoWarning ?? t("admin.completeSuccessHelp")}</p>
            <Link className="admin-button" to={`/personnes/${createdId}`}>
              {t("admin.duplicateView")}
            </Link>
          </section>
        ) : (
          reviewSections
        )}
        {!createdId && (
          <footer className="admin-guided-footer pif-footer">
            <Link
              className="admin-entry-mode-outline"
              to="/personnes"
            >
              {t("admin.cancel")}
            </Link>
            <div className="admin-guided-footer-actions">
              <button
                type="button"
                className="admin-entry-mode-outline"
                onClick={() => setStage("profile")}
              >
                <ArrowLeft size={18} aria-hidden="true" />{t("registration.newForm.previous")}
              </button>
              <button
                type="button"
                className="admin-button"
                disabled={creatingComplete}
                aria-busy={creatingComplete}
                onClick={createComplete}
              >
                {creatingComplete
                  ? t("admin.completeCreating")
                  : t("admin.completeCreate")}
              </button>
            </div>
          </footer>
        )}
        {createError && (
          <p className="admin-new-person-search-error" role="alert">{createError}</p>
        )}
      </section>
    );
  if (stage === "profile")
    return (
      <section className="person-search-screen person-identity-screen person-profile-screen">
        <IdentityStageHeading t={t} progress={stepper(2)} onBack={() => setStage("guided")} backLabel={t("registration.newForm.previous")} subtitle={t("personProfile.subtitle")} />
        {profileSections}
        <footer className="admin-guided-footer pif-footer">
          <Link className="admin-entry-mode-outline" to="/personnes">
            {t("admin.cancel")}
          </Link>
          <div className="admin-guided-footer-actions">
            <button
              type="button"
              className="admin-entry-mode-outline"
              onClick={() => setStage("guided")}
            >
              <ArrowLeft size={18} aria-hidden="true" />{t("registration.newForm.previous")}
            </button>
            <button
              type="button"
              className="admin-button"
              onClick={() => setStage("validation")}
            >
              {t("admin.continue")} <ArrowRight size={19} aria-hidden="true" />
            </button>
          </div>
        </footer>
      </section>
    );
  if (stage === "guided")
    return (
      <><section className="person-search-screen person-identity-screen">
        <IdentityStageHeading t={t} progress={stepper(1)} onBack={() => setStage("mode")} />
        {identitySections}
        <footer className="admin-guided-footer pif-footer">
          <Link
            className="admin-entry-mode-outline"
            to="/personnes"
          >
            {t("admin.cancel")}
          </Link>
          <div className="admin-guided-footer-actions">
            <button
              type="button"
              className="admin-button"
              onClick={() => setStage("profile")}
            >
              {t("admin.continue")} <ArrowRight size={19} aria-hidden="true" />
            </button>
          </div>
        </footer>
      </section>
        {modal && (
          <RelationModal
            t={t}
            step={modalStep}
            setStep={setModalStep}
            query={relationQuery}
            setQuery={setRelationQuery}
            results={relationResults}
            searched={relationSearched} searching={relationSearching}
            search={relationSearch}
            selected={selected}
            setSelected={setSelected}
            types={types}
            typeId={typeId}
            setTypeId={setTypeId}
            error={relationError}
            provisional={provisional}
            setProvisional={setProvisional}
            sexes={sexes}
            statuts={statuts}
            language={language}
            creating={creatingProvisional}
            onCreate={createProvisional}
            onClose={() => setModal(false)}
            onAdd={addRelation}
          />
        )}
        {branchCreateModal}
      </>
    );
  if (stage === "mode")
    return <PersonModeScreen t={t} onBack={() => setStage("search")}
      onGuided={() => setStage("guided")} onGrouped={() => setStage("grouped")} />;
  if (stage === "grouped")
    return (
      <section className="admin-guided-page admin-grouped-page person-identity-grouped">
        <header className="admin-new-person-header">
          <div>
            <button className="admin-new-person-back" type="button" onClick={() => setStage("mode")}>
              ← {t("admin.guidedBackMode")}
            </button>
            <h1>{t("admin.newPersonTitle")}</h1>
            <p>{t("admin.groupedModeDescription")}</p>
          </div>
        </header>
        <GroupedSheet identitySections={identitySections} profileSections={profileSections} reviewSections={reviewSections}
          pendingFamily={Boolean(pendingFamily)}
          draft={draft} setDraft={setDraft} t={t} language={language}
          sexes={sexes} statuts={statuts} liens={liens} pays={pays} regions={regions} villes={villes}
          razambes={razambes} taranakas={taranakas} sampanas={sampanas} types={types}
          activities={activities} skills={skills} interests={interests} domains={domains}
          catalogLabel={catalogLabel} deceased={deceased} isDeceasedStatus={isDeceasedStatus}
          activityDomain={activityDomain} setActivityDomain={setActivityDomain} activitySearch={activitySearch} setActivitySearch={setActivitySearch}
          skillSearch={skillSearch} setSkillSearch={setSkillSearch} interestSearch={interestSearch} setInterestSearch={setInterestSearch}
          activitiesExpanded={activitiesExpanded} setActivitiesExpanded={setActivitiesExpanded} skillsExpanded={skillsExpanded} setSkillsExpanded={setSkillsExpanded} interestsExpanded={interestsExpanded} setInterestsExpanded={setInterestsExpanded}
          availableActivities={availableActivities} availableSkills={availableSkills} availableInterests={availableInterests} displayCatalog={displayCatalog}
          photoPreview={photoPreview} openModal={openModal} onCreate={createComplete} creating={creatingComplete} createdId={createdId} createError={createError} openBranchCreate={openBranchCreate} branchCreateHint={branchCreateHint}
        />
        {modal && <RelationModal t={t} step={modalStep} setStep={setModalStep} query={relationQuery} setQuery={setRelationQuery} results={relationResults} searched={relationSearched} searching={relationSearching} search={relationSearch} selected={selected} setSelected={setSelected} types={types} typeId={typeId} setTypeId={setTypeId} error={relationError} provisional={provisional} setProvisional={setProvisional} sexes={sexes} statuts={statuts} language={language} creating={creatingProvisional} onCreate={createProvisional} onClose={() => setModal(false)} onAdd={addRelation} />}
        {branchCreateModal}
      </section>
    );
  return <PersonSearchScreen t={t} progress={stepper(1)} query={query} setQuery={setQuery}
    search={search} searching={searching} searched={searched} error={error} results={results}
    onCreate={() => setStage("mode")} />;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="admin-guided-field">
      {label}
      {required ? " *" : ""}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      />
    </label>
  );
}
function GroupedSheet(props: any) {
  const {t,onCreate,creating,createdId,createError,identitySections,profileSections,reviewSections} = props;
  return <>
    {identitySections}
    {profileSections}
    {reviewSections}
    <section className="person-review-final">{createdId?<Link className="admin-button" to={`/personnes/${createdId}`}>{t("admin.duplicateView")}</Link>:<button className="admin-button" type="button" disabled={creating} aria-busy={creating} onClick={onCreate}>{creating?t("admin.completeCreating"):t("admin.completeCreate")}</button>}{createError&&<p className="admin-new-person-search-error" role="alert">{createError}</p>}</section>
  </>;
}
function CompleteReview({
  grouped,
  onEditSection,
  draft,
  t,
  language,
  sexes,
  statuts,
  liens,
  elements,
  pays,
  regions,
  villes,
  activities,
  skills,
  interests,
  label,
  photoPreview,
  onEditIdentity,
  onEditProfile,
  onPrivacy,
}: {
  grouped: boolean;
  onEditSection?: (target: "identity" | "coordinates" | "activity" | "skill" | "interest" | "photo") => void;
  draft: Draft;
  t: (key: any) => string;
  language: string;
  sexes: SexeReference[];
  statuts: StatutReference[];
  liens: LienReference[];
  elements: ElementReference[];
  pays: PaysReference[];
  regions: RegionReference[];
  villes: VilleReference[];
  activities: Activite[];
  skills: Competence[];
  interests: CentreInteret[];
  label: (item: {
    traductions: { libelle: string; code_langue?: string }[];
  }) => string;
  photoPreview: string | null;
  onEditIdentity: () => void;
  onEditProfile: () => void;
  onPrivacy: (
    key: keyof Confidentialite,
    value: Confidentialite[keyof Confidentialite],
  ) => void;
}) {
  const deceased = statuts.some(
    (statut) =>
      statut.id === draft.id_statut &&
      statut.code?.trim().toUpperCase() === "DECEDE",
  );
  const ref = (
    items: {
      id: string;
      nom?: string;
      libelle?: string;
      traductions?: { libelle: string; langue?: { code: string } | null }[];
    }[],
    id: string,
  ) => refLabel(items.find((x) => x.id === id) ?? {}, language);
  const attachment =
    [
      ref(elements, draft.id_razambe),
      ref(elements, draft.id_taranaka),
      ref(elements, draft.id_sampana),
    ]
      .filter((x) => x !== "—")
      .join(" → ") || "—";
  return (
    <div className="pif-sections person-review-sections">
      <IdentitySection kind="privacy" title={(grouped ? 8 : 1) + ". " + t("personReview.privacyTitle")} description={t("personReview.privacyHelp")}>
        <div className="admin-privacy-grid">
          {(
            [
              ["email", t("registration.newForm.email")],
              ["telephone", t("registration.newForm.phone")],
              ["whatsapp", t("registration.newForm.whatsapp")],
              ["facebook", t("registration.newForm.facebook")],
              ["adresse", t("registration.newForm.address")],
              ["photo", t("admin.photo")],
            ] as const
          ).map(([key, name]) => (
            <fieldset key={key}>
              <legend className="pv-legend">{name}</legend><div className={"pv-caption" + (key === "whatsapp" ? " pv-message" : "")} aria-hidden="true"><ReviewPrivacyIcon field={key} /><span>{name}</span></div>
              <div className="pv-options">{(["PRIVE", "MEMBRES"] as const).map((value) => (
                <label key={value}>
                  <input
                    type="radio"
                    value={value}
                    name={key}
                    checked={draft.confidentialite[key] === value}
                    onChange={() => onPrivacy(key, value)}
                  />
                  {value === "PRIVE"
                    ? t("registration.newForm.private")
                    : t("registration.newForm.members")}
                </label>
              ))}</div>
            </fieldset>
          ))}
        </div>
      </IdentitySection>
      <IdentitySection kind="review" title={(grouped ? 9 : 2) + ". " + t("personReview.reviewTitle")} description={t("personReview.reviewHelp")}>
        <div className="admin-complete-summary">
          <SummaryCard kind="identity" title={t("personReview.identityTitle")} onEdit={onEditSection ? () => onEditSection("identity") : onEditIdentity}>
            <p>
              <b>{draft.nom}</b> {draft.prenom}
            </p>
            <p>
              {ref(sexes, draft.id_sexe)} · {ref(statuts, draft.id_statut)}
            </p>
            {deceased && (draft.date_deces || draft.annee_deces) && (
              <p>
                {[
                  draft.date_deces &&
                    `${t("registration.newForm.deathDate")}: ${draft.date_deces}`,
                  draft.annee_deces &&
                    `${t("registration.newForm.deathYear")}: ${draft.annee_deces}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <p>{attachment}</p>
            <p>
              {ref(liens, draft.id_lien)} · {t("admin.relationTitle")}:{" "}
              {draft.relations.length}
            </p>
          </SummaryCard>
          <SummaryCard kind="coordinates" title={t("admin.contact")} onEdit={onEditSection ? () => onEditSection("coordinates") : onEditIdentity}>
            <p>
              {[
                draft.adresse,
                ref(villes, draft.id_ville),
                ref(regions, draft.id_region),
                ref(pays, draft.id_pays),
              ]
                .filter((x) => x && x !== "—")
                .join(", ") || "—"}
            </p>
            <p>
              {[
                draft.telephone,
                draft.whatsapp,
                draft.email,
                draft.facebook,
                draft.lien_facebook,
              ]
                .filter(Boolean)
                .join(" · ") || "—"}
            </p>
          </SummaryCard>
          <SummaryCard kind="activity"
            title={`${t("personProfile.activityTitle")} (${draft.activites.length})`}
            onEdit={onEditSection ? () => onEditSection("activity") : onEditProfile}
          >
            <p>
              {draft.activites
                .map((x) =>
                  label(
                    activities.find((a) => a.id === x.id_activite) ?? {
                      traductions: [],
                    },
                  ),
                )
                .join(", ") || "—"}
            </p>
          </SummaryCard>
          <SummaryCard kind="skill"
            title={`${t("registration.newForm.competences")} (${draft.competences.length})`}
            onEdit={onEditSection ? () => onEditSection("skill") : onEditProfile}
          >
            <p>
              {draft.competences
                .map(
                  (x) =>
                    `${label(skills.find((a) => a.id === x.id_competence) ?? { traductions: [] })} — ${x.partageable ? t("registration.newForm.shareable") : t("registration.newForm.notShareable")}`,
                )
                .join(", ") || "—"}
            </p>
          </SummaryCard>
          <SummaryCard kind="interest"
            title={`${t("registration.newForm.interests")} (${draft.centres.length})`}
            onEdit={onEditSection ? () => onEditSection("interest") : onEditProfile}
          >
            <p>
              {draft.centres
                .map((x) =>
                  label(
                    interests.find((a) => a.id === x.id_centre_interet) ?? {
                      traductions: [],
                    },
                  ),
                )
                .join(", ") || "—"}
            </p>
          </SummaryCard>
          <SummaryCard kind="photo" title={t("admin.photo")} onEdit={onEditSection ? () => onEditSection("photo") : onEditProfile}>
            {photoPreview ? (
              <img className="admin-complete-photo" src={photoPreview} alt="" />
            ) : (
              <p>{t("admin.completeNoPhoto")}</p>
            )}
          </SummaryCard>
        </div>
      </IdentitySection>
    </div>
  );
}
function SummaryCard({
  kind,
  title,
  onEdit,
  children,
}: {
  kind: "identity" | "coordinates" | "activity" | "skill" | "interest" | "photo";
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const Icon = {identity: UserRound, coordinates: MapPin, activity: BriefcaseBusiness, skill: Award, interest: Star, photo: Image}[kind];
  return (
    <article className="admin-complete-card">
      <header><span className="pv-summary-icon"><Icon size={22} aria-hidden="true" /></span>
        <h3>{title}</h3>
        <button type="button" onClick={onEdit}>
          <PencilLine size={16} aria-hidden="true" />{t("admin.edit")}
        </button>
      </header>
      {children}
    </article>
  );
}
function Select({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[][];
  disabled?: boolean;
}) {
  return (
    <label className="admin-guided-field">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        <option value="">—</option>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
function Results({results,t,onProvisional,onSelect}: {results: PersonneRecherchee[];t: ReturnType<typeof useLanguage>["t"];onProvisional: () => void;onSelect: (person: PersonneRecherchee) => void}) {
  return <section className="ps-results pr-results">
    <header className="ps-results-header"><h2><span className="ps-list-icon"><List size={24} aria-hidden="true" /></span>{t("admin.duplicateResults").replace("{count}",String(results.length))}</h2><button type="button" className="ps-create" onClick={onProvisional}><Plus size={20} aria-hidden="true" />{t("admin.relationCreateStep")}</button></header>
    <p className="ps-info"><Info size={20} aria-hidden="true" /><span>{t(results.length === 1 ? "personRelation.resultsInfoOne" : "personRelation.resultsInfoMany")}</span></p>
    <div className="ps-result-list">{results.map(person => <article className="pr-result" key={person.id}>
      <div className="ps-result"><span className="ps-avatar" aria-hidden="true">{initials(person)}</span><div className="ps-identity"><h3>{text(person)}</h3>{person.lieu_naissance && <p>{person.lieu_naissance}</p>}</div><Link className="ps-view" to={"/personnes/" + person.id}><Eye size={20} aria-hidden="true" />{t("admin.duplicateView")}</Link></div>
      <button type="button" className="pr-select" onClick={() => onSelect(person)}>{t("admin.select")} — {text(person)}</button>
    </article>)}</div>
  </section>;
}
function RelationTable({
  relations,
  types,
  onRemove,
  t,
}: {
  relations: DraftRelation[];
  types: TypeRelation[];
  onRemove: (index: number) => void;
  t: (key: any) => string;
}) {
  return (
    <div className="admin-draft-relations">
      <div className="admin-draft-relation-head">
        <b>{t("admin.relationPerson")}</b>
        <b>{t("admin.relationType")}</b>
        <b>{t("admin.actions")}</b>
      </div>
      {relations.length ? (
        relations.map((r, i) => (
          <div key={`${r.person.id}-${r.typeId}`}>
            <span>{text(r.person)}</span>
            <span>{types.find((x) => x.id === r.typeId)?.libelle ?? "—"}</span>
            <button type="button" onClick={() => onRemove(i)}>
              {t("admin.remove")}
            </button>
          </div>
        ))
      ) : (
        <p>{t("admin.noRelation")}</p>
      )}
    </div>
  );
}
function RelationModal({
  t,
  step,
  setStep,
  query,
  setQuery,
  results,
  searched,
  searching,
  search,
  selected,
  setSelected,
  types,
  typeId,
  setTypeId,
  error,
  provisional,
  setProvisional,
  sexes,
  statuts,
  language,
  creating,
  onCreate,
  onClose,
  onAdd,
}: {
  t: ReturnType<typeof useLanguage>["t"];
  step: RelationModalStep;
  setStep: (s: RelationModalStep) => void;
  query: string;
  setQuery: (v: string) => void;
  results: PersonneRecherchee[];
  searched: boolean;
  searching: boolean;
  search: (e: FormEvent) => void;
  selected: PersonneRecherchee | null;
  setSelected: (p: PersonneRecherchee) => void;
  types: TypeRelation[];
  typeId: string;
  setTypeId: (v: string) => void;
  error: string | null;
  provisional: ProvisionalDraft;
  setProvisional: (draft: ProvisionalDraft) => void;
  sexes: SexeReference[];
  statuts: StatutReference[];
  language: string;
  creating: boolean;
  onCreate: () => void;
  onClose: () => void;
  onAdd: () => void;
}) {
  const dialog = useRef<HTMLElement>(null);
  const usedProvisional = useRef(false);
  useEffect(() => { const previous = document.activeElement as HTMLElement | null; return () => previous?.focus(); }, []);
  useEffect(() => { (dialog.current?.querySelector<HTMLElement>("input,select") ?? dialog.current?.querySelector<HTMLElement>("button"))?.focus(); }, [step]);
  const completed = searched && !searching && !error;
  const openProvisional = () => { usedProvisional.current = true; setStep("provisional"); };
  return <div className="person-relation-overlay" role="dialog" aria-modal="true" aria-labelledby="person-relation-title" aria-describedby="person-relation-help">
    <section ref={dialog} className="person-search-screen person-relation-dialog" onKeyDown={event => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]") ?? []);
      const first=controls[0],last=controls.at(-1);
      if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}
    }}>
      <header className="pr-header"><div><h2 id="person-relation-title">{t("admin.relationModalTitle")}</h2><p id="person-relation-help">{t("admin.relationModalHelp")}</p></div><button type="button" className="pr-close" onClick={onClose} aria-label={t("admin.closeMenu")}><X size={22} aria-hidden="true" /></button></header>
      <ol className="pr-progress">
        <li className={step === "search" ? "active" : "complete"} aria-current={step === "search" ? "step" : undefined}><span>{step === "search" ? 1 : <Check size={20} aria-hidden="true" />}</span>{t("admin.newPersonStepSearch")}</li>
        <li className={step === "provisional" ? "active" : step === "define" && usedProvisional.current ? "complete" : ""} aria-current={step === "provisional" ? "step" : undefined}><span>{step === "define" && usedProvisional.current ? <Check size={20} aria-hidden="true" /> : 2}</span>{t("admin.relationCreateStep")}</li>
        <li className={step === "define" ? "active" : ""} aria-current={step === "define" ? "step" : undefined}><span>3</span>{t("admin.relationDefineStep")}</li>
      </ol>
      <div className="pr-body">
        {step === "search" && <>
          <section className="ps-search"><span className="ps-search-icon"><Search size={30} aria-hidden="true" /></span><div className="ps-search-copy"><h3>1. {t("admin.relationSearchTitle")}</h3><p>{t("admin.relationSearchHelp")}</p></div>
            <form className="ps-search-form" onSubmit={search} aria-busy={searching}><div className="ps-input"><Search size={21} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} aria-label={t("admin.duplicateSearchPlaceholder")} placeholder={t("admin.duplicateSearchPlaceholder")} /></div><button className="ps-search-button" disabled={searching}><Search size={20} aria-hidden="true" />{searching ? t("personSearch.loading") : t("admin.duplicateSearchAction")}</button></form>
            {searching && <p className="ps-status" role="status">{t("personSearch.loading")}</p>}
          </section>
          {completed && (results.length ? <Results results={results} t={t} onProvisional={openProvisional} onSelect={person => {usedProvisional.current=false;setSelected(person);setStep("define");}} /> : <section className="ps-empty"><span className="ps-search-icon"><Search size={28} aria-hidden="true" /></span><div><h3>{t("admin.relationNoResult")}</h3><p>{t("admin.relationNoResultHelp")}</p></div><button type="button" className="ps-create" onClick={openProvisional}><Plus size={20} aria-hidden="true" />{t("admin.relationCreateStep")}</button></section>)}
        </>}
        {step === "provisional" && <>
          <div className="pr-stage-band"><span><UserPlus size={26} aria-hidden="true" /></span><div><h3>2. {t("admin.provisionalTitle")}</h3><p>{t("admin.provisionalHelp")}</p></div></div>
            <div className="admin-guided-fields two">
              <Field
                label={t("registration.newForm.name")}
                required
                value={provisional.nom}
                onChange={(v) => setProvisional({ ...provisional, nom: v })}
              />
              <Field
                label={t("registration.newForm.firstName")}
                value={provisional.prenom}
                onChange={(v) => setProvisional({ ...provisional, prenom: v })}
              />
              <Field
                label={t("registration.newForm.usageName")}
                value={provisional.nom_usage}
                onChange={(v) =>
                  setProvisional({ ...provisional, nom_usage: v })
                }
              />
              <Field
                label={t("registration.newForm.aliases")}
                value={provisional.autres_appellations}
                onChange={(v) =>
                  setProvisional({ ...provisional, autres_appellations: v })
                }
              />
              <Select
                label={t("registration.newForm.sex")}
                value={provisional.id_sexe}
                onChange={(v) => setProvisional({ ...provisional, id_sexe: v })}
                options={sexes.map((x) => [x.id, refLabel(x, language)])}
              />
              <Select
                label={t("registration.newForm.status")}
                value={provisional.id_statut}
                onChange={(v) =>
                  setProvisional({ ...provisional, id_statut: v })
                }
                options={statuts.map((x) => [x.id, refLabel(x, language)])}
              />
              <Field
                label={t("registration.newForm.birthDate")}
                type="date"
                value={provisional.date_naissance}
                onChange={(v) =>
                  setProvisional({ ...provisional, date_naissance: v })
                }
              />
              <Field
                label={t("registration.newForm.birthYear")}
                type="number"
                value={provisional.annee_naissance}
                onChange={(v) =>
                  setProvisional({ ...provisional, annee_naissance: v })
                }
              />
              <Field
                label={t("registration.newForm.birthPlace")}
                value={provisional.lieu_naissance}
                onChange={(v) =>
                  setProvisional({ ...provisional, lieu_naissance: v })
                }
              />
            </div>

          <footer className="pr-footer pr-single"><button type="button" className="pr-primary" disabled={creating} aria-busy={creating} onClick={onCreate}>{t("admin.provisionalCreate")}<ArrowRight size={20} aria-hidden="true" /></button></footer>
        </>}
        {step === "define" && selected && <>
          <div className="pr-stage-band"><span><Network size={26} aria-hidden="true" /></span><h3>3. {t("admin.relationDefineStep")}</h3></div>
          <div className="pr-selected"><span className="ps-avatar" aria-hidden="true">{initials(selected)}</span><div><small>{t("admin.selectedPerson")}</small><h3>{text(selected)}</h3>{selected.lieu_naissance && <p>{selected.lieu_naissance}</p>}</div></div>
          <Select label={t("admin.relationType")} value={typeId} onChange={setTypeId} options={types.map(item => [item.id,item.libelle ?? "—"])} />
          <footer className="pr-footer"><button type="button" className="pr-secondary" onClick={() => setStep("search")}><ArrowLeft size={20} aria-hidden="true" />{t("admin.back")}</button><button type="button" className="pr-primary" disabled={!typeId} onClick={onAdd}><Plus size={20} aria-hidden="true" />{t("admin.relationAdd")}</button></footer>
        </>}
        {error && <p className="pr-error" role="alert">{error}</p>}
      </div>
    </section>
  </div>;
}

interface PersonIdentitySectionsProps {
  draft: Draft; setDraft: Dispatch<SetStateAction<Draft>>;
  update: (key: Exclude<keyof Draft, "relations">, value: string) => void;
  t: ReturnType<typeof useLanguage>["t"]; language: string;
  sexes: SexeReference[]; statuts: StatutReference[]; liens: LienReference[];
  pays: PaysReference[]; regions: RegionReference[]; villes: VilleReference[];
  razambes: ElementReference[]; taranakas: ElementReference[]; sampanas: ElementReference[];
  types: TypeRelation[]; pendingFamily: boolean; deceased: boolean;
  isDeceasedStatus: (id: string) => boolean;
  openBranchCreate: (type: BranchType) => void; openModal: () => void;
  branchCreateHint: string | null; emailType: "text" | "email";
}
function PersonIdentitySections({draft,setDraft,update,t,language,sexes,statuts,liens,pays,regions,villes,razambes,taranakas,sampanas,types,pendingFamily,deceased,isDeceasedStatus,openBranchCreate,openModal,branchCreateHint,emailType}: PersonIdentitySectionsProps) {
  return <div className="pif-sections">        <IdentitySection kind="identity" title={"1. " + t("admin.guidedSituation")} description={t("admin.guidedSituationHelp")}>
          <div className="admin-guided-fields four">
            <IdentityControl icon="person"><Field
              label={t("registration.newForm.name")}
              required
              value={draft.nom}
              onChange={(v) => update("nom", v)}
            /></IdentityControl>
            <IdentityControl icon="person"><Field
              label={t("registration.newForm.firstName")}
              value={draft.prenom}
              onChange={(v) => update("prenom", v)}
            /></IdentityControl>
            <IdentityControl icon="tag"><Field
              label={t("registration.newForm.usageName")}
              value={draft.nom_usage}
              onChange={(v) => update("nom_usage", v)}
            /></IdentityControl>
            <IdentityControl icon="tag"><Field
              label={t("registration.newForm.aliases")}
              value={draft.autres_appellations}
              onChange={(v) => update("autres_appellations", v)}
            /></IdentityControl>
            <IdentityControl icon="sex"><Select
              label={t("registration.newForm.sex")}
              value={draft.id_sexe}
              onChange={(v) => update("id_sexe", v)}
              options={sexes.map((x) => [x.id, refLabel(x, language)])}
            /></IdentityControl>
            <IdentityControl icon="status"><Select
              label={t("registration.newForm.status")}
              value={draft.id_statut}
              onChange={(v) =>
                setDraft((current) => ({
                  ...current,
                  id_statut: v,
                  ...(isDeceasedStatus(v)
                    ? {}
                    : { date_deces: "", annee_deces: "" }),
                }))
              }
              options={statuts.map((x) => [x.id, refLabel(x, language)])}
            /></IdentityControl>
            <Field
              label={t("registration.newForm.birthDate")}
              type="date"
              value={draft.date_naissance}
              onChange={(v) => update("date_naissance", v)}
            />
            <IdentityControl icon="calendar"><Field
              label={t("registration.newForm.birthYear")}
              type="number"
              value={draft.annee_naissance}
              onChange={(v) => update("annee_naissance", v)}
            /></IdentityControl>
            <IdentityControl icon="location"><Field
              label={t("registration.newForm.birthPlace")}
              value={draft.lieu_naissance}
              onChange={(v) => update("lieu_naissance", v)}
            /></IdentityControl>
          </div>
          {deceased && (
            <div className="admin-guided-fields two admin-death-fields">
              <Field
                label={t("registration.newForm.deathDate")}
                type="date"
                value={draft.date_deces}
                onChange={(v) => update("date_deces", v)}
              />
              <IdentityControl icon="calendar"><Field
                label={t("registration.newForm.deathYear")}
                type="number"
                value={draft.annee_deces}
                onChange={(v) => update("annee_deces", v)}
              /></IdentityControl>
            </div>
          )}
        </IdentitySection>
        <IdentitySection kind="coordinates" title={"2. " + t("admin.guidedCoordinates")} description={t("admin.guidedCoordinatesHelp")}>
          <div className="admin-guided-fields four">
            <IdentityControl icon="house"><Field
              label={t("registration.newForm.address")}
              value={draft.adresse}
              onChange={(v) => update("adresse", v)}
            /></IdentityControl>
            <IdentityControl icon="globe"><Select
              label={t("registration.newForm.country")}
              value={draft.id_pays}
              onChange={(v) =>
                setDraft((c) => ({
                  ...c,
                  id_pays: v,
                  id_region: "",
                  id_ville: "",
                }))
              }
              options={pays.map((x) => [x.id, x.nom])}
            /></IdentityControl>
            <IdentityControl icon="map"><Select
              label={t("registration.newForm.region")}
              value={draft.id_region}
              onChange={(v) =>
                setDraft((c) => ({ ...c, id_region: v, id_ville: "" }))
              }
              options={regions
                .filter((x) => x.id_pays === draft.id_pays)
                .map((x) => [x.id, x.nom])}
              disabled={!draft.id_pays}
            /></IdentityControl>
            <IdentityControl icon="city"><Select
              label={t("registration.newForm.city")}
              value={draft.id_ville}
              onChange={(v) => update("id_ville", v)}
              options={villes
                .filter((x) => x.id_region === draft.id_region)
                .map((x) => [x.id, x.nom])}
              disabled={!draft.id_region}
            /></IdentityControl>
            <IdentityControl icon="phone"><Field
              label={t("registration.newForm.phone")}
              value={draft.telephone}
              onChange={(v) => update("telephone", v)}
            /></IdentityControl>
            <IdentityControl icon="message"><Field
              label={t("registration.newForm.whatsapp")}
              value={draft.whatsapp}
              onChange={(v) => update("whatsapp", v)}
            /></IdentityControl>
            <IdentityControl icon="email"><Field
              label={t("registration.newForm.email")}
              type={emailType}
              value={draft.email}
              onChange={(v) => update("email", v)}
            /></IdentityControl>
            <IdentityControl icon="link"><Field
              label={t("registration.newForm.facebook")}
              value={draft.facebook}
              onChange={(v) => update("facebook", v)}
            /></IdentityControl>
            <IdentityControl icon="link"><Field
              label={t("registration.newForm.facebookLink")}
              value={draft.lien_facebook}
              onChange={(v) => update("lien_facebook", v)}
            /></IdentityControl>
          <div className="pif-link"><IdentityControl icon="family"><Select
            label={t("registration.newForm.link")}
            value={draft.id_lien}
            onChange={(v) => update("id_lien", v)}
            options={liens.map((x) => [x.id, refLabel(x, language)])}
          /></IdentityControl></div>
          </div>
        </IdentitySection>
        <IdentitySection kind="family" title={"3. " + t("admin.guidedFamily")} description={t("admin.guidedFamilyHelp")}>
          <div className="admin-guided-family">
            <section>
              <h3>{t("admin.attachment")}</h3>
              <div className="admin-guided-fields three">
                <div className="admin-guided-branch-field"><IdentityControl icon="family"><Select
                  label={t("admin.razambe")}
                  value={draft.id_razambe}
                  disabled={Boolean(pendingFamily)}
                  onChange={(v) =>
                    setDraft((c) => ({
                      ...c,
                      id_razambe: v,
                      id_taranaka: "",
                      id_sampana: "",
                    }))
                  }
                  options={razambes.map((x) => [x.id, x.nom])}
                /></IdentityControl><button type="button" className="admin-guided-branch-add" aria-label={t("admin.addRazambe")} onClick={() => openBranchCreate("RAZAMBE")}>{t("admin.branchAdd")}</button></div>
                <div className="admin-guided-branch-field"><IdentityControl icon="family"><Select
                  label={t("admin.taranaka")}
                  value={draft.id_taranaka}
                  onChange={(v) =>
                    setDraft((c) => ({ ...c, id_taranaka: v, id_sampana: "" }))
                  }
                  options={taranakas.map((x) => [x.id, x.nom])}
                  disabled={!draft.id_razambe || Boolean(pendingFamily)}
                /></IdentityControl><button type="button" className="admin-guided-branch-add" aria-label={t("admin.addTaranaka")} onClick={() => openBranchCreate("TARANAKA")}>{t("admin.branchAdd")}</button></div>
                <div className="admin-guided-branch-field"><IdentityControl icon="family"><Select
                  label={t("admin.sampana")}
                  value={draft.id_sampana}
                  onChange={(v) => update("id_sampana", v)}
                  options={sampanas.map((x) => [x.id, x.nom])}
                  disabled={!draft.id_taranaka || Boolean(pendingFamily)}
                /></IdentityControl><button type="button" className="admin-guided-branch-add" aria-label={t("admin.addSampana")} onClick={() => openBranchCreate("SAMPANA")}>{t("admin.branchAdd")}</button></div>
              </div>
              {branchCreateHint && <p className="person-edit-branch-hint" role="status">{branchCreateHint}</p>}
            </section>
            <section className="admin-guided-relations">
              <div>
                <h3>{t("admin.relationTitle")}</h3>
                <p>{t("admin.relationHelp")}</p>
              </div>
              <button
                className="admin-button"
                type="button"
                onClick={openModal}
              >
                + {t("admin.addRelation")}
              </button>
              <RelationTable
                relations={draft.relations}
                types={types}
                onRemove={(index) =>
                  setDraft((c) => ({
                    ...c,
                    relations: c.relations.filter((_, i) => i !== index),
                  }))
                }
                t={t}
              />
            </section>
          </div>
        </IdentitySection>
</div>;
}

interface PersonProfileSectionsProps {
  draft: Draft; setDraft: Dispatch<SetStateAction<Draft>>; t: ReturnType<typeof useLanguage>["t"]; grouped: boolean;
  domains: DomaineActivite[]; activities: Activite[]; skills: Competence[]; interests: CentreInteret[];
  catalogLabel: (item: {traductions: {libelle: string;code_langue?: string}[]}) => string;
  activityDomain: string; setActivityDomain: Dispatch<SetStateAction<string>>;
  activitySearch: string; setActivitySearch: Dispatch<SetStateAction<string>>;
  skillSearch: string; setSkillSearch: Dispatch<SetStateAction<string>>;
  interestSearch: string; setInterestSearch: Dispatch<SetStateAction<string>>;
  activitiesExpanded: boolean; setActivitiesExpanded: Dispatch<SetStateAction<boolean>>;
  skillsExpanded: boolean; setSkillsExpanded: Dispatch<SetStateAction<boolean>>;
  interestsExpanded: boolean; setInterestsExpanded: Dispatch<SetStateAction<boolean>>;
  availableActivities: Activite[]; availableSkills: Competence[]; availableInterests: CentreInteret[];
  displayCatalog: <T>(entries: T[],expanded: boolean,term: string) => T[];
  remainingCount: (entries: unknown[]) => number; photoPreview: string | null;
}
function PersonProfileSections({draft,setDraft,t,grouped,domains,activities,skills,interests,catalogLabel,activityDomain,setActivityDomain,activitySearch,setActivitySearch,skillSearch,setSkillSearch,interestSearch,setInterestSearch,activitiesExpanded,setActivitiesExpanded,skillsExpanded,setSkillsExpanded,interestsExpanded,setInterestsExpanded,availableActivities,availableSkills,availableInterests,displayCatalog,remainingCount,photoPreview}: PersonProfileSectionsProps) {
  return <div className="pif-sections person-profile-sections">        <IdentitySection kind="activity" title={(grouped ? 4 : 1) + ". " + t("personProfile.activityTitle")} description={t("personProfile.activityHelp")}>
          <div className="admin-profile-grid">
            <div>
              <IdentityControl icon="domain"><Select
                label={t("registration.newForm.domain")}
                value={activityDomain}
                onChange={setActivityDomain}
                options={domains.map((x) => [x.id, catalogLabel(x)])}
              /></IdentityControl>
              <IdentityControl icon="search"><Field
                label={t("registration.newForm.searchActivity")}
                value={activitySearch}
                onChange={setActivitySearch}
              /></IdentityControl>
              <div
                className={`admin-catalog-list ${activitiesExpanded || activitySearch.trim() ? "expanded" : ""}`}
              >
                {displayCatalog(
                  availableActivities,
                  activitiesExpanded,
                  activitySearch,
                ).map((x) => (
                  <button
                    type="button"
                    className="reference-chip"
                    key={x.id}
                    disabled={!grouped && draft.activites.length >= 20}
                    onClick={() =>
                      setDraft((d) => (grouped && d.activites.length >= 20 ? d : {
                        ...d,
                        activites: [
                          ...d.activites,
                          {
                            id_activite: x.id,
                            lieu_travail: null,
                            etude_en_cours: null,
                            formations: null,
                            experience_anterieur: null,
                            diplome_ou_apprentissage: null,
                          },
                        ],
                      }))
                    }
                  >
                    <Plus size={17} aria-hidden="true" />{catalogLabel(x)}
                  </button>
                ))}
              </div>
              {!activitySearch.trim() && availableActivities.length > 6 && (
                <button
                  className="admin-catalog-toggle"
                  type="button"
                  onClick={() => setActivitiesExpanded((value) => !value)}
                >
                  {activitiesExpanded
                    ? t("admin.seeLessCompact")
                    : `${t("admin.seeMoreCompact")} (${remainingCount(availableActivities)})`}
                </button>
              )}
            </div>
            <div>
              {draft.activites.length === 0 && <p className="pp-empty">{t("personProfile.empty")}</p>}{draft.activites.map((a, i) => (
                <article className="admin-profile-selected" key={a.id_activite}><header className="pp-selected-header"><BriefcaseBusiness size={20} aria-hidden="true" />
                  <b>
                    {catalogLabel(
                      activities.find((x) => x.id === a.id_activite) ?? {
                        traductions: [],
                      },
                    )}
                  </b>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        activites: d.activites.filter((_, n) => n !== i),
                      }))
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />{t("registration.newForm.remove")}
                  </button></header>
                  {(
                    [
                      "lieu_travail",
                      "etude_en_cours",
                      "formations",
                      "experience_anterieur",
                      "diplome_ou_apprentissage",
                    ] as const
                  ).map((k) => (
                    <IdentityControl icon={({lieu_travail:"work",etude_en_cours:"study",formations:"training",experience_anterieur:"experience",diplome_ou_apprentissage:"award"} as const)[k]}><Field
                      key={k}
                      label={
                        (
                          {
                            lieu_travail: t("registration.newForm.workPlace"),
                            etude_en_cours: t("registration.newForm.studies"),
                            formations: t("registration.newForm.training"),
                            experience_anterieur: t(
                              "registration.newForm.experience",
                            ),
                            diplome_ou_apprentissage: t(
                              "registration.newForm.diploma",
                            ),
                          } as Record<string, string>
                        )[k]
                      }
                      value={a[k] ?? ""}
                      onChange={(v) =>
                        setDraft((d) => ({
                          ...d,
                          activites: d.activites.map((z, n) =>
                            n === i ? { ...z, [k]: v } : z,
                          ),
                        }))
                      }
                    /></IdentityControl>
                  ))}
                </article>
              ))}
            </div>
          </div>
        </IdentitySection>
        <IdentitySection kind="skill" title={(grouped ? 5 : 2) + ". " + t("registration.newForm.competences")} description={t("personProfile.skillHelp")}>
          <div className="admin-profile-grid">
            <div>
              <IdentityControl icon="search"><Field
                label={t("registration.newForm.searchSkill")}
                value={skillSearch}
                onChange={setSkillSearch}
              /></IdentityControl>
              <div
                className={`admin-catalog-list ${skillsExpanded || skillSearch.trim() ? "expanded" : ""}`}
              >
                {displayCatalog(
                  availableSkills,
                  skillsExpanded,
                  skillSearch,
                ).map((x) => (
                  <button
                    type="button"
                    className="reference-chip"
                    key={x.id}
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        competences: [
                          ...d.competences,
                          { id_competence: x.id, partageable: false },
                        ],
                      }))
                    }
                  >
                    <Plus size={17} aria-hidden="true" />{catalogLabel(x)}
                  </button>
                ))}
              </div>
              {!skillSearch.trim() && availableSkills.length > 6 && (
                <button
                  className="admin-catalog-toggle"
                  type="button"
                  onClick={() => setSkillsExpanded((value) => !value)}
                >
                  {skillsExpanded
                    ? t("admin.seeLessCompact")
                    : `${t("admin.seeMoreCompact")} (${remainingCount(availableSkills)})`}
                </button>
              )}
            </div>
            <div>
              {draft.competences.length === 0 && <p className="pp-empty">{t("personProfile.empty")}</p>}{draft.competences.map((x, i) => (
                <article
                  className="admin-profile-selected"
                  key={x.id_competence}
                ><header className="pp-selected-header"><Award size={20} aria-hidden="true" />
                  <b>
                    {catalogLabel(
                      skills.find((s) => s.id === x.id_competence) ?? {
                        traductions: [],
                      },
                    )}
                  </b>
                  <label>
                    <input
                      type="checkbox"
                      checked={x.partageable}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          competences: d.competences.map((z, n) =>
                            n === i
                              ? { ...z, partageable: e.target.checked }
                              : z,
                          ),
                        }))
                      }
                    />
                    {x.partageable
                      ? t("registration.newForm.shareable")
                      : t("registration.newForm.notShareable")}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        competences: d.competences.filter((_, n) => n !== i),
                      }))
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />{t("registration.newForm.remove")}
                  </button></header>
                </article>
              ))}
            </div>
          </div>
        </IdentitySection>
        <IdentitySection kind="interest" title={(grouped ? 6 : 3) + ". " + t("registration.newForm.interests")} description={t("personProfile.interestHelp")}>
          <div className="admin-profile-grid">
            <div>
              <IdentityControl icon="search"><Field
                label={t("registration.newForm.searchInterest")}
                value={interestSearch}
                onChange={setInterestSearch}
              /></IdentityControl>
              <div
                className={`admin-catalog-list ${interestsExpanded || interestSearch.trim() ? "expanded" : ""}`}
              >
                {displayCatalog(
                  availableInterests,
                  interestsExpanded,
                  interestSearch,
                ).map((x) => (
                  <button
                    type="button"
                    className="reference-chip"
                    key={x.id}
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        centres: [...d.centres, { id_centre_interet: x.id }],
                      }))
                    }
                  >
                    <Plus size={17} aria-hidden="true" />{catalogLabel(x)}
                  </button>
                ))}
              </div>
              {!interestSearch.trim() && availableInterests.length > 6 && (
                <button
                  className="admin-catalog-toggle"
                  type="button"
                  onClick={() => setInterestsExpanded((value) => !value)}
                >
                  {interestsExpanded
                    ? t("admin.seeLessCompact")
                    : `${t("admin.seeMoreCompact")} (${remainingCount(availableInterests)})`}
                </button>
              )}
            </div>
            <div>
              {draft.centres.length === 0 && <p className="pp-empty">{t("personProfile.empty")}</p>}{draft.centres.map((x, i) => (
                <article
                  className="admin-profile-selected"
                  key={x.id_centre_interet}
                ><header className="pp-selected-header"><Star size={20} aria-hidden="true" />
                  <b>
                    {catalogLabel(
                      interests.find((s) => s.id === x.id_centre_interet) ?? {
                        traductions: [],
                      },
                    )}
                  </b>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        centres: d.centres.filter((_, n) => n !== i),
                      }))
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />{t("registration.newForm.remove")}
                  </button></header>
                </article>
              ))}
            </div>
          </div>
        </IdentitySection>
        <IdentitySection kind="photo" title={(grouped ? 7 : 4) + ". " + t("admin.photo")} description={t("personProfile.photoHelp")}>
          <p className="admin-profile-help">{t("admin.guidedPhotoHelp")}</p>
          {draft.photo && photoPreview ? (
            <div className="admin-local-photo-preview">
              <img src={photoPreview} alt="" />
              <div>
                <b>{draft.photo.name}</b>
                <small>{formatFileSize(draft.photo.size)}</small>
                <label className="admin-entry-mode-outline">
                  <Upload size={17} aria-hidden="true" />{t("admin.photoReplace")}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      if (file && isSupportedPhoto(file))
                        setDraft((current) => ({ ...current, photo: file }));
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="admin-photo-remove"
                  onClick={() =>
                    setDraft((current) => ({ ...current, photo: null }))
                  }
                >
                  <Trash2 size={16} aria-hidden="true" />{t("registration.newForm.remove")}
                </button>
              </div>
            </div>
          ) : (
            <label className="admin-photo-unavailable"><Camera size={32} aria-hidden="true" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (file && isSupportedPhoto(file))
                    setDraft((current) => ({ ...current, photo: file }));
                }}
              />
              <b>{t("admin.addPhoto")}</b>
              <small>{t("admin.photoFormats")}</small>
            </label>
          )}
        </IdentitySection>
</div>;
}

function ReviewPrivacyIcon({field}: {field: keyof Confidentialite}) {
  const Icon = {email: Mail, telephone: Phone, whatsapp: MessageCircle, facebook: Link2, adresse: House, photo: Image}[field];
  return <Icon size={23} />;
}
