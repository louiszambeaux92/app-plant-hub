# Itération 4 : tableau de bord et vérification

## Objectif

Ouvrir l'application, voir les plantes à aller voir, et noter en un geste ce qu'on en a fait, sur une plante ou plusieurs.

## Périmètre

| #   | Fonction                  | Détail                                                                                                                                                      |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Tableau de bord (US4)     | Onglet Aujourd'hui : bandeau « N plantes vous attendent », compteur Arrosage, plantes à voir groupées par pièce, en grille à 2 colonnes                     |
| 2   | Vérification (US5)        | Un appui sur une carte ouvre l'écran de vérification : « Arrosée », « Vérifiée, pas arrosée » (revérifier dans 1, 3 ou 7 jours), « Pas le temps, reporter » |
| 3   | Sélection multiple (US5)  | Appui long sur une carte : mode sélection. « Toutes » sélectionne une pièce entière. Barre d'actions : Arrosées, Vérifiées (délai), Reporter                |
| 4   | Annulation (US5)          | Après chaque action, un bandeau « 3 plantes arrosées · Annuler » pendant quelques secondes. Annuler restaure les échéances précédentes                      |
| 5   | Fiche : hors rappel (US5) | Sur la fiche, bouton « Arrosée aujourd'hui », même quand la plante n'est pas à voir                                                                         |
| 6   | Fiche : historique (US5)  | Liste des actions de la plante, la plus récente en tête (date et type), avec « Annuler » sur la dernière                                                    |

**Reporté :** engrais et soins, pastilles et compteurs correspondants (itération 8), notifications (itération 7), photos (itération 5), test Maestro (voir décisions).

## Règles

1. **Plante à voir :** son échéance d'arrosage est passée ou tombe aujourd'hui. Une plante sans rappel n'apparaît jamais.
2. **Ordre :** les pièces dans l'ordre choisi dans Réglages, « Sans pièce » en dernier. Dans une pièce, l'échéance la plus ancienne en tête, puis par nom. Une pièce sans plante à voir n'est pas affichée.
3. **Retard :** la carte indique « Aujourd'hui » ou « À voir depuis 3 jours », sans compteur rouge.
4. **Échéances après une action** (règles déjà codées à l'itération 2) :
   - Arrosée : aujourd'hui + rythme.
   - Vérifiée, pas arrosée : aujourd'hui + délai choisi. Compte comme une vérification.
   - Reporter : demain. Ne compte pas comme une vérification.
5. **Date de l'action :** toujours aujourd'hui. Noter un arrosage d'hier n'est pas prévu (backlog si le besoin revient).
6. **Sélection multiple :** une seule transaction pour toutes les plantes ; l'annulation les rétablit toutes ensemble.
7. **Annulation :** seule la dernière action d'une plante s'annule. Le bandeau annule exactement les actions qu'il annonce ; si l'une d'elles n'est plus la dernière de sa plante, elle est laissée telle quelle.
8. **Tableau vide :** message « Tout le monde est à jour » et la date du prochain rappel, s'il y en a un.

## Découpage technique

| Couche      | Contenu                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | `today.ts` : filtre des plantes à voir, regroupement par pièce et tri, texte du retard ; avec leurs tests                                                     |
| `db/`       | `recordActions` (plusieurs tâches, une transaction), `undoEvents` (annule des événements précis), `listHistory` ; identifiant de la tâche dans `PlantSummary` |
| `features/` | `today/` : carte à voir, en-tête de pièce, barre de sélection, choix du délai ; `ui/UndoBanner.tsx` : bandeau d'annulation                                    |
| `app/`      | `(tabs)/index.tsx` pour le tableau de bord, `plants/[id]/check.tsx` pour la vérification ; fiche complétée                                                    |

Aucune modification du schéma : `events.previousDue` permet déjà l'annulation.
Tests d'écran RNTL pour les parcours critiques : arroser une plante, vérifier avec un délai, sélectionner une pièce et l'arroser, annuler.

## Critères de fin

- `npm run check` passe.
- Sur le téléphone : avec quatre plantes à voir dans deux pièces, en arroser une, en vérifier une à 3 jours, en reporter une, arroser toute une pièce d'un coup puis annuler, arroser une plante depuis sa fiche hors rappel, retrouver ces actions dans l'historique.
- Passer minuit l'application ouverte : le tableau de bord se met à jour.
- `CLAUDE.md` est mis à jour.

## Décisions

1. **Écart avec la maquette :** le tableau de bord n'affiche que les plantes à voir, pas celles à jour (« Dans 5 jours »). Les autres sont dans Mes plantes, et le tableau reste court avec 70 plantes.
2. **Reporter :** toujours à demain, sans choix de délai, pour garder un seul geste.
3. **Test Maestro (bout en bout) :** reporté à une branche `chore/` après cette itération, car il demande d'installer Maestro et Java sur le poste.

## Estimation

Environ 15 à 20 h, soit 2 à 3 semaines.
