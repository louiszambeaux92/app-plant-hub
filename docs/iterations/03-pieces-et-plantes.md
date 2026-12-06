# Itération 3 : pièces, ajout et liste des plantes

## Objectif

Pouvoir créer ses pièces, ajouter des plantes une par une et les retrouver dans une liste, sur le téléphone.

## Périmètre

| #   | Fonction         | Détail                                                                                                                                          |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Navigation       | Onglets Aujourd’hui (vide pour l’instant), Mes plantes, Réglages ; bouton « + Ajouter » sur Mes plantes                                         |
| 2   | Pièces           | Créer, renommer, réordonner, supprimer, depuis Réglages. Les plantes d'une pièce supprimée deviennent « sans pièce »                            |
| 3   | Ajout (US1, US3) | Nom obligatoire. Pièce facultative. Rythme de vérification : intervalle en jours ou « aucun rappel »                                            |
| 4   | Liste (US2)      | Grille de cartes, recherche par nom, filtre par pièce (Toutes, chaque pièce, Sans pièce), dates de dernière vérification et de dernier arrosage |
| 5   | Fiche            | Modifier le nom, la pièce et le rythme ; supprimer la plante                                                                                    |

**Reporté :** photos et assistant de pièces (itération 5), espèce (catalogue à constituer), actions d'arrosage (itération 4).

## Règles

1. **Première échéance d'une plante ajoutée seule :** choisie à l'ajout, entre « Vue aujourd'hui » (jour de l'ajout + intervalle, choix par défaut) et « À voir aujourd'hui » (échéance le jour même). L'étalement concerne l'ajout en série (itération 5).
2. **Dernière vérification :** dernier événement « arrosée » ou « vérifiée ». Un arrosage vaut une vérification.
3. **Changement de rythme :** prochaine échéance = jour de la dernière action + nouvel intervalle, ou jour du changement + intervalle s'il n'y a aucune action. Passer à « aucun rappel » efface l'échéance.
4. **Suppression d'une plante :** après confirmation, la plante et son historique sont effacés. Pas d'archivage.
5. **Suppression d'une pièce :** si elle contient des plantes, on choisit où les déplacer (une autre pièce ou « sans pièce »).
6. **Tri de la liste :** par nom, sans tenir compte des accents ni de la casse.
7. **Nom :** obligatoire. Quand le catalogue existera, choisir une espèce préremplira le nom, qui restera modifiable.

## Découpage technique

| Couche      | Contenu                                                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | Règle de changement de rythme, normalisation pour la recherche et le tri, avec leurs tests                                        |
| `db/`       | `room-repository.ts` et `plant-repository.ts` (création, modification, liste filtrée avec les dernières dates), testés sur SQLite |
| `features/` | Formulaire de plante, carte de plante, sélecteur de pièce, champ de rythme                                                        |
| `app/`      | `(tabs)/_layout.tsx` et un écran par onglet, `plants/[id].tsx` pour la fiche                                                      |

Aucune modification du schéma n'est prévue : les dates affichées se déduisent des événements.
Les écrans relisent la base avec `useLiveQuery` de Drizzle, à confirmer avec la documentation.

## Critères de fin

- `npm run check` passe.
- Sur le téléphone : créer deux pièces, ajouter trois plantes dont une sans pièce, les retrouver par la recherche et le filtre, modifier le rythme d'une plante, en supprimer une, supprimer une pièce en déplaçant ses plantes.
- `CLAUDE.md` est mis à jour.

## Estimation

Environ 15 à 20 h, soit 2 à 3 semaines.
