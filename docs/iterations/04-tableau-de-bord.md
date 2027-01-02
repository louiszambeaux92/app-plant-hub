# Itération 4 : tableau de bord et vérification

## Objectif

Ouvrir l'application, voir les plantes à aller voir, et noter en un geste ce qu'on en a fait, sur une plante ou pendant une tournée.

## Périmètre

| #   | Fonction                  | Détail                                                                                                                                                                    |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Tableau de bord (US4)     | Onglet Aujourd'hui : bandeau « N plantes vous attendent », compteur « À voir », plantes à voir groupées par pièce, en grille à 2 colonnes                                 |
| 2   | Vérification (US5)        | Un appui sur une carte ouvre l'écran de vérification : « Arrosée », « Vérifiée, pas arrosée » (revérifier dans 1, 3 ou 7 jours), « Pas le temps, reporter »               |
| 3   | Tournée (US5)             | « Commencer mes vérifications » : pièce par pièce, une action par plante, enregistrée tout de suite. « Terminer » fait le bilan (révisé à l'itération 8, voir la règle 7) |
| 4   | Annulation (US5)          | Après une action, un bandeau « Monstera arrosée · Annuler » pendant quelques secondes. Annuler restaure les échéances précédentes                                         |
| 5   | Ajout : dernier arrosage  | Le choix du premier rappel est remplacé par « Dernier arrosage » : aujourd'hui, il y a N jours, ou je ne sais pas                                                         |
| 6   | Fiche : hors rappel (US5) | Sur la fiche, bouton « Arrosée aujourd'hui », même quand la plante n'est pas à voir                                                                                       |
| 7   | Fiche : historique (US5)  | Liste des actions de la plante, la plus récente en tête (date et type), avec « Annuler » sur la dernière                                                                  |

**Reporté :** engrais et soins, leurs pastilles, leurs compteurs et la question « Dernier engrais » à l'ajout (itération 9) ; notifications (itération 8) ; photos (itération 5) ; test Maestro (voir décisions).

## Règles

1. **Plante à voir :** son échéance est passée ou tombe aujourd'hui. Une plante sans rappel n'apparaît jamais. La tâche consiste à aller voir la plante, et à l'arroser seulement si besoin : les textes disent « À voir », pas « À arroser ».
2. **Ordre :** les pièces dans l'ordre choisi dans Réglages, « Sans pièce » en dernier. Dans une pièce, l'échéance la plus ancienne en tête, puis par nom. Une pièce sans plante à voir n'est pas affichée.
3. **Retard :** la carte indique « À voir aujourd'hui » ou « À voir depuis 3 jours », sans compteur rouge.
4. **Échéances après une action** (règles déjà codées à l'itération 2) :
   - Arrosée : jour de l'arrosage + rythme.
   - Vérifiée, pas arrosée : aujourd'hui + délai choisi. Compte comme une vérification.
   - Reporter : demain. Ne compte pas comme une vérification.
5. **Date de l'action :** toujours aujourd'hui, sauf le dernier arrosage saisi à l'ajout. Noter après coup un arrosage d'hier n'est pas prévu (backlog si le besoin revient).
6. **Dernier arrosage à l'ajout** (remplace la règle 1 de l'itération 3) :
   - « Aujourd'hui » (par défaut) ou « Il y a N jours » : un arrosage est enregistré à cette date, et la première échéance vaut cette date + rythme.
   - Si cette échéance est déjà passée, la plante est à voir aujourd'hui.
   - « Je ne sais pas » : aucun arrosage enregistré, la plante est à voir aujourd'hui.
   - Sans rythme (« aucun rappel ») : l'arrosage saisi est enregistré, sans échéance.
   - Pas de question sur la vérification : un arrosage vaut une vérification.
7. **Tournée (révisée à l'itération 8, à la demande de Louis) :** elle se fait pièce par pièce.
   - Le bouton « Commencer mes vérifications » (ou un appui long sur une carte, ou la notification du jour) ouvre la première pièce à voir, dans l'ordre des réglages. Seule cette pièce s'affiche, avec « Pièce 1 sur 3 » et « 2 sur 5 notées ».
   - Chaque plante a deux boutons : « Arroser » (« Arrosée » une fois touché) et « Pas besoin ». Rien n'est noté par défaut, et la photo ne note rien. « Arrosée » enregistre un arrosage ; « Pas besoin » une vérification, à revoir dans 3 jours (autre délai : écran de vérification). Appuyer sur le bouton déjà choisi annule ; appuyer sur l'autre remplace.
   - « Pièce suivante » (« Terminer » sur la dernière pièce) ne se valide que quand chaque plante de la pièce a une action. Il n'y a plus de « Toutes arrosées » ni de plantes « pas vues » à reporter.
   - « Quitter » ferme la tournée (le bouton retour d'Android aussi) : les plantes notées le restent, les autres restent à voir.
   - « Terminer » affiche un bilan (« 5 arrosées, 2 vérifiées ») et « Retour à Aujourd'hui ».
   - Chaque action est enregistrée tout de suite : rien n'est perdu si l'application se ferme en pleine tournée.
8. **Annulation :** seule la dernière action d'une plante s'annule. Le bandeau annule exactement les actions qu'il annonce ; si l'une d'elles n'est plus la dernière de sa plante, elle est laissée telle quelle. Pendant la tournée, il n'y a pas de bandeau : appuyer à nouveau sur le bouton choisi annule.
9. **Tableau vide :** message « Tout le monde est à jour » et la date du prochain rappel, s'il y en a un.

## Découpage technique

| Couche      | Contenu                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | `today.ts` : filtre des plantes à voir, regroupement par pièce et tri ; première échéance d'après le dernier arrosage ; bilan de tournée ; avec leurs tests   |
| `db/`       | `recordActions` (plusieurs tâches, une transaction), `undoEvents` (annule des événements précis), `listHistory` ; identifiant de la tâche dans `PlantSummary` |
| `features/` | `today/` : carte à voir, section de pièce, barre et bilan de tournée ; `undo/` : bandeau d'annulation ; formulaire de plante revu                             |
| `app/`      | `(tabs)/index.tsx` pour le tableau de bord, `plants/[id]/check.tsx` pour la vérification ; fiche complétée                                                    |

Aucune modification du schéma : `events.previousDue` permet déjà l'annulation, et `events.day` accepte une date passée.
Tests d'écran RNTL pour les parcours critiques : arroser une plante, vérifier avec un délai, faire une tournée et la terminer, annuler, ajouter une plante arrosée il y a quelques jours.

## Critères de fin

- `npm run check` passe.
- Sur le téléphone, avec quatre plantes à voir dans deux pièces :
  - en arroser une, en vérifier une à 3 jours, en reporter une, puis annuler une action ;
  - faire une tournée : en arroser deux, en marquer une « Pas besoin », corriger une erreur d'un second appui, passer à la pièce suivante puis terminer sur le bilan ;
  - ajouter une plante arrosée il y a 5 jours et retrouver « Arrosée il y a 5 j » dans la liste ;
  - arroser une plante depuis sa fiche hors rappel, et retrouver ces actions dans l'historique.
- Passer minuit l'application ouverte : le tableau de bord se met à jour.
- `CLAUDE.md` est mis à jour.

## Décisions

1. **Écart avec la maquette :** le tableau de bord n'affiche que les plantes à voir, pas celles à jour (« Dans 5 jours »). Les autres sont dans Mes plantes, et le tableau reste court avec 70 plantes.
2. **Reporter :** toujours à demain, sans choix de délai, pour garder un seul geste.
3. **Test Maestro (bout en bout) :** reporté à une branche `chore/` après cette itération, car il demande d'installer Maestro et Java sur le poste.
4. **Libellés « À voir » :** le compteur « Arrosage » et la pastille goutte de la maquette laissaient croire qu'il fallait arroser. Ils deviennent « À voir » et un œil. La goutte reste pour l'état « ✓ Arrosée ».
5. **Tournée plutôt que sélection puis action :** sélectionner sans rien enregistrer puis choisir une action demandait deux gestes, et « Terminer » ne faisait que fermer. Dans la tournée, chaque appui dit ce qu'on a fait.
6. **Dernier arrosage plutôt que premier rappel :** demander ce qu'on sait (la date du dernier arrosage) plutôt qu'un choix abstrait. La même question existera pour l'engrais à l'itération 8.

## Estimation

Environ 18 à 24 h, soit 3 à 4 semaines.
