# PITIK'ORANA — Frontend

Ce dépôt React, TypeScript et Vite porte les pages publiques et authentifiées, les interfaces ADMIN et membre et le client de l’API Express. Le backend associé est `E:/FJKM FALIMANJAKA/backend_pitikorana`. Dans un worktree, utiliser le dépôt compagnon indiqué par la fiche du module.

Consulter dans le backend `docs/MODULES.md`, `docs/ARCHITECTURE.md`, `docs/INTEGRATION.md` et la fiche sous `docs/modules/` selon le besoin.

## Règles de travail

- Une tâche, un module et un périmètre explicite. Lire sa fiche, puis seulement les sections communes et les différences utiles. Réutiliser les décisions et résultats existants. Éviter les audits globaux et les rapports répétitifs.
- Vérifier l’état Git au départ. Préserver les changements suivis, non suivis et ignorés. Si des travaux se chevauchent, signaler le conflit avant de toucher aux fichiers concernés.
- Coordonner toute modification des fichiers communs avec le responsable de l’intégration. Consigner les dépendances entre dépôts et la paire de commits attendue.
- Privilégier les tests ciblés existants avec services simulés. Réserver les suites globales à l’intégration. Vérifier les différences avant de rendre le lot. Signaler ce qui reste à tester en environnement réel.
- Garder les secrets hors des sorties, des rapports et de Git. Lire les exemples de configuration pour connaître les noms de variables. Utiliser des données fictives dans les vérifications.
- Autorisation explicite requise avant tout accès à Supabase ou DirectAdmin, et avant tout commit, push, pull, merge, reset, rebase, stash, déploiement ou création de branche ou de worktree.
- Les migrations SQL sont appliquées manuellement par le propriétaire, après confirmation de la cible et de leur état. La préparation ou la présence d’un script dans Git ne vaut pas application.

## Fichiers à coordonner

`src/routes/AppRouter.tsx`, les gardes de routes, `src/contexts/AuthContext.tsx`, les layouts et menus, `src/i18n/`, `src/index.css`, `src/api/apiClient.ts` et les contrats partagés. Maintenir FR/MG ensemble et faire vérifier les changements de contrat avec le backend. Les gardes frontend complètent les autorisations serveur.
