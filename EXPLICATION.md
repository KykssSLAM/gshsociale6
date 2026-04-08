## Vue d’ensemble du projet

Ce projet est une application Vue 3 (avec Vite) qui simule un **réseau social scolaire** appelé **GSH Social** avec un **thème bleu** et un design entièrement en **CSS pur**.

Il y a deux parties :
- **Front** (Vue) : dans le dossier `src/`
- **API** (Express) : dans le dossier `server/`

---

## Structure importante

- `src/main.js` : point d’entrée de l’app Vue.
- `src/App.vue` : layout global (navbar, footer, conteneur).
- `src/router/index.js` : routes de l’application.
- `src/asset/style.css` : tout le design global en CSS pur (thème bleu, boutons, cartes, etc.).
- `src/viewvs/LandingView.vue` : page d’accueil (landing) sur `/`.
- `src/viewvs/loginView.vue` : page de connexion.
- `src/viewvs/registerView.vue` : page d’inscription.
- `src/viewvs/HomeView.vue` : page **SIO Social** (`/sio-social`) = espace perso avec fil de messages.
- `server/server.js` : API Express (login / register).
- `.env` : configuration de l’URL de base de l’API pour le front (`VITE_API_BASE`).

---

## Système d’authentification (login / inscription)

### 1. API Express (backend)

Fichier : `server/server.js`

#### a) Dépendances

- `express` : framework HTTP.
- `cors` : pour autoriser les requêtes du front (CORS).
- `crypto` : pour générer un token simple.

#### b) Démarrage du serveur

- Le serveur écoute sur le port **3001** (ou `PORT` dans les variables d’environnement).
- Route de test :
  - `GET /health` → renvoie un JSON `{ ok: true, ... }` pour vérifier que l’API tourne.

#### c) Stockage en mémoire

Le serveur utilise des **Maps en mémoire** (pas de base de données) :

- `usersByName: Map<name, { id, name, email, password }>`
  - Contient les utilisateurs créés par `/register`.
- `sessionsByToken: Map<token, { userId, name }>`
  - Contient les sessions associées aux tokens de connexion.

Tout est **perdu quand on redémarre le serveur** (utile pour tester, simple à comprendre).

#### d) Route POST /register

```txt
POST /register
Body JSON : { "name": string, "email": string, "password": string }
```

Fonctionnement :
- Vérifie que `name`, `email`, `password` sont fournis.
- Normalise le nom et l’email (trim, toLowerCase pour l’email).
- Vérifie :
  - nom longueur ≥ 3,
  - email contient un `@`,
  - mot de passe longueur ≥ 4.
- Vérifie que le nom n’est pas déjà utilisé (`usersByName.has(normalizedName)`).
- Crée un `id` (`crypto.randomUUID()`).
- Enregistre l’utilisateur dans `usersByName`.
- Réponse :
  - `201` + `{ ok: true }` si tout va bien,
  - sinon `4xx` + `{ message: "..." }` avec une explication.

#### e) Route POST /login

```txt
POST /login
Body JSON : { "name": string, "password": string }
```

Fonctionnement :
- Vérifie que `name` et `password` sont fournis.
- Récupère l’utilisateur dans `usersByName` avec le nom normalisé.
- Compare le mot de passe simple (en clair, pour la démo).
- Si c’est bon :
  - Génère un `token` avec `crypto.randomBytes(...)`.
  - Stocke la session dans `sessionsByToken`.
  - Renvoie `{ token }`.
- Sinon :
  - `401` + `{ message: "Identifiants invalides" }`.

---

## Côté front : configuration API

Fichier : `.env`

```env
VITE_API_BASE=http://localhost:3001
```

Dans le code Vue, on récupère cette valeur avec `import.meta.env.VITE_API_BASE` pour construire les URLs d’API :

- `POST ${base}/register`
- `POST ${base}/login`

Pense à **relancer `npm run dev`** après modification du `.env`.

---

## Page d’inscription (`registerView.vue`)

Fichier : `src/viewvs/registerView.vue`

### a) Données locales (state)

- `name`, `email`, `password`, `confirmPassword` : champs du formulaire.
- `errorMessage`, `successMessage` : messages d’erreur / succès affichés à l’utilisateur.

### b) Fonction `handleRegister`

1. Vérifie que `password` et `confirmPassword` sont identiques.
2. Construit l’URL d’API :
   - `const base = import.meta.env.VITE_API_BASE || 'http://localhost:3000'`
   - Appel `POST ${base}/register` avec le body JSON.
