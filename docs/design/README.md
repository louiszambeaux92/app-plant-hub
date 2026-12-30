# Design

## Direction

**La direction en vigueur est dans [`direction.md`](direction.md)** (itération 10). Ce qui suit décrit les maquettes précédentes ; en cas de différence (police, pastilles, barre d’onglets), `direction.md` l’emporte.

Interface claire, aérée et joyeuse, sans ombres marquées, pas une « liste de courses ».
Fond blanc, fond doux `#DDF6E6` (voir `src/ui/theme.ts`, qui fait foi : le vert principal est `#238658` et le texte `#1F4A37` depuis l'itération 8). Passe design complète : itération 10 (`docs/iterations/10-design-et-visuel.md`).
Police Nunito dans les maquettes.

Tableau de bord : grille à 2 colonnes de photos, pastilles rondes par tâche
(goutte = arrosage, fiole = engrais, insecte = traitement, coche = à jour). Icônes validées.

## Écarts avec les maquettes

- **Pas d'onglet « Ajouter ».** Trois onglets (Aujourd'hui, Mes plantes, Réglages) ; un bouton « + Ajouter » sur Mes plantes ouvre l'ajout par-dessus la liste. À l'itération 5, il proposera aussi l'ajout en série.
- **Liste en 2 colonnes** au lieu de 3, pour afficher les dates de dernière vérification et de dernier arrosage.

## Contenu

- `apercus/` : captures des écrans (police de remplacement, quelques textes peuvent être coupés).
- `maquettes/` : sources HTML. Version en ligne : https://claude.ai/code/artifact/df20d941-8ee8-49ab-8b6d-eba32af2f671
- `avatars/` : version provisoire en SVG, à améliorer plus tard.

## Avatars

Personnages en forme de feuille : Monty (monstera), Potho (pothos), Sansa (sansevieria), Cala (calathea),
Alo (alocasia Frydek), Oxa (oxalis triangularis), Picou (cactus).
Respecter la forme réelle des feuilles, varier les expressions, pas de contour blanc autour des bouches et yeux fermés.
