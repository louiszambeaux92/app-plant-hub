# Catalogue d'espèces : mode d'emploi

Le catalogue est la liste d'espèces proposée dans l'application pendant la saisie d'un nom (et, à l'itération 7, dans le champ « Espèce »). Il vit dans Git, il est relu à la main, et il se complète par lots.

## Fichiers

| Fichier                       | Rôle                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------ |
| `docs/catalogue/entrees.md`   | **La liste de Louis** : familles, genres et espèces à mettre dans le catalogue             |
| `assets/catalog/species.json` | Le catalogue lui-même, une entrée par ligne, trié par famille puis par nom (hors Prettier) |
| `src/domain/catalog.test.ts`  | Contrôle automatique : identifiants, noms latins, doublons de noms et d'alias, statuts     |

## Périmètre

Le catalogue ne contient que des plantes **cultivées en intérieur** (plantes d'appartement, de véranda, de terrarium, plantes carnivores demandées). Pas de plantes de jardin, de potager, d'aquarium ni d'arbres d'extérieur. Un cultivar n'y entre que s'il se vend sous son nom.

## Format d'une entrée (version 2)

```json
{
  "id": "monstera-deliciosa",
  "name": "Monstera",
  "latin": "Monstera deliciosa",
  "aliases": ["Faux philodendron", "Plante gruyère"],
  "family": "Araceae",
  "status": "à vérifier"
}
```

| Champ        | Règle                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | Texte en minuscules sans accents, mots séparés par des tirets. **Ne change jamais et ne disparaît jamais** : une plante l'enregistre   |
| `name`       | Nom usuel en français, le plus courant. Unique dans tout le catalogue, alias compris                                                   |
| `latin`      | Genre, espèce, puis cultivar entre apostrophes : `Philodendron hederaceum 'Brasil'`. Unique. Un hybride s'écrit `Alocasia × amazonica` |
| `aliases`    | Autres noms usuels ou anciens noms (`Sansevieria`). Pas le nom latin, que la recherche lit déjà                                        |
| `family`     | Famille botanique en latin, terminée par `aceae` (`Araceae`)                                                                           |
| `status`     | `à vérifier` ou `vérifiée`. Un repère pour la relecture, sans effet dans l'application                                                 |
| `replacedBy` | Facultatif. Identifiant de l'entrée qui en remplace une autre (fusion, renommage). L'ancienne entrée reste dans le fichier             |

**Cultivars :** une entrée à part quand on les achète sous leur nom (« Philodendron Pink Princess », « Monstera Thai Constellation »). Leur `latin` garde l'espèce de base, puis le cultivar entre apostrophes.

## Donner la liste (Louis)

Les lignes en commentaire (`<!-- … -->`) ne sont pas des demandes.

1. Ouvre `docs/catalogue/entrees.md` et remplis-le : un titre par famille ou par groupe, une ligne par genre, espèce ou plante.
2. Une ligne est **développée** : « Scindapsus » donne toutes les espèces et cultivars de Scindapsus que l'on trouve en vente.
3. Ajoute `!` en fin de ligne pour **ne garder que celle-là** (« Pothos ! »).
4. Tu peux ajouter une remarque après `—` (« Scindapsus — surtout les variétés panachées »).
5. Les familles sans détail (« Marantaceae ») sont développées avec leurs genres d'intérieur courants.

## Développer la liste (Claude)

1. Lire `entrees.md` et `species.json`, ne rien dupliquer.
2. Pour chaque ligne, ajouter les espèces et cultivars courants, en `à vérifier`. Ajouter aussi ce qui manque à la liste de Louis (familles et genres d'intérieur courants), **et le dire** : la PR liste ces ajouts à part, pour que Louis les valide ou les retire.
3. Garder le fichier trié (famille, puis nom) et une entrée par ligne.
4. Lancer `npm test` : `catalog.test.ts` signale les doublons et les noms latins mal formés.
5. Les noms français et les alias viennent de la connaissance courante, sans source : l'incertitude est dite, pas cachée.

## Relire (Louis)

1. Ouvre `assets/catalog/species.json` : une ligne par entrée, lisible comme un tableau.
2. Corrige, complète, supprime ce qui n'a rien à faire là. Passe `à vérifier` en `vérifiée` sur ce que tu as relu.
3. Un identifiant déjà fusionné dans `main` ne se renomme plus (il peut être enregistré sur une plante). Pour fusionner deux entrées, garde l'ancienne et ajoute `replacedBy`.
4. Les noms latins douteux se vérifient sur [POWO (Kew)](https://powo.science.kew.org) ou [GBIF](https://www.gbif.org). Ces sites servent à **vérifier** un nom, pas à en copier les textes : leur licence est à lire avant tout import.

## Reprendre dans un nouveau contexte

Ce que l'on peut dire à Claude : « Développe `docs/catalogue/entrees.md` dans le catalogue, d'après `docs/catalogue/README.md`. » Le reste de l'itération (champ « Espèce », recherche, espèces personnelles) est décrit dans `docs/iterations/07-especes-et-catalogue.md`.