3. Traite la réponse :
   - Si `res.ok` → inscription réussie, message de succès.
   - Sinon → affiche `data.message` ou un message générique.
4. En cas d’erreur réseau :
   - Affiche `Serveur injoignable. Vérifie que ton API tourne et que l’URL est correcte.`

### c) Affichage

- Carte centrée (design bleu) avec:
  - Champs Nom, Email, Mot de passe, Confirmation.
  - Bouton “S’inscrire”.
  - Messages d’erreur / succès.
  - Lien vers la page de connexion.

---

## Page de connexion (`loginView.vue`)

Fichier : `src/viewvs/loginView.vue`

### a) Données locales

- `name`, `password` : credentials.
- `successMessage`, `errorMessage` : retour à l’utilisateur.

### b) Fonction `handleLogin`

1. Réinitialise les messages (`errorMessage = ''`, `successMessage = ''`).
2. Construit l’URL d’API :
   - `const base = import.meta.env.VITE_API_BASE || 'http://localhost:3000'`
   - Appel `POST ${base}/login` avec `{ name, password }`.
3. Si la réponse n’est pas OK :
   - Récupère `err.message` depuis l’API et l’affiche (`errorMessage`).
4. Si la réponse est OK :
   - Récupère `data.token`.
   - Stocke :
     - `localStorage.setItem('token', data.token)`
     - `localStorage.setItem('userName', name)`
   - Affiche `successMessage = 'Connexion réussie !'`.
   - Redirige vers `/sio-social` après 1 seconde.
5. En cas d’erreur réseau (`fetch` qui échoue) :
   - Affiche `err?.message || 'Serveur injoignable.'`.

### c) Fonction `handleLogout`

- Supprime `token` et `userName` de `localStorage`.
- Affiche un message `Vous êtes déconnecté.`.

---

## Page SIO Social / espace perso (`HomeView.vue`)

Fichier : `src/viewvs/HomeView.vue`

Cette page sert d’**espace personnel** après connexion.

### a) Données locales

- `userName` : chargé depuis `localStorage.getItem('userName')`.
- `newPost` : contenu du nouveau message saisi.
- `posts` : liste des posts enregistrés (stockés dans le navigateur).
- `isLoggedIn` (computed) : `!!localStorage.getItem('token')`.

### b) Cycle de vie (`onMounted`)

- Charge `userName` depuis `localStorage`.
- Charge la liste des posts depuis `localStorage.getItem('sioPosts')`.

### c) Fonction `addPost`

- Vérifie que `newPost` n’est pas vide.
- Ajoute un objet dans `posts` :
  - `{ id, content, createdAt }`
- Sauvegarde dans `localStorage` (`sioPosts`).
- Vide le champ `newPost`.

### d) Fonction `handleLogout`

- Supprime `token` et `userName` de `localStorage`.
- Redirige vers `/login`.

### e) Affichage conditionnel

- Si `isLoggedIn` :
  - Affiche la mise en page complète (colonne gauche, fil, annonces),
  - Montre “Espace de {userName}” + formulaire pour écrire des messages,
  - Affiche la liste des posts personnels.
- Sinon :
  - Affiche une carte “Connexion requise” avec boutons vers `/login` et `/register`.

---

## Routes principales

Fichier : `src/router/index.js`

- `/` → `LandingView.vue` (page d’accueil générale).
- `/sio-social` → `HomeView.vue` (espace perso SIO Social, nécessite d’être connecté pour voir le fil).
- `/login` → `loginView.vue` (connexion).
- `/register` → `registerView.vue` (inscription).

---

## Comment lancer le projet

1. **Installer les dépendances front (une fois)**  
   Dans `gshsocial` :
   ```bash
   npm install
   ```

2. **Installer les dépendances API (une fois)**  
   Dans `gshsocial/server` :
   ```bash
   npm install
   ```

3. **Lancer l’API Express**  
   Dans `gshsocial/server` :
   ```bash
   npm run dev
   ```
   → API accessible sur `http://localhost:3001`

4. **Lancer le front**  
   Dans `gshsocial` :
   ```bash
   npm run dev
   ```
   → Ouvre l’app dans le navigateur (Vite).

5. **Tester le système de login/inscription**
   - Va sur `/register`, crée un compte.
   - Va sur `/login`, connecte-toi.
   - Tu es redirigé vers `/sio-social` avec ton espace perso et ton fil de messages.

