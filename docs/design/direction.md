# Direction visuelle retenue

Choisie par Louis à l'étape 2 de l'itération 10. Sources dans `maquettes/direction/`, canevas en ligne : https://claude.ai/artifact/KEJwSMsyViv5v8EK2mM1gW (rangée « Mélange »). Elle remplace les maquettes précédentes là où elles diffèrent.

## Décisions

| Sujet | Choix |
| --- | --- |
| Base | Piste A « Serre » : en-tête vert profond, feuille blanche arrondie, police Poppins |
| Navigation | Barre flottante à icônes et libellés |
| Ajout | Bouton « Ajouter » dans l'en-tête, à côté du titre : il ne se rattache à aucune pièce |
| Fiche | Un bouton principal « Arrosée », « Avec engrais » et « Nuisible » secondaires, puis les informations |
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

Autres valeurs des maquettes : onglet actif `#1B6B4F` sur `#DFF1E8`, sous-titre de l’en-tête `#CDE8DC`, bordure de la barre `#DCE3DD`, suppression `#A3271C`.

## Ce que les maquettes ne montrent pas

Les maquettes fixent le style, pas la liste des fonctions : **tout ce que l’application fait aujourd’hui est conservé.** La place de chaque élément se décide à l’étape 3, avant de reprendre les écrans :

- fiche : historique et annulation, prochaine échéance, dernière vérification, réglages de l’engrais, actions d’une infestation en cours ;
- « Aujourd’hui » : filtres « À voir », « Engrais » et « Soin », plusieurs pastilles sur une même carte, tournée, sélection multiple.

## À trancher à l’étape 3

- **Icône et couleur de « à vérifier ».** Les maquettes montrent une goutte, qui dit « à arroser » alors que l’application demande d’aller voir sans imposer d’arroser.
- **Couleur de « Faire la tournée ».** L’orange est proche du corail des nuisibles, et le cadrage réserve les couleurs vives aux soins.
