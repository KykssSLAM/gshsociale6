# Compte rendu — GSH Social : fonctionnalités et explication du code

Ce document décrit toutes les fonctionnalités du site, l’authentification, le serveur API et le rôle des principaux fichiers.

---

## 1. Vue d’ensemble du projet

**GSH Social** est une application web type « réseau social scolaire » : page d’accueil (landing), inscription, connexion et espace personnel (fil SIO Social).

- **Frontend** : Vue 3 (Composition API), Vue Router, Pinia, Vite.
- **Backend** : API Express (Node.js) avec JWT pour l’auth et stockage des utilisateurs dans un fichier JSON.

---

## 2. Définitions techniques

Chaque terme technique utilisé dans ce document est défini ci-dessous.

| Terme | Définition |
|-------|------------|
| **API** | *Application Programming Interface*. Ensemble d’URLs et de règles que le serveur expose pour que le frontend puisse envoyer ou recevoir des données (ex. `POST /login`, `GET /health`). |
| **Auth** | Abréviation d’*authentification* : vérifier l’identité d’un utilisateur (connexion) et, éventuellement, ses droits. |
| **Backend** | Partie du projet qui tourne sur le serveur (ici : l’API Node.js). Elle gère les données, l’inscription, la connexion, etc. |
| **Body** (d’une requête) | Données envoyées dans le corps d’une requête HTTP (souvent en JSON), par ex. `{ name, password }` pour le login. En Express : `req.body`. |
| **Bootstrap** | Au sens « démarrage de l’app » : le code qui crée l’application Vue, enregistre le routeur et Pinia, puis la monte dans le DOM (`#app`). |
| **Composition API** | Façon d’écrire les composants Vue 3 avec `setup`, `ref`, `computed`, `onMounted`, etc., plutôt qu’avec `data()`, `methods`, `mounted` (Options API). Utilisée dans ce projet. |
| **Composant** | Bloc réutilisable d’interface (template + logique + styles). En Vue, chaque fichier `.vue` (ex. `LandingView.vue`) est un composant. |
| **Computed** | Propriété réactive Vue dont la valeur est calculée à partir d’autres données. Ex. : `isLoggedIn` qui dépend de la présence du `token` dans le localStorage. |
| **CORS** | *Cross-Origin Resource Sharing*. Mécanisme qui autorise un site (ex. front sur le port 5173) à appeler une API sur un autre domaine/port (ex. 3001). Le serveur Express utilise le middleware `cors` pour accepter ces requêtes. |
| **CTA** | *Call to Action*. Élément d’interface (bouton, lien) destiné à inciter l’utilisateur à faire une action (ex. « Créer un compte », « Rejoindre »). |
| **db.json** | Fichier JSON à la racine du projet utilisé comme base de données simple : liste des utilisateurs (`user`) avec `id`, `name`, `email`, `password`. Lu et écrit par l’API. |
| **Express** | Framework Node.js pour créer un serveur HTTP et définir des routes (GET, POST, etc.) et des middlewares (CORS, JSON, etc.). |
| **Fetch** | API JavaScript du navigateur pour faire des requêtes HTTP (GET, POST, etc.). Utilisée dans les vues pour appeler l’API (login, register). |
| **Frontend** | Partie du projet exécutée dans le navigateur : interface Vue (pages, formulaires, affichage des données). |
| **Garde de route** | Fonction (ex. `beforeEach` dans Vue Router) exécutée avant d’afficher une page, par ex. pour vérifier si l’utilisateur est connecté (token) et rediriger sinon. Non utilisée dans ce projet ; la page SIO Social gère l’affichage elle-même. |
| **GET** | Méthode HTTP pour *récupérer* une ressource (ex. `GET /health` pour vérifier que l’API répond). |
| **Hasher** (un mot de passe) | Le transformer en une chaîne fixe illisible (ex. avec bcrypt) pour ne jamais stocker le mot de passe en clair. À faire en production ; dans ce projet les mots de passe sont encore en clair dans `db.json`. |
| **import.meta.env** | En Vite, objet qui expose les variables d’environnement préfixées par `VITE_`, ex. `import.meta.env.VITE_API_BASE` pour l’URL de l’API. |
| **JSON** | *JavaScript Object Notation*. Format de données texte (clés/valeurs, tableaux). Utilisé pour le body des requêtes, les réponses API et le fichier `db.json`. |
| **JWT** | *JSON Web Token*. Jeton signé contenant des informations (ex. `id`, `name`, `email`) et une date d’expiration. Le serveur le génère après un login réussi ; le frontend le stocke et peut l’envoyer pour prouver l’identité (non utilisé dans les requêtes dans ce projet). |
| **JWT_SECRET** | Chaîne secrète utilisée par le serveur pour *signer* les JWT. Toute personne qui la connaît peut générer des tokens valides ; en production elle doit être forte et gardée secrète. |
| **Landing (page)** | Page d’accueil du site, destinée à présenter le projet et à orienter l’utilisateur vers l’inscription ou la connexion. |
| **localStorage** | Stockage persistant du navigateur (clé/valeur, par domaine). Les données restent après fermeture de l’onglet. Ici : stockage du `token`, du `userName` et des posts SIO Social (`sioPosts`). |
| **Middleware** | Fonction Express exécutée avant ou après le traitement d’une route (ex. `cors()`, `express.json()` pour parser le body en JSON). |
| **Node.js** | Environnement d’exécution JavaScript côté serveur. Permet de faire tourner l’API Express. |
| **npm** | Gestionnaire de paquets pour Node.js. `npm install` installe les dépendances ; `npm run <script>` exécute un script défini dans `package.json`. |
| **onMounted** | Hook du cycle de vie Vue : fonction appelée quand le composant est monté dans le DOM. Utilisé par ex. pour charger les posts depuis le localStorage au chargement de la page. |
| **Pinia** | Bibliothèque de gestion d’état pour Vue (stores). Utilisée dans le projet (enregistrée dans `main.js`) ; les données d’auth sont toutefois gérées via le localStorage dans les vues. |
| **Port** | Numéro qui identifie un service sur une machine (ex. 3001 pour l’API, 5173 pour Vite). Une seule application peut écouter sur un port donné. |
| **POST** | Méthode HTTP pour *envoyer* des données au serveur (ex. formulaire de connexion ou d’inscription). Les données sont dans le *body* de la requête. |
| **Ref** | En Vue 3 (Composition API), `ref` crée une variable réactive : quand sa valeur change, l’interface se met à jour. Ex. : `const name = ref('')` pour le champ nom du formulaire. |
| **Redirection** | Envoyer l’utilisateur vers une autre URL (ex. après login, vers `/sio-social`). En Vue : `router.push('/sio-social')`. |
| **Route** | Association entre une URL (ex. `/login`) et un composant Vue (ex. `LoginView`). Définie dans `router/index.js`. |
| **Script** (npm) | Commande enregistrée dans `package.json` sous `"scripts"`. Ex. : `npm run dev` lance le script `dev` (Vite), `npm run dev:api` lance le serveur API. |
| **Status code** | Code numérique renvoyé par le serveur HTTP : `200` OK, `201` Created, `400` Bad Request, `401` Unauthorized, `409` Conflict, etc. |
| **Token** | Jeton (ici un JWT) remis après connexion réussie. Le frontend le conserve (localStorage) pour prouver que l’utilisateur est connecté. |
| **Vite** | Outil de build et serveur de développement pour le frontend. `npm run dev` lance Vite ; il sert l’app Vue et recompile à la volée. |
| **VITE_API_BASE** | Variable d’environnement (dans `.env`) qui définit l’URL de base de l’API (ex. `http://localhost:3001`). Préfixe `VITE_` obligatoire pour être exposée au code client. |
| **Vue 3** | Framework JavaScript pour construire l’interface utilisateur (composants réactifs, template, script). |
| **Vue Router** | Bibliothèque officielle pour le routage dans Vue : afficher un composant différent selon l’URL (/, /login, /sio-social, etc.). |
| **.env** | Fichier (souvent à la racine) contenant des variables d’environnement (ex. `VITE_API_BASE=http://localhost:3001`). Non versionné en production pour garder les secrets. |

