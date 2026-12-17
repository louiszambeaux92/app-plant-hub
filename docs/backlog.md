# Backlog

Idées et tâches hors du MVP ou hors de l'itération en cours. Chacune est examinée avant d'entrer dans une itération.

## Fonctions

| Idée                   | Note                                                                                                                                                                                                                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Internationalisation   | Textes en français écrits dans les écrans pour l'instant. Piste : `expo-localization` et `i18next`. Reprise mécanique de chaque écran                                                                                                                                                                                                      |
| Ton des textes         | Remplacer les termes génériques (« Supprimer la plante », « Ajouter une plante »…) par un vocabulaire plus végétal et plus joyeux, qui reste clair, pour donner envie de revenir. Faire l'inventaire des textes, proposer un lexique, le valider, puis l'appliquer. À rapprocher de l'internationalisation, qui reprend aussi chaque texte |
| Espaces dans une pièce | Un niveau sous la pièce (étagère, rebord de fenêtre, serre…) pour mieux ranger une grande collection. À préciser : filtre et regroupement dans la liste et le tableau de bord, ajout en série espace par espace, suppression d'un espace. Demande une nouvelle table et une migration ; ne change pas les règles de rappel                 |

## Technique

| Tâche              | Note                                                                                                                                                      |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Passer à Jest 30   | `expo-doctor` attend `jest` ~30.5 et `@types/jest` 30 pour le SDK 58. Branche `chore/`                                                                    |
| Test Maestro       | Parcours de bout en bout « ajouter une plante, l'arroser » (stratégie de test). Demande Maestro et Java sur le poste. Branche `chore/`                    |
| Icônes en SVG      | Pastilles du tableau de bord (œil, goutte, coche) en emoji pour l'instant, avatars pas encore affichés. Demande `react-native-svg`, compris dans Expo Go  |
| Contrôler l'export | L'import refuse au-delà de 300 Mo, l'export ne vérifie rien. Avec plusieurs centaines de photos, comparer la taille et relire le contenu avant le partage |
