# Itération 9 : engrais et nuisibles

Cadrage validé par Louis. Les textes sont acceptés pour l'instant, à revoir à l'usage.

## Objectif

Suivre l'engrais (US7) comme un « arrosage avec engrais », suivre les infestations (US8), et voir les deux sur le tableau de bord (US11).

## Périmètre

| #   | Fonction                | Détail                                                                                                                                                    |
| --- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Engrais d'une plante    | Au formulaire d'ajout (facultatif) et sur la fiche : activer, rythme, dernier apport (aujourd'hui, il y a N jours, je ne sais pas), suspendre, reprendre  |
| 2   | Sélection multiple      | Sur « Mes plantes » et « Aujourd'hui » : choisir des plantes, puis « Arrosées », « Arrosées avec engrais », « Vérification », « Engrais » ou « Nuisible » |
| 3   | Arroser avec engrais    | Depuis le tableau de bord quand l'engrais est prévu, et depuis la fiche à tout moment, même sans arrosage prévu                                           |
| 4   | Infestation (US8)       | Sur la fiche : signaler un nuisible, noter un traitement, clôturer. Un rappel de contrôle revient tant qu'elle est ouverte                                |
| 5   | Tableau de bord (US11)  | Une carte par plante, avec une pastille pour l'arrosage, l'engrais et le soin ; filtres « À voir », « Engrais », « Soin » et nombres                      |
| 6   | Vérification et tournée | Noter en un geste, avec annulation                                                                                                                        |
| 7   | Historique et rappels   | Les traitements affichent le nuisible. La notification quotidienne compte aussi les plantes à traiter                                                     |

**Reporté (au backlog) :** pause générale de l'engrais, zones dans une pièce, dosage et type d'engrais. Les notes restent en V1.1, les photos d'une infestation vont au backlog, les icônes en SVG à l’itération 10.

## Règles

### Engrais

1. **Facultatif, désactivé par défaut,** pour les plantes existantes comme au formulaire d'ajout d'une plante. L'ajout en série ne le demande pas : la sélection multiple permet de le régler ensuite.
2. **Il accompagne l'arrosage.** L'engrais seul ne rend jamais une plante « à voir » et ne déclenche aucune notification.
3. **Engrais prévu :** dernier apport + rythme est passé ou tombe aujourd'hui (ou dernier apport inconnu). Il est alors proposé à la prochaine fois où la plante est à voir. Rythmes : 15, 30, 60 jours ou autre, 30 par défaut.
4. **Arrosée avec engrais** enregistre les deux d'un seul geste, et « Annuler » annule les deux.
5. **Arrosée sans engrais, ou pas besoin d'eau :** l'engrais reste prévu pour la fois suivante. Il n'y a rien à reporter.
6. **Hors rappel :** sur la fiche, « Arrosée avec engrais » est toujours disponible. Sur une plante sans suivi, l'apport est noté dans l'historique, sans activer de rythme. Si la plante a déjà été arrosée aujourd'hui, seul l'engrais est noté, sans second arrosage ; de même sur une sélection.
7. **Plante sans rappel d'arrosage :** l'engrais n'est jamais proposé, il se note depuis la fiche.
8. **Suspension de l'engrais :** il n'est plus proposé, le rythme et l'historique restent. Une plante sans suivi, elle, n'a pas de rythme.
9. **Réglé sur une sélection,** l'engrais remplace le réglage des plantes choisies, y compris celles déjà suivies. Le dernier apport connu de chaque plante est conservé, et un suivi suspendu reprend.

### Sélection multiple

10. **Entrée :** appui long sur une plante, dans « Mes plantes » comme sur « Aujourd'hui », sans bouton dédié. Sur « Aujourd'hui », l'appui long ne lance donc plus la tournée, qui garde son bouton et la notification. Le bouton retour d'Android quitte la sélection.
11. **« Tout sélectionner »** prend les plantes affichées : dans « Mes plantes » avec le filtre par pièce, toute une pièce ; sur « Aujourd'hui », toutes les plantes à voir. Une plante cochée puis masquée par la recherche ou le filtre reste sélectionnée.
12. **Arrosages :** notés pour toutes les plantes choisies, à voir ou non, avec « Annuler » pour l'ensemble.
13. **Réglages** (vérification, engrais, nuisible) : un récapitulatif avant d'appliquer (« 12 plantes »). « Vérification » change le rythme, et l'échéance repart de la dernière action de chaque plante.
14. **Nuisible :** une infestation par plante choisie ; celles qui en ont déjà une ouverte sont laissées telles quelles. Chacune se clôture séparément.

### Nuisibles

15. **Une seule infestation ouverte par plante.** Nuisibles : cochenilles, thrips, acariens (araignées rouges), pucerons, mouches du terreau, autre (nom libre).
16. **Contrôle :** rythme de 7 jours par défaut, modifiable dès le signalement. La plante est à voir le jour même, pour noter le premier traitement, même sans arrosage prévu. « Traitement fait » replanifie ; « Plus tard » renvoie à demain.
17. **Clôture :** l'infestation est datée et le rappel s'arrête. L'historique reste. Un nouveau signalement ouvre une nouvelle infestation. Elle ne s'annule pas, et seules les actions de l'infestation ouverte s'annulent depuis l'historique.

### Vérification, tournée et notification

18. **Tournée,** toujours pièce par pièce :
    - arrosage : « Arrosée » ou « Pas besoin », plus « Avec engrais », proposé même quand l'engrais n'est pas prévu (itération 10) ; un seul des trois par plante ;
    - soin, à part : « Traitement fait » ou « Plus tard » ;
    - « Pièce suivante » se valide quand tout ce qui est prévu dans la pièce est noté.
19. **Notification :** une plante compte une fois. Textes inchangés.
20. **Vérification :** une plante à traiter a un bloc « Soin » à part (« Traitement fait », « Plus tard »). Les boutons d'arrosage restent, et « Reporter » ne concerne que l'arrosage. « Arrosée avec engrais » y est proposé quand l'engrais est prévu.

## Textes proposés

- Fiche : « Engrais » · « Suivre l'engrais » · « Suspendre » · « Reprendre » · « Dernier apport » · « Arrosée avec engrais » · « Nuisibles » · « Signaler un nuisible » · « Traitement fait » · « C'est réglé »
- Carte et vérification : « Avec engrais » · « Arrosée avec engrais »
- Sélection : « Tout sélectionner » · « 12 plantes » · « Arrosées » · « Arrosées avec engrais » · « Vérification » · « Engrais » · « Nuisible »
- Confirmation de clôture : « Plus de cochenilles sur Monstera ? Le rappel de contrôle s'arrêtera. »
- Filtres : « À voir » · « Engrais » · « Soin »
- Vérification : « Soin » · « Traitement fait » · « Plus tard »

## Découpage technique

Aucune migration : `tasks` (types `fertilizing` et `treatment`, champ `active`), `infestations` et `events.infestationId` existent déjà, et l'export les contient.

| Couche      | Contenu                                                                                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | Engrais prévu, plante à voir (arrosage ou soin), compteurs, bilan de tournée ; avec leurs tests                                                             |
| `db/`       | Activer et suspendre l'engrais, actions et réglages sur une sélection, arrosage avec engrais (une transaction) et son annulation, ouvrir et clôturer un cas |
| `features/` | Sections de la fiche, sélection multiple et ses actions, formulaire d'ajout, pastilles et filtres du tableau de bord, vérification et tournée               |
| `app/`      | Écrans de saisie de l'engrais et du signalement                                                                                                             |

Trois branches, chacune testée sur le téléphone : `feat/engrais`, `feat/selection-multiple`, puis `feat/nuisibles`.

## Critères de fin

- `npm run check` passe.
- Sur le téléphone :
  - ajouter une plante avec engrais et une sans ;
  - sélectionner toute une pièce et régler son engrais, puis noter « Arrosées » sur quelques plantes et annuler ;
  - signaler un nuisible sur deux plantes à la fois ;
  - faire une tournée avec « Avec engrais » sur une plante, puis annuler ;
  - noter un arrosage avec engrais depuis la fiche d'une plante qui n'est pas à voir ;
  - signaler un nuisible, noter un traitement, clôturer, et retrouver le tout dans l'historique ;
  - exporter puis importer, et retrouver engrais et infestations.
- `CLAUDE.md` est mis à jour.

## Décisions (prises par Louis)

1. **L'engrais est un « arrosage avec engrais »,** et se note aussi depuis la fiche sans arrosage prévu.
2. **Plusieurs plantes :** une sélection multiple sur les écrans, plutôt qu'une fonction dans les Réglages. **Pause générale :** pas nécessaire maintenant (conditions stables en intérieur), au backlog.
3. **Nuisibles :** liste retenue. Les zones, utiles pour gérer les infestations, seront vues plus tard.

## Estimation

Environ 20 à 28 h, soit 3 à 4 semaines à raison de 7 h par semaine.