---

## 3. Structure des dossiers et fichiers

```
gshsocial/
├── index.html              # Point d’entrée HTML
├── package.json            # Dépendances et scripts du frontend
├── db.json                 # Base de données des utilisateurs (API)
├── .env                    # Variables d’environnement (ex: VITE_API_BASE)
├── server/
│   ├── server.js           # Serveur API (auth, register, login)
│   └── package.json        # Dépendances du serveur
└── src/
    ├── main.js             # Bootstrap de l’app Vue
    ├── App.vue              # Layout global (nav, footer, fond)
    ├── router/index.js      # Définition des routes
    ├── asset/
    │   └── style.css        # Styles globaux (vide ou communs)
    └── viewvs/
        ├── LandingView.vue  # Page d’accueil
        ├── loginView.vue    # Page de connexion
        ├── registerView.vue # Page d’inscription
        └── HomeView.vue     # Fil SIO Social (réseau social)
```

---

## 4. Authentification

### 4.1 Principe

- **Inscription** : le front envoie `name`, `email`, `password` à l’API → l’API enregistre l’utilisateur dans `db.json`.
- **Connexion** : le front envoie `name` et `password` → l’API vérifie dans `db.json` et renvoie un **token JWT**.
- Le front stocke le **token** et le **nom d’utilisateur** dans le **localStorage** du navigateur.
- L’accès au fil SIO Social dépend de la présence du token dans le localStorage (pas d’envoi du token aux requêtes pour l’instant ; les posts sont locaux).

