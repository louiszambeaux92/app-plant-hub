# Itération 7 : espèces et catalogue

Cadrage validé par Louis tel quel. L'itération s'insère avant les notifications, qui deviennent la 8, et l'engrais et les nuisibles la 9.

## Objectif

Savoir de quelle espèce est chaque plante : la voir, la choisir, la corriger, retrouver une plante par son espèce. Et disposer d'un catalogue d'espèces assez complet pour que l'on trouve presque toujours la sienne.

## État actuel

- Choisir une suggestion à l'ajout enregistre `speciesId`, mais l'espèce ne s'affiche nulle part et ne se modifie pas.
- Le nom d'une plante est un texte libre. Il n'a pas de champ « espèce » à côté.
- Le catalogue compte 54 espèces (`assets/catalog/species.json`), avec un nom usuel, un nom latin et un statut « à vérifier ».
- La table `custom_species` (espèces personnelles) existe, sans écran.

## Périmètre

| #   | Fonction                       | Détail                                                                                                                                                                                             |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Champ « Espèce » (US1)         | Dans le formulaire d'ajout et de modification, à côté du nom libre (« Kiki », « Monstera du salon »). Facultatif. Un appui ouvre le choix d'espèce                                                 |
| 2   | Choix d'une espèce             | Écran avec recherche : noms usuels, noms latins et alias, accents et majuscules ignorés. Résultats du catalogue et de mes espèces. « Aucune espèce » pour l'effacer                                |
| 3   | Espèce personnelle             | Quand la recherche ne trouve rien : « Ajouter « Hoya linearis » à mes espèces ». Le nom suffit. Elle est ensuite proposée comme les autres                                                         |
| 4   | Affichage                      | Fiche de la plante : espèce sous le nom (nom latin en italique s'il existe). Cartes inchangées                                                                                                     |
| 5   | Recherche dans « Mes plantes » | Elle trouve aussi par espèce : « monstera » retrouve « Kiki » si c'est un Monstera                                                                                                                 |
| 6   | Catalogue étoffé               | Plusieurs centaines d'espèces d'intérieur courantes, avec alias et famille. Voir plus bas                                                                                                          |
| 7   | Suggestions à l'ajout          | Inchangées : choisir une suggestion de nom remplit le nom et l'espèce. L'ajout de plusieurs plantes garde ce seul geste, l'espèce se précise plus tard sur la fiche _(Remplacé à l’itération 10.)_ |

**Reporté :** données de soin du catalogue (rythme conseillé, lumière, arrosage), photo d'espèce, écran pour gérer ou supprimer mes espèces personnelles (backlog), noms dans d'autres langues. L'identification par photo reste hors périmètre.

## Règles

1. **Le nom reste obligatoire et libre.** L'espèce est facultative et ne modifie jamais le nom, ni dans un sens ni dans l'autre. Seule exception : choisir une suggestion de nom à l'ajout remplit les deux. _(Remplacé à l’itération 10, voir `10-design-et-visuel.md`.)_
2. **Résolution :** un `speciesId` se lit d'abord dans le catalogue, puis dans mes espèces. Un identifiant qui ne se résout plus n'affiche rien, mais reste enregistré.
3. **Un identifiant du catalogue ne disparaît jamais et ne change jamais.** Une espèce renommée ou fusionnée garde son identifiant, ou pointe vers son remplaçante (`replacedBy`).
4. **Recherche d'espèce :** noms usuels d'abord, puis alias, puis noms latins. Au plus 20 résultats, deux lettres au moins.
5. **Recherche de plantes :** par nom de plante ou par nom, alias ou nom latin de son espèce.
6. **Espèce personnelle :** un nom, sans doublon (accents et majuscules ignorés) avec le catalogue ni avec mes autres espèces ; si le nom existe déjà, c'est l'espèce existante qui est proposée.
7. **Export et import :** les espèces personnelles et `speciesId` sont déjà dans le fichier d'export ; un test le vérifie.

## Catalogue

### Format (version 2)

Le format est déjà en place (`assets/catalog/species.json`, contrôles dans `src/domain/catalog.test.ts`). La méthode détaillée et le fichier où Louis dépose sa liste sont dans `docs/catalogue/`.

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

`replacedBy` est facultatif. Les cultivars sont des entrées à part quand on les achète sous leur nom (« Philodendron Pink Princess », « Monstera Thai Constellation »), avec le nom latin de l'espèce de base dans `latin`.

### Contenu et méthode

| Étape | Qui           | Détail                                                                                                                                                             |
| ----- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | Claude        | Rédige une liste de 300 à 400 espèces et cultivars courants, rangés par famille ou par genre, tous « à vérifier ». Écrite de mémoire : des erreurs sont à attendre |
| 2     | Louis         | Relit par lots (un fichier par famille, par exemple), corrige, complète avec sa collection, passe les lignes en « vérifiée »                                       |
| 3     | Claude        | Contrôle automatique : identifiants uniques, pas de nom ou d'alias en double, champs remplis, noms latins bien formés (genre en majuscule, espèce en minuscule)    |
| 4     | Louis, Claude | Vérification des noms latins contre une référence taxonomique ouverte (POWO de Kew, ou GBIF) sur un échantillon, puis sur les lignes douteuses                     |

La licence de toute source copiée est à lire avant : on s'en sert pour **vérifier** des noms, pas pour importer ses textes. Les noms français et les alias n'y figurent pas, ils viennent de Louis et de moi.

Un test garde la cohérence du fichier. Le statut « vérifiée » est un repère pour Louis : l'application n'en tient pas compte.

## Découpage technique

| Couche      | Contenu                                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | `catalog.ts` : alias, tri, résolution d'un identifiant ; recherche d'une plante par espèce ; avec leurs tests                                  |
| `db/`       | `species-repository` : créer et lister mes espèces, avec contrôle des doublons ; `speciesId` à la modification d'une plante ; pas de migration |
| `features/` | `species/` : écran de choix, champ « Espèce » du formulaire, ligne d'espèce de la fiche ; `plants/` : formulaire et recherche complétés        |
| `app/`      | Fiche et formulaire complétés. Le choix d'espèce est une fenêtre (`Modal`) du formulaire, pas une route : le formulaire garde sa saisie        |

Aucune modification du schéma : `plants.species_id` et `custom_species` existent déjà. L'espèce personnelle n'a qu'un nom ; le nom latin et les notes (`notes`) restent inutilisés pour l'instant.

## Critères de fin

- `npm run check` passe, test de cohérence du catalogue compris.
- Sur le téléphone :
  - ajouter une plante nommée « Kiki » avec l'espèce Monstera choisie dans le champ « Espèce », et la retrouver en cherchant « monstera » ;
  - changer son espèce, puis l'effacer ;
  - créer une espèce personnelle depuis une recherche sans résultat, et la donner à une autre plante ;
  - exporter, réinitialiser la collection, importer : espèces et plantes reviennent.
- Au moins 20 espèces passées en « vérifiée » par Louis, pour valider la méthode.
- `CLAUDE.md` est mis à jour.

## Décisions (validées)

1. **Deux champs** (nom libre, espèce) dans le formulaire. Dans l'ajout de plusieurs plantes, l'espèce ne se précise que par les suggestions de nom ; sinon, sur la fiche ensuite. Alternative : une étape espèce dans la boucle, qui ralentit la saisie de 70 plantes.
2. **Espèces personnelles réduites au nom**, sans migration, et sans écran pour les supprimer pour l'instant (backlog). Alternative : ajouter le nom latin, ce qui demande une migration.
3. **Catalogue rédigé par Claude et vérifié par Louis par lots**, avec alias et famille. Alternative : importer une base ouverte. Elle est exhaustive mais sans noms français, et sa licence est à étudier.
4. **Numérotation :** cette itération prend le numéro 7, les notifications passent à 8.
5. **Saisie de la vraie collection :** elle peut commencer avant la fin de l'itération. Les plantes ajoutées avec une suggestion gardent leur espèce ; les autres se complèteront ensuite depuis la fiche.

## Estimation

Environ 14 à 20 h de code, plus la relecture du catalogue par Louis, de 6 à 10 h selon sa taille, soit 3 à 4 semaines à raison de 7 h par semaine. Le catalogue peut avancer en parallèle du code.
