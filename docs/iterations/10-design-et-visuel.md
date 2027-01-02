# Itération 10 : design et visuel

Cadrage validé par Louis. Passe avant les retours d'usage, qui deviennent l'itération 11.

## Objectif

Donner à Canopals une identité reconnaissable et une interface lisible, où l'on comprend d'un coup d'œil ce que fait chaque action.

## Constat

| Retour de Louis                                              | Vu dans le code                                                                                           |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Style très basique, pas d'identité, police basique           | `theme.ts` ne contient que des couleurs ; aucune police chargée                                           |
| Icônes génériques, pas forcément parlantes                   | Pastilles et boutons en emoji ; la pastille « à vérifier » est un œil                                     |
| Composants mal intégrés, pas d'éléments de démarcation       | Styles répétés écran par écran (cartes, pastilles), tailles et rayons choisis au cas par cas              |
| Composants trop petits ou trop grands, zones blanches floues | Détail ci-dessous, d’après les captures                                                                   |
| Boutons trop similaires et nombreux                          | Quatre variantes toutes en forme de pastille et de la même couleur, sauf « danger » ; la fiche les empile |
| Manque de vie                                                | Aucun personnage affiché, alors que sept avatars provisoires existent (`docs/design/avatars/`)            |

## Défauts relevés sur les captures

| Défaut                                                                                                                            | Écrans                                                     | Cause dans le code                                               |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------- |
| Barre d’onglets : grande zone blanche, mal séparée du contenu                                                                     | Onglets                                                    | `TabBar` : fond blanc, simple filet vert pâle                    |
| Bande blanche en bas, qui coupe le contenu                                                                                        | Formulaire d’ajout, sans doute tous les écrans avec retour | `Screen` réserve la marge du bas en dehors de la zone qui défile |
| Zone blanche fixe sous « Plusieurs plantes d’un coup », la recherche et le filtre de pièce : le contenu est coupé net en défilant | Ajout, Mes plantes                                         | Ces éléments sont hors de la zone qui défile, sans séparation    |
| Bandeau du jour coupé net sous le titre                                                                                           | Aujourd’hui                                                | Même cause : titre fixe sans séparation                          |

**Bug confirmé par Louis sur son téléphone :** l’heure et les icônes système ne sont pas visibles (probablement blanches sur fond blanc). Corrigé à part, dans une branche `fix/` juste après le cadrage.

## Ambiance et références

**Visé par Louis :** une application chaleureuse et douce mais efficace et claire. Pas d’informations en fioriture, pas des tonnes de couleurs, pas d’animations complexes. Des avatars présents mais discrets.

| Référence                                                    | À reprendre                                                                                     | À éviter                                         |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Maquette verte d’application de cours (référence principale) | Simplicité, palette, cartes pleines bien délimitées, en-tête illustré, barre d’onglets à icônes | Gris très pâle des textes secondaires, illisible |
| Duolingo                                                     | L’esprit                                                                                        | Personnages trop présents                        |
| Finch                                                        | Des avatars sympathiques                                                                        | Icônes chargées, pas toujours claires            |
| Planta                                                       |                                                                                                 | Trop sobre, un peu « entreprise »                |

Les couleurs vives restent réservées aux types de soin. Dans la barre d’onglets, chaque icône garde son libellé.

## Principes à respecter dans les maquettes

1. **Une action principale par écran** (ou par carte). Les autres sont visiblement secondaires.
2. **Une action se reconnaît à son icône et à sa couleur**, pas seulement à son libellé : arrosage, engrais, soin, vérification, suppression.
3. **Chaque bloc est délimité** (fond, bord ou titre de section) ; pas de blanc dont on ne sait pas à quoi il appartient.
4. **Les personnages apportent la vie sans gêner l'usage :** écrans vides, « tout est à jour », en-tête du tableau de bord.
5. **Accessibilité conservée :** contraste du texte d'au moins 4,5:1, cibles tactiles d'au moins 44 px, jamais la couleur seule pour porter un sens.

## Étapes

Une branche et une PR par étape.

| #   | Étape             | Résultat, validé par Louis                                                                                                           |
| --- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Cadrage           | Ce document, avec les défauts relevés sur les captures                                                                               |
| 2   | Direction         | Deux ou trois pistes nettement différentes (palette, police, cartes, boutons, icônes, un personnage) sur « Aujourd'hui » et la fiche |
| 3   | Système de design | Jetons (couleurs, espacements, typographie, rayons), composants de `src/ui`, hiérarchie des boutons, icônes SVG                      |
| 4   | Application       | Écrans repris par petits groupes, testés sur le téléphone                                                                            |
| 5   | Personnages       | Avatars retravaillés et placés aux endroits choisis à l'étape 2                                                                      |
| 6   | Logo              | Logo, icône de l’application, écran de démarrage, icône de notification                                                              |
| 7   | Ton des textes    | Lexique validé puis appliqué                                                                                                         |

Les maquettes portent sur « Aujourd'hui » et la fiche : le premier est le plus vu, la seconde est celle qui empile le plus d'actions.

Le détail des sujets (dont l’icône de notification, 96 x 96, blanc sur transparent) est dans `docs/backlog.md` ; le premier lexique est dans `docs/iterations/05-ajout-en-serie.md`. L’icône et l’écran de démarrage ne se voient pas dans Expo Go : l’étape 6 se valide avec un build EAS.

## Décidé pendant l’étape 4

**Formulaire d’une plante : l’espèce d’abord.** Le champ « Espèce » précède le nom, qui se pré-remplit avec le nom de l’espèce tant qu’on n’en a pas saisi un autre. Retirer l’espèce garde le nom. Il n’y a plus de suggestions sous le nom, ni dans ce formulaire ni dans l’ajout en série. Cela remplace les règles 7 (suggestions à l’ajout) et « l’espèce ne modifie jamais le nom » de l’itération 7.

**Pastilles de la tournée : un verbe, puis un participe.** « Arroser » et « Traiter » disent ce que fait le bouton ; une fois touché, il est coché et affiche « Arrosée » ou « Traitée » (« Traitement fait » disparaît). Les pastilles prennent la largeur de la carte, une par ligne.

## Hors périmètre

Nouvelles fonctions, animations élaborées, thème sombre (au backlog, les jetons de couleur sont nommés par rôle pour le préparer), internationalisation.