### 4.2 Côté frontend

**Fichier : `src/viewvs/loginView.vue`**

- **Champs** : `name` (nom d’utilisateur), `password`.
- **URL API** : `import.meta.env.VITE_API_BASE || 'http://localhost:3000'` (en pratique, `.env` contient `VITE_API_BASE=http://localhost:3001`).
- **Requête** : `POST ${base}/login` avec body `{ name, password }`.
- En cas de succès :
  - `localStorage.setItem('token', data.token)`
  - `localStorage.setItem('userName', name.value)`
  - Redirection vers `/sio-social` après 1 seconde.
- En cas d’erreur : affichage de `errorMessage`.

**Fichier : `src/viewvs/registerView.vue`**

- **Champs** : `name`, `email`, `password`, `confirmPassword`.
- **Vérification** : `password === confirmPassword` côté client.
- **Requête** : `POST ${base}/register` avec body `{ name, email, password }`.
- Réponse : message de succès ou d’erreur (pas de connexion automatique).

**Fichier : `src/viewvs/HomeView.vue`**

- **Vérification « connecté »** : `const isLoggedIn = computed(() => !!localStorage.getItem('token'))`.
- Si non connecté : affichage d’un message et boutons vers Login / Inscription.
- **Déconnexion** : `handleLogout()` supprime `token` et `userName` du localStorage puis redirige vers `/login`.

### 4.3 Côté backend (API)

**Fichier : `server/server.js`**

- **Port** : `process.env.PORT || 3001`.
- **Secret JWT** : `process.env.JWT_SECRET || 'dev-secret-a-changer'`.
- **Expiration du token** : `2h`.

**Inscription — `POST /register`**

