# Itération 5 : ajout en série

## Objectif

Saisir une collection d'environ 70 plantes en une ou deux soirées, pièce par pièce : une photo, un nom, et la plante est créée.

## Deux branches

| Branche               | Contenu                                                                        |
| --------------------- | ------------------------------------------------------------------------------ |
| `feat/photos`         | Photo d'une plante (ajout seul, fiche, cartes) et compression. Sert à la suite |
| `feat/ajout-en-serie` | Catalogue de suggestions, assistant de série, étalement des premiers rappels   |

`feat/photos` est fusionnée avant d'attaquer la série : chacune se teste sur le téléphone.

## Périmètre

| #   | Fonction                          | Détail                                                                                                                                                                                                                            |
| --- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Photo d'une plante (US1)          | Dans le formulaire et sur la fiche : prendre une photo ou choisir dans la galerie, changer, retirer. Affichée sur les cartes (liste et tableau de bord)                                                                           |
| 2   | Catalogue de départ (US10)        | `assets/catalog/species.json` : noms usuels et latins, statut « à vérifier ». Sert aux suggestions de nom, sans données de soin                                                                                                   |
| 3   | Suggestions de nom (US10)         | En tapant un nom, jusqu'à 5 espèces proposées (sans tenir compte des accents). Choisir une suggestion remplit le nom et enregistre `speciesId`. Texte libre OK                                                                    |
| 4   | Pièces en passant (US10)          | Dans l'assistant, « + Nouvelle pièce » crée une pièce sans quitter la série (assistant de pièces reporté de l'itération 3)                                                                                                        |
| 5   | Ajout en série (US10)             | Depuis « + Ajouter », choix « Plusieurs plantes » : pièce, puis boucle photo → nom et rythme → plante suivante. Chaque plante est enregistrée tout de suite                                                                       |
| 6   | Pièce suivante (US10)             | Depuis la saisie, « Pièce suivante » termine la pièce (étalement) et affiche son bilan (« 12 plantes ajoutées dans Salon ») au-dessus du choix de la pièce suivante ; « Terminer les ajouts » termine la pièce et quitte la série |
| 7   | Étalement des rappels (US10)      | À la fin d'une pièce, les premières échéances des plantes ajoutées sont réparties sur la durée du rythme                                                                                                                          |
| 8   | Reprise après interruption (US10) | Rien n'est perdu si l'application se ferme. Au retour, « Continuer l'ajout dans Salon » propose la pièce en cours                                                                                                                 |
| 9   | Modifier depuis la vérification   | Bouton « Modifier » sur l'écran de vérification d'une plante (ouverte depuis le tableau de bord), pour changer sa photo ou son nom ; l'écran est relu au retour                                                                   |

**Reporté :** données de soin du catalogue (rythme conseillé, lumière), espèces personnelles à créer depuis l'ajout, recadrage de la photo (backlog si le besoin revient).

## Règles

1. **Photo :** réduite à 1600 px sur le grand côté, JPEG qualité 80, enregistrée dans le dossier de l'application ; la base garde un chemin relatif (ADR5). Retirer ou changer la photo supprime l'ancien fichier. Supprimer la plante supprime sa photo.
2. **Une photo = une plante** dans la série : la photo vient en premier, le nom ensuite. Le nom reste obligatoire ; une plante sans photo est permise (bouton « Sans photo »).
3. **Rythme :** choisi à chaque plante, avec le nom. La première propose 14 jours, les suivantes le rythme de la précédente ; « aucun rappel » possible.
4. **Dernier arrosage en série :** pas demandé. Chaque plante est créée comme « Je ne sais pas » (à voir aujourd'hui), puis l'étalement répartit les échéances (règle 5).
5. **Étalement :** par rythme. Pour les N plantes d'un même rythme de R jours, la plante numéro k (de 0 à N−1, dans l'ordre d'ajout) a pour première échéance `aujourd'hui + floor(k × R / N)`. Aucun rythme : pas d'échéance. Seules les plantes de la série sans aucune action sont déplacées.
6. **Interruption :** tant que la pièce n'est pas terminée, les plantes restent « à voir aujourd'hui ». « Continuer l'ajout dans Salon » retrouve la pièce, le dernier rythme et les plantes déjà ajoutées, et l'étalement se fait en terminant la pièce.
7. **Suggestions :** insensibles à la casse et aux accents (`domain/text.ts` existant), noms usuels avant noms latins.

## Découpage technique

| Couche      | Contenu                                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | `spread.ts` : étalement des échéances ; recherche dans le catalogue ; avec leurs tests                                                              |
| `db/`       | `plant-repository` : photo et espèce à la création, `spreadFirstDues` (une transaction) ; état de la série (voir décision 2) ; migration éventuelle |
| `features/` | `photos/` : choix, compression, stockage ; `series/` : écrans de l'assistant, suggestions ; carte de plante avec photo                              |
| `app/`      | `plants/series/` (assistant) ; fiche et formulaire complétés                                                                                        |

Dépendances à ajouter avec `npx expo install`, présentes dans Expo Go : `expo-image-picker`, `expo-image-manipulator`, `expo-file-system`. Les API sont à relire dans la doc du SDK 58 avant d'écrire le code.

## Critères de fin

- `npm run check` passe.
- Sur le téléphone :
  - ajouter une plante seule avec une photo prise à l'appareil, la changer par une photo de la galerie, puis la retirer ;
  - lancer une série dans une pièce avec 5 plantes, dont une sans photo et une nommée via une suggestion ;
  - créer une seconde pièce depuis l'assistant, y ajouter 3 plantes, puis arrêter ;
  - fermer l'application en pleine série, puis la reprendre ;
  - vérifier que les premières échéances sont réparties sur la durée du rythme.
- Aucune photo orpheline dans le dossier après suppression d'une plante.
- `CLAUDE.md` est mis à jour.

## Vocabulaire

« Série » reste un mot de code : l'écran dit « ajout ».

| Où                         | Texte                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| Entrée, depuis « Ajouter » | « Plusieurs plantes d'un coup »                                                             |
| Retour après interruption  | « Continuer l'ajout dans Salon » (« Continuer l'ajout » si sans pièce)                      |
| Écran de reprise           | Titre « Ajout en cours », « Déjà 3 plantes ajoutées dans Salon », « Continuer cette pièce » |
| Fin de pièce               | « Pièce suivante », « Terminer les ajouts »                                                 |

## Décisions (validées)

1. **Catalogue :** quarante à soixante espèces courantes de ma part, marquées « à vérifier », que tu complètes avec ta collection. Alternative : format seul, catalogue vide, suggestions plus tard.
2. **Reprise :** sans nouvelle table, l'état de la série (pièce, dernier rythme, identifiants) tient dans un petit fichier JSON local, supprimé à la fin. Alternative : une table `series` et une migration, plus propre pour l'export de l'itération 6.
3. **Étalement à la fin de la pièce plutôt qu'au fil de l'eau :** le nombre de plantes n'est connu qu'à la fin. Contrepartie : en cas d'interruption, tout est « à voir aujourd'hui » jusqu'à la reprise.
4. **Découpage en deux branches** plutôt qu'une seule.

## Estimation

Environ 22 à 28 h, soit 3 à 4 semaines : photos 8 à 10 h, série 14 à 18 h.
