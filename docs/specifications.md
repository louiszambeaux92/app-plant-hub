# Spécifications du MVP

## Usage et principes

Environ 70 plantes dans la chambre et le salon, arrosées au fil de l'eau selon le substrat, l'aspect ou l'instinct. Peu de notes.
Difficultés : plantes oubliées dans les coins, tuteurs en sphaigne à garder humides, engrais, nuisibles.
Un tuteur à arroser se suit comme une plante, avec son propre rythme.

- L'application dit quelles plantes aller voir, sans imposer d'arroser.
- Noter une action prend un seul geste, y compris pour plusieurs plantes.
- Les retards ne s'empilent pas en liste culpabilisante : les plantes les plus anciennement vues passent en tête.

## User stories (toutes indispensables)

| ID   | Je veux…                           | Critères d'acceptation                                                                                                                                                                                                                                                                               |
| ---- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US1  | ajouter une plante rapidement      | Un nom suffit ; photo, espèce et pièce facultatives                                                                                                                                                                                                                                                  |
| US2  | parcourir mes plantes par pièce    | Filtre par pièce, recherche par nom, dates de dernière vérification et de dernier arrosage visibles                                                                                                                                                                                                  |
| US3  | choisir le rythme de vérification  | Intervalle unique en jours, modifiable, ou aucun rappel                                                                                                                                                                                                                                              |
| US4  | voir les plantes à aller voir      | Liste groupée par pièce, les plus en retard en tête ; une notification par jour au plus                                                                                                                                                                                                              |
| US5  | suivre l'arrosage                  | « Arrosée » ; « Vérifiée, pas arrosée » avec choix du délai ; « Reporter » ; arrosage hors rappel ; historique, sélection multiple, annulation                                                                                                                                                       |
| US7  | suivre l'engrais                   | Intervalle par plante, suspension manuelle, date du dernier apport                                                                                                                                                                                                                                   |
| US8  | suivre une infestation             | Signaler le nuisible, noter les traitements, rappel de contrôle, clôture                                                                                                                                                                                                                             |
| US9  | ne pas perdre mes données          | Export puis import restituent plantes, historique et photos                                                                                                                                                                                                                                          |
| US10 | saisir une grande collection       | Pièces, photos en série pièce par pièce (une photo = une plante), espèce choisie dans le catalogue, qui pré-remplit le nom, rythme appliqué à plusieurs plantes, détails plus tard, reprise après interruption ; pièce suivante avec arrêt possible ; premiers rappels étalés sur la durée du rythme |
| US11 | voir l'état sur un tableau de bord | Indicateurs distincts pour arrosage, engrais et traitement ; tâches repérables d'un coup d'œil ; accès direct à l'action                                                                                                                                                                             |

## Règles de rappel

Le prochain rappel part toujours de la dernière décision. Avec un rythme de 14 jours :

1. Jour 0 : rappel. Pas besoin d'eau, revérifier dans 3 jours.
2. Jour 3 : arrosage.
3. Jour 17 : nouveau rappel.

Le délai choisi ne modifie pas le rythme habituel. Pas d'intervalles saisonniers dans le MVP.

## Fonctions futures (V2 probable)

- Tâches personnalisables par plante : rempotage, « cut & extend » du tuteur.
- Boutures : ajout depuis une de ses plantes, un menu d'ajout ou un échange.