1. Récupère `name`, `email`, `password` dans `req.body`.
2. Vérifie que les champs sont présents et valides (nom ≥ 3 caractères, email avec `@`, mot de passe ≥ 4 caractères).
3. Lit la base avec `readDb()` (fichier `db.json`).
4. Vérifie que le `name` n’existe pas déjà.
5. Ajoute un nouvel utilisateur avec un `id` auto-incrémenté et enregistre le mot de passe en clair (à hasher en production).
6. Sauvegarde avec `writeDb(db)`.
7. Répond `201` avec `{ ok: true }` ou une erreur `400` / `409`.

**Connexion — `POST /login`**

1. Récupère `name` et `password`.
2. Lit `db.json` et cherche un utilisateur dont le nom correspond.
3. Compare le mot de passe (en clair).
4. Si invalide : `401` avec `{ message: 'Identifiants invalides' }`.
5. Si valide : génère un JWT avec `jwt.sign({ sub: user.id, name, email }, JWT_SECRET, { expiresIn: '2h' })` et répond `{ token }`.

**Santé — `GET /health`**

- Répond `{ ok: true, service: 'gshsocial-api', time: ... }` pour vérifier que l’API tourne.

---

## 5. Serveur API — comment le lancer

### 5.1 Prérequis

- Node.js (version indiquée dans le `package.json` racine, ex. ^20 ou ≥22).
- Dans le dossier du projet : `npm install` à la racine et `npm install` dans `server/`.

### 5.2 Lancer uniquement l’API

```bash
cd server
npm run dev
```

Ou depuis la racine :

```bash
npm run dev:api
```

Le serveur écoute par défaut sur **http://localhost:3001**.

### 5.3 Variables d’environnement (serveur)

- **PORT** : port d’écoute (défaut : 3001).
- **JWT_SECRET** : secret pour signer les JWT (en production, utiliser une valeur forte et secrète).

Exemple (Linux/Mac) :

```bash
export PORT=3001
export JWT_SECRET=mon-secret-prod
node server.js
```

### 5.4 Fichier de données `db.json`

- Emplacement : à la racine du projet (`server/` résout `../db.json`).
- Contenu : `{ "user": [ { "id", "name", "email", "password" }, ... ] }`.
- L’API lit et écrit ce fichier pour l’inscription et la connexion ; pas de base de données externe.

---

## 6. Frontend — configuration et appels API

### 6.1 Variable d’environnement front

- **Fichier** : `.env` à la racine.
- **Variable** : `VITE_API_BASE=http://localhost:3001`.
- Utilisation : dans les vues, `import.meta.env.VITE_API_BASE` donne l’URL de base de l’API. Si absente, le code utilise `http://localhost:3000` (à aligner avec le port réel, ici 3001).

### 6.2 Lancer le frontend

```bash
npm run dev
```

