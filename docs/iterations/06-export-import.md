# Itération 6 : export, import et sauvegarde Android

## Objectif

Ne pas perdre ses données (US9) : sortir toute la collection du téléphone dans un fichier, et la restituer à l'identique.

## Périmètre

| #   | Fonction           | Détail                                                                                                                |
| --- | ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| 1   | Exporter (US9)     | Réglages → « Exporter mes plantes » : crée un fichier, puis ouvre le partage d'Android (Drive, e-mail, Fichiers…)     |
| 2   | Importer (US9)     | Réglages → « Importer » : choisir un fichier, voir son contenu (date, nombre de plantes et de photos), confirmer      |
| 3   | Sauvegarde Android | Règles de sauvegarde automatique : la base part toujours dans la sauvegarde Google, quel que soit le poids des photos |
| 4   | Dernier export     | Réglages affiche « Dernier fichier préparé : il y a 3 jours » (une date après une semaine), ou « Jamais exporté »     |

**Reporté :** export automatique ou programmé, fusion de deux collections, chiffrement du fichier.

## Règles

1. **Format :** une archive `canopals-AAAA-MM-JJ.zip` contenant `data.json` (version du format, date, pièces, plantes, tâches, événements, infestations, espèces personnelles) et `photos/`.
2. **Import = remplacement :** la collection du téléphone est remplacée par celle du fichier, après une confirmation qui annonce ce qui sera perdu.
3. **Tout ou rien :** le fichier est entièrement contrôlé avant toute écriture, puis la base est remplacée en une transaction. En cas d'échec, l'ancienne collection reste intacte.
4. **Fichier refusé :** archive illisible, `data.json` absent ou invalide, format plus récent que l'application, chemin de photo hors de `photos/`, fichier ou contenu de plus de 300 Mo. Le message dit pourquoi.
5. **Photos :** les nouvelles sont écrites avant la transaction, les anciennes supprimées après. Une photo absente du fichier laisse la plante sans photo.
6. **Versions :** un export d'une version antérieure du format reste importable.

## Découpage technique

| Couche      | Contenu                                                                                                         |
| ----------- | --------------------------------------------------------------------------------------------------------------- |
| `domain/`   | `backup.ts` : format, contrôle du contenu, avec ses tests                                                       |
| `db/`       | `backup-repository` : lire toute la base, la remplacer en une transaction ; test « export puis import »         |
| `features/` | `backup/` : création et lecture de l'archive, partage, choix du fichier, écrans de confirmation                 |
| `app/`      | `(tabs)/settings.tsx` complété                                                                                  |
| Config      | Petit plugin dans `plugins/` qui ajoute les règles de sauvegarde au manifeste Android (pas d'option `app.json`) |

Dépendances : `expo-sharing` (dans Expo Go ; le choix du fichier vient d'`expo-file-system`), et `fflate` pour le zip (JavaScript pur, rien à compiler).
Aucune modification du schéma.

## Sauvegarde Android

- La sauvegarde automatique dans le cloud est limitée à **25 Mo par application**. Au-delà, plus rien n'est sauvegardé, base comprise.
- Une photo de 1600 px pèse environ 300 à 600 Ko (estimation) : 70 plantes font 20 à 40 Mo.
- Elle **ne se teste pas avec Expo Go** : il faut installer Canopals avec un build EAS (compte Expo gratuit).
- À vérifier sur ce build : l'emplacement réel de la base et des photos, et la restauration après réinstallation.

## Critères de fin

- `npm run check` passe.
- Sur le téléphone (Expo Go) :
  - exporter vers Drive une collection avec photos ;
  - supprimer une plante et une pièce, importer, et tout retrouver : plantes, historique, photos ;
  - choisir un fichier qui n'est pas un export : message clair, rien ne change.
- `CLAUDE.md` est mis à jour.

## Décisions (validées)

1. **Photos :** exclues de la sauvegarde cloud pour le moment, gardées dans le transfert d'un téléphone à l'autre à partir d’Android 12 (sur les versions plus anciennes, elles en sont exclues aussi).
2. **Import :** remplacement complet, au plus simple.
3. **Destination de l'export :** le menu de partage d'Android.
4. **Build EAS :** pas prioritaire. Les règles de sauvegarde sont écrites maintenant ; la restauration se testera avec le build de l’itération 8.

## Ordre avec l'itération 5

La seconde moitié de l'itération 5 (`feat/ajout-en-serie`) n'est pas faite. L'export n'en dépend pas : l'état d'une série en cours n'est pas exporté.

## Estimation

Environ 12 à 18 h, soit 2 à 3 semaines.
