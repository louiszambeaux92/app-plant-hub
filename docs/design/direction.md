# Direction visuelle retenue

Choisie par Louis à l'étape 2 de l'itération 10. Sources dans `maquettes/direction/`, canevas en ligne : https://claude.ai/artifact/KEJwSMsyViv5v8EK2mM1gW (rangée « Mélange »). Elle remplace les maquettes précédentes là où elles diffèrent.

## Décisions

| Sujet | Choix |
| --- | --- |
| Base | Piste A « Serre » : en-tête vert profond, feuille blanche arrondie, police Poppins |
| Navigation | Barre flottante à icônes et libellés |
| Ajout | Bouton « Ajouter » dans l'en-tête, à côté du titre : il ne se rattache à aucune pièce |
| Fiche | Un bouton principal « Noter un arrosage », « Noter avec engrais » et « Signaler un nuisible » secondaires, puis les informations. Un bouton d’action commence par un verbe |
| Photo de la fiche | Pleine largeur au format 3:4, quitte à recadrer les photos horizontales |
| Soins | Arrosage bleu, engrais ambre, nuisible corail, chacun avec son icône |
| Avatar | Petit, posé sur le bord de l’en-tête de « Aujourd’hui », et plus grand sur l’écran « Tout est à jour » |

## Valeurs des maquettes

| Rôle | Couleur |
| --- | --- |
| En-tête | `#17553F` |
| Action « tournée » | `#B8481A` |
| Texte / texte secondaire | `#14261F` / `#55665E` |
| Fond des cartes | `#F4F7F5` |
| Arrosage (fort / doux) | `#14568F` / `#DCEEFF` |
| Engrais (fort / doux) | `#754800` / `#FFEDB8` |
| Nuisible (fort / doux) | `#9E2F22` / `#FFE0DA` |

Autres valeurs des maquettes : onglet actif en capsule pleine `#17553F`, texte blanc, sous-titre de l’en-tête `#CDE8DC`, bordure de la barre `#DCE3DD`, suppression `#A3271C`.

## Ce que les maquettes ne montrent pas

Les maquettes fixent le style, pas la liste des fonctions : **tout ce que l’application fait aujourd’hui est conservé.** La place de chaque élément se décide à l’étape 3, avant de reprendre les écrans :

- fiche : historique et annulation, prochaine échéance, dernière vérification, réglages de l’engrais, actions d’une infestation en cours ;
- « Aujourd’hui » : filtres « À vérifier », « Engrais » et « Soin », plusieurs pastilles sur une même carte, tournée, sélection multiple.

## Choix de l’étape 3

- **« À vérifier » :** une loupe, en violet (violet adouci, `#5F5482` sur `#EDEBF3`), pour se distinguer des trois soins.
- **« Faire la tournée » :** bouton orange (`#B8481A`), seule exception à la règle des couleurs vives réservées aux soins.