Ouvre l’app en mode développement (souvent http://localhost:5173).

### 6.3 Lancer front + API en parallèle

```bash
npm run dev:all
```

Lance à la fois Vite et le serveur API (selon la config dans `package.json`).

---

## 7. Routes et pages

**Fichier : `src/router/index.js`**

| Route            | Nom        | Composant      | Rôle                    |
|------------------|------------|----------------|-------------------------|
| `/`              | landing    | LandingView    | Page d’accueil          |
| `/sio-social`    | sio-social | HomeView       | Fil SIO Social          |
| `/login`         | login      | LoginView      | Connexion               |
| `/register`      | register   | RegisterView   | Inscription             |

Pas de garde de route (pas de `beforeEach` qui vérifie le token) : la page SIO Social gère elle-même l’affichage « connecté / non connecté » via le localStorage.

---

## 8. Explication des principaux fichiers

### 8.1 `src/main.js`

- Importe Vue, Pinia, le routeur, `App.vue` et `style.css`.
- Crée l’app avec `createApp(App)`, utilise `pinia` et `router`, puis monte l’app sur `#app`.

### 8.2 `src/App.vue`

- **Comportement** : si la route est `/` (landing), la nav et le footer sont masqués ; sinon, la barre de navigation et le footer sont affichés.
- **Nav** : même style que la landing (logo GSH Social, liens Accueil, SIO Social, Se connecter, bouton Créer un compte).
- **Fond** : `#F0F9FF` pour tout le site.
- **Footer** : fond sombre, texte « GSH Social » et copyright.

### 8.3 `src/viewvs/LandingView.vue`

- Page d’accueil : hero (« Votre lycée, connecté »), boutons Rejoindre / Se connecter, stats, mockup fil d’actualité, section « Tout ce qu’il faut » (cartes), bannière CTA « Prêt à rejoindre la communauté ? », footer.
- Données : listes `stats`, `feedPosts`, `features` en dur dans le script.
- Aucun appel API ; uniquement mise en page et liens vers `/login` et `/register`.

### 8.4 `src/viewvs/loginView.vue`

- Formulaire : nom d’utilisateur, mot de passe.
- Au submit : `handleLogin()` appelle `POST ${VITE_API_BASE}/login`, stocke le token et le nom, puis redirige vers `/sio-social`.
- Affiche succès / erreur et lien vers l’inscription.

### 8.5 `src/viewvs/registerView.vue`

- Formulaire : nom, email, mot de passe, confirmation mot de passe.
- À la soumission : vérifie que les deux mots de passe sont identiques, puis `POST ${VITE_API_BASE}/register`.
- Affiche succès / erreur et lien vers la connexion.

### 8.6 `src/viewvs/HomeView.vue` (réseau social)

- **État** : `isLoggedIn` = présence de `token` dans le localStorage ; `userName` lu depuis le localStorage.
- **Si non connecté** : message « Connexion requise » + liens vers login et inscription.
- **Si connecté** :
  - Colonne gauche : « Espace scolaire » (tags), « Raccourcis » (nom utilisateur, bouton Se déconnecter).
  - Centre : titre du fil, zone de publication (textarea + bouton Publier), liste des posts.
  - Colonne droite : « Annonces » (vide pour l’instant), « Rappel ».
- **Publications** : stockées uniquement dans le **localStorage** sous la clé `sioPosts` (JSON). Aucun envoi à l’API ; chargement et sauvegarde dans `onMounted` et après chaque ajout.

---

## 9. Récapitulatif des fonctionnalités

| Fonctionnalité           | Où c’est fait                    | API / stockage                    |
|--------------------------|-----------------------------------|-----------------------------------|
| Page d’accueil           | LandingView.vue                   | Aucun                             |
| Inscription              | registerView.vue → API           | POST /register, db.json          |
| Connexion                | loginView.vue → API               | POST /login, JWT, localStorage    |
| Déconnexion              | HomeView.vue, loginView.vue       | Suppression token/userName        |
| Fil SIO Social           | HomeView.vue                      | Données en localStorage (sioPosts) |
| Publication de message   | HomeView.vue                      | localStorage uniquement           |
| Vérification « connecté »| HomeView.vue (isLoggedIn)        | Présence de `token` (localStorage)|

---

## 10. Résumé : comment tout faire tourner

1. **Installer les dépendances**
   - Racine : `npm install`
   - Serveur : `cd server && npm install`

2. **Configurer l’URL de l’API**
   - Créer ou éditer `.env` à la racine : `VITE_API_BASE=http://localhost:3001`

3. **Lancer l’API**
   - `npm run dev:api` ou `cd server && npm run dev`
   - Vérifier : ouvrir http://localhost:3001/health

4. **Lancer le front**
   - `npm run dev`
   - Ouvrir l’URL indiquée (ex. http://localhost:5173)

5. **Tout lancer en une commande**
   - `npm run dev:all`

Après inscription et connexion, le token et le nom sont dans le localStorage ; l’utilisateur peut accéder au fil SIO Social et publier des messages (stockés localement).

---

*Document généré pour le projet GSH Social — compte rendu des fonctionnalités, de l’authentification et du serveur API.*
