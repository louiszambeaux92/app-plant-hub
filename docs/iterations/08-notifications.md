# Itération 8 : notifications

Cadrage validé par Louis, textes compris.

## Objectif

Être prévenu, sans ouvrir l'application, qu'il y a des plantes à aller voir : **une notification par jour au plus** (US4), à l'heure choisie, sur le téléphone, sans serveur. Un appui sur la notification lance la tournée des plantes concernées.

## Ce que dit la doc d'Expo (SDK 58)

- Les notifications **locales** fonctionnent dans Expo Go sur Android. Seules les notifications push distantes en ont été retirées. Aucun build n'est nécessaire pour développer.
- Le contenu d'une notification planifiée est **figé** à sa planification. Un texte « 3 plantes vous attendent » ne se met donc pas à jour tout seul : voir la règle 3.
- Android 13 et plus demande une permission, et l'invite n'apparaît qu'une fois un canal de notification créé.
- Le redémarrage du téléphone est géré par la bibliothèque (les notifications planifiées reviennent).
- L'icône et la couleur de la notification se règlent dans le plugin `expo-notifications` d'`app.json`, mais ne s'appliquent qu'**avec un build** : dans Expo Go, l'icône reste celle d'Expo.
- Paquet : `expo-notifications` ~58.1.12, installé avec `npx expo install`, binaire précompilé.

## Périmètre

| #   | Fonction                | Détail                                                                                                                                                              |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Rappel quotidien (US4)  | Une notification les jours où au moins une plante est à voir. Elle nomme les pièces concernées. Un appui ouvre Aujourd'hui et **démarre la tournée** de ces plantes |
| 2   | Réglages                | Section « Rappels » : interrupteur, heure parmi 9 h, 12 h, 18 h, 20 h (9 h par défaut) ou « Autre heure » avec un sélecteur                                         |
| 3   | Permission              | Demandée quand on active l'interrupteur. Refusée : message clair et bouton vers les réglages Android                                                                |
| 4   | Planification à jour    | Les notifications sont recalculées à l'ouverture de l'application, et après chaque action qui change les échéances                                                  |
| 5   | Prévu pour l'onboarding | La section « Rappels » est un composant autonome (interrupteur, heure, permission), pour que l'onboarding du premier lancement puisse la reprendre (voir backlog)   |

**Reporté :** onboarding au premier lancement (backlog : il n'existe pas encore ; il comprendra au moins le réglage des rappels et la présentation du parcours d'ajout de la collection), plusieurs rappels par jour, rappels par plante, rappels d'engrais et de nuisibles (itération 9, qui réutilisera le même mécanisme).

## Règles

1. **Une notification par jour au plus**, à l'heure choisie, et seulement si au moins une plante est à voir ce jour-là. Elle ne se déclenche donc que s'il y a des tâches dans une pièce, et elle dit lesquelles. Rien un jour sans plante à voir.
2. **Plante à voir un jour D :** son échéance est au plus tard D (règle déjà codée, `isDue`). Une plante pas notée reste à voir les jours suivants, donc elle compte dans les notifications suivantes.
3. **Horizon de 14 jours.** Comme le texte est figé, l'application planifie d'un coup les notifications des 14 prochains jours, avec les pièces et les nombres de plantes de chacun, calculés sur les échéances actuelles. À chaque ouverture et après chaque action, tout est annulé puis replanifié. Si l'application reste fermée plus de 14 jours, les rappels s'arrêtent : un dernier rappel au texte générique est planifié au 15e jour pour ne pas se taire sans prévenir.
4. **Aujourd'hui :** si l'heure du rappel est déjà passée, la notification d'aujourd'hui n'est pas envoyée.
5. **Un appui sur la notification** ouvre l'application sur Aujourd'hui et démarre la tournée (« Commencer mes vérifications »), comme le bouton. Si une tournée est déjà en cours, elle continue. Si, entre-temps, plus aucune plante n'est à voir, l'écran « Tout le monde est à jour » s'affiche.
6. **Ton :** le même que l'écran Aujourd'hui, sans culpabiliser : jamais de « en retard » ni de compteur de jours.
7. **Réglages propres au téléphone :** interrupteur et heure ne sont ni exportés ni importés (même principe que la date du dernier export, un fichier local). Après un import ou une réinitialisation, les notifications sont replanifiées d'après la nouvelle collection.
8. **Désactiver** annule toutes les notifications planifiées. Réactiver les replanifie.
9. **Alarmes exactes :** non demandées. L'heure peut glisser de quelques minutes, ce qui suffit pour un rappel d'arrosage.
10. **Canal Android** « Rappels des plantes », importance par défaut (son et bandeau, sans interruption).

