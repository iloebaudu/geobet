# GéoBet : paris entre amis sur le pays du contrôle

Site statique (HTML/CSS/JS, sans build). Les données sont partagées en temps réel
entre tous les téléphones grâce à **Firebase Realtime Database** (gratuit).
Jetons fictifs uniquement : aucun argent réel.

## 1. Créer la base partagée (5 min, une seule fois)

1. Va sur https://console.firebase.google.com, puis **Ajouter un projet** (Google Analytics inutile).
2. Menu **Créer › Realtime Database**, puis **Créer une base de données**. Choisis la région Europe et démarre en **mode verrouillé**.
3. Onglet **Règles** de la base : colle ceci, puis **Publier** :
   ```json
   {
     "rules": {
       "classe": { ".read": true, ".write": true }
     }
   }
   ```
   (Base ouverte en lecture et écriture : ça suffit pour un jeu de classe avec des jetons fictifs.
   N'y mets rien de personnel à part les prénoms.)
4. Roue crantée › **Paramètres du projet** › **Vos applications** › icône **Web `</>`**. Donne un nom, puis copie l'objet `firebaseConfig`.
5. Dans `config.js`, remplace `firebase: null` par cet objet. Vérifie qu'il contient bien `databaseURL`.
6. Change `adminCode` dans `config.js` : c'est le code du mode admin.

Sans config Firebase, le site tourne en **mode démo** (données sur un seul appareil),
pratique pour tester.

## 2. Mettre en ligne

Ce dossier est le dépôt GitHub `iloebaudu/geobet`. Une fois poussé, active GitHub Pages :
Settings du dépôt › Pages › Source : *Deploy from a branch*, branche `main`, dossier `/ (root)`.
Le site est alors accessible à `https://iloebaudu.github.io/geobet/`.

Partage ce lien à la classe : chacun l'ouvre sur son téléphone.

## 3. Pendant la partie

- **Joueurs** : prénom, puis 1 000 jetons. Toucher un pays pour miser. On peut annuler un pari tant que les paris sont ouverts.
  En se reconnectant avec le même prénom (même sur un autre téléphone), on retrouve son compte.
- **Pays** : les 199 pays du monde sont pariables (membres de l'ONU + Taïwan, Palestine, Kosovo, Sahara occidental,
  Vatican, Groenland). Ceux hors pronostic ont une cote de départ selon leur poids géopolitique (de x12 pour la Palestine à x45 pour les micro-États). Barre de recherche dans la liste.
- **Carte** : bouton « Carte » sur l'écran des paris. Plus un pays a reçu de jetons, plus il est foncé (jaune → rose → bordeaux).
  Toucher un pays affiche ses mises et permet de parier. Les tout petits pays n'apparaissent que dans la liste.
- **Cotes** : la cote d'un pays baisse quand il reçoit des jetons, et celle des autres remonte un peu. Bornes : x1,2 à x50.
  Les gains sont calculés avec les cotes **figées au moment où l'admin ferme les paris** : même cote pour tout le monde,
  qu'on ait parié en premier ou en dernier. Si l'admin rouvre les paris, les cotes redeviennent en direct.
- **Admin** (onglet Admin + code) :
  - fermer ou rouvrir les paris ;
  - choisir le pays annoncé, puis **Révéler** : l'animation se lance sur tous les téléphones ouverts ;
  - « Annuler la révélation » en cas d'erreur de saisie ;
  - exclure un pays « étudié en cours » (les mises dessus sont remboursées) ou en retirer un ;
  - **Nouvelle manche** : gains encaissés, paris remis à zéro. **Tout effacer** : supprime aussi les joueurs.
  Ces deux boutons demandent un double appui.

## Fichiers

- `index.html` : les écrans
- `style.css` : le style
- `app.js` : la logique (liste des pays et cotes de départ en haut du fichier)
- `config.js` : config Firebase et code admin
- `countries-data.js` : liste des pays du monde (code ISO, code carte, nom français)

Pour modifier les cotes de départ : tableau `COUNTRIES` (pays du pronostic), `OTHER_TIERS` (autres pays, par code ISO) et `OTHER_BASE` en haut de `app.js`.

Après une modification, change le numéro `?v=` des fichiers dans `index.html` : les téléphones chargent alors
tout de suite la nouvelle version au lieu de garder l'ancienne en cache.
