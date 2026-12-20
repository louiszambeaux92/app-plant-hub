# Architecture du MVP

Application Expo en TypeScript, entièrement locale, sans backend.

## Décisions

| #    | Décision                                                               | Raison                                  | Contrepartie                      |
| ---- | ---------------------------------------------------------------------- | --------------------------------------- | --------------------------------- |
| ADR1 | Expo et TypeScript strict                                              | Un seul code, Android puis iOS          | Dépendance à Expo                 |
| ADR2 | Expo Router                                                            | Écrans organisés par fichiers           | Conventions à apprendre           |
| ADR3 | expo-sqlite et Drizzle                                                 | Requêtes typées, migrations versionnées | Une couche de plus                |
| ADR4 | Notifications locales (expo-notifications), une par jour au plus       | Aucun serveur                           | Fiabilité à vérifier sur appareil |
| ADR5 | Photos compressées (~1600 px) en fichiers, chemin relatif en base      | Base légère, export simple              | Cohérence à garder                |
| ADR6 | Catalogue JSON versionné et embarqué, statut « à vérifier / vérifiée » | Hors ligne, relisible dans Git          | Mise à jour avec l'application    |
| ADR7 | Règles métier en fonctions pures testées avec Jest                     | Testables sans téléphone                | Discipline de séparation          |
| ADR8 | UUID et date de modification sur chaque enregistrement modifiable      | Prépare la synchronisation V2           | Léger surcoût                     |

## Modèle de données

Référence : `src/db/schema.ts`. Une plante porte plusieurs tâches récurrentes, chaque action laisse un événement.
Les espèces du catalogue vivent dans le JSON, les espèces personnelles en base.

## Règles d'échéance

| Action                                  | Prochaine échéance              |
| --------------------------------------- | ------------------------------- |
| Arrosée, engrais donné, traitement fait | jour de l'action + intervalle   |
| Vérifiée pas arrosée, reporter          | jour de l'action + délai choisi |

Une échéance est une date locale sans heure. Seule la dernière action d'une tâche peut être annulée ;
l'échéance précédente, conservée dans l'événement, est alors restaurée.

## Itérations

Voir la liste d'avancement dans `CLAUDE.md`. L'application devient utilisable après l'itération 5 ;
l'export (6) vient avant de s'y fier. Les espèces et le catalogue forment l'itération 7. Estimation globale : 110 à 160 h.

## Stratégie de test

| Niveau       | Outil                        | Portée                                           |
| ------------ | ---------------------------- | ------------------------------------------------ |
| Statique     | TypeScript, ESLint, Prettier | Tout le code, en CI                              |
| Unitaire     | Jest                         | Échéances, annulation, étalement                 |
| Données      | Jest sur SQLite de test      | Migrations, export puis import, catalogue valide |
| Composants   | React Native Testing Library | Parcours critiques                               |
| Bout en bout | Maestro, en local            | Ajouter une plante, l'arroser                    |
| Manuel       | Téléphone Android            | Notifications, appareil photo, restauration      |

Un bug corrigé reçoit un test qui le reproduit. Pas d'objectif global de couverture.