## Textes (validés)

Titre : **Coucou, les plantes !** (le titre du bandeau de l'écran Aujourd'hui). Le corps dépend du cas. Les noms de pièces étant libres, ils se listent après « : » au lieu de se glisser dans une phrase (« dans le Salon » ne s'accorderait pas pour « Chambre » ou « Cuisine ») :

| Cas                          | Texte                                                                  |
| ---------------------------- | ---------------------------------------------------------------------- |
| Une plante, une pièce        | Une plante vous attend : Salon.                                        |
| Plusieurs plantes, une pièce | 5 plantes vous attendent : Salon.                                      |
| Plusieurs pièces (jusqu'à 3) | 12 plantes vous attendent : Salon (8), Chambre (4).                    |
| Plus de 3 pièces             | 20 plantes vous attendent : Salon (8), Chambre (4) et 2 autres pièces. |
| Plantes sans pièce           | « Sans pièce » est nommé comme une pièce                               |
| Rappel générique (15e jour)  | Vos plantes ont besoin d'attention : ouvrez Canopals !                 |

Section Réglages : « Rappels » · « Me prévenir quand des plantes m'attendent » · « À quelle heure ? » · « Autre heure… » · refus de permission : « Les notifications sont bloquées pour Canopals. Vous pouvez les autoriser dans les réglages d'Android. » avec le bouton « Ouvrir les réglages ».

## Découpage technique

| Couche      | Contenu                                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | `reminders.ts` : fonction pure `planReminders(plantes, pièces, aujourd'hui, heure, maintenant)` qui renvoie la liste (jour, texte) ; messages ; avec leurs tests |
| `features/` | `reminders/` : réglages locaux (fichier), planification avec `expo-notifications`, déclenchement à l'ouverture et après les actions ; section « Rappels »        |
| `app/`      | Section dans Réglages ; l'accueil accepte un paramètre qui démarre la tournée, ouvert par l'appui sur la notification                                            |

Aucune modification du schéma ni du fichier d'export. L'appel à `expo-notifications` est isolé dans un seul fichier, simulé dans les tests.

## Critères de fin

- `npm run check` passe, avec les tests de `planReminders` (jours sans plante, plantes en retard comptées chaque jour, heure déjà passée, horizon, texte au singulier et au pluriel).
- Sur le téléphone, avec Expo Go (l'appui sur la notification démarre la tournée) :
  - activer l'interrupteur : l'invite de permission s'affiche, puis un rappel arrive à l'heure choisie (essai avec une plante à voir) ;
  - noter toutes les plantes : plus de notification le lendemain ;
  - changer l'heure ; désactiver ; refuser la permission et voir le message ;
  - redémarrer le téléphone : les rappels reviennent.
- `CLAUDE.md` est mis à jour.

## Décisions (validées)

1. **Heures :** 9 h, 12 h, 18 h, 20 h, plus « Autre heure » avec un sélecteur. « Autre heure » se règle avec deux boutons + et − (heures, puis minutes par pas de 5) : aucune dépendance de plus, et le même composant servira à l'onboarding.
2. **Notification liée aux pièces :** elle ne part que s'il y a des plantes à voir, nomme les pièces et lance la tournée. Toujours une seule par jour (US4), pas une par pièce.
3. **Build EAS en fin d'itération**, comme étape à part (restauration Android de la sauvegarde, vraie icône de notification, fiabilité hors Expo Go).
4. **Onboarding :** hors de cette itération, ajouté au backlog avec le choix du rappel en première étape.
5. **Textes :** ceux de la section ci-dessus. Le rappel générique est celui choisi par Louis.

## Estimation

Environ 9 à 13 h, plus le build EAS en fin d'itération (2 à 4 h la première fois), soit 2 à 3 semaines à raison de 7 h par semaine.
