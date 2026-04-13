# Préparation oral — projet SIO Social (gshsocial)

Ce document résume le code et l’architecture du projet pour répondre aux questions d’un oral technique ou de soutenance.

**Repères dans le code** : les fichiers importants sont listés plus bas ; en tête de `server/server.js`, `src/router/index.js`, `main.js` et des vues (`HomeView`, `ProfileView`, etc.), des blocs de commentaires résument le rôle de chaque partie.

### Alignement avec l’annexe PDF « GSH Social – Annexes » (SIO2)

| Thème annexe | Dans ce projet |
|--------------|----------------|
| **Pinia** — store global | `src/stores/auth.js` : session (`setSession`, `login`, `logout`, `patchFromMe`), getters `isLoggedIn` / `username`. |
| **VueUse — useLocalStorage** | Le token, le nom et l’id sont des `useLocalStorage` dans le store auth (données réactives + persistance comme dans l’annexe). |
| **JSON-Server** | Script npm `json-server` : `npm run json-server` lance une API mock sur **le port 3000** à partir de `db.json` (exercices / prototypage). **L’appli utilise en réalité l’API Express** (`npm run dev:api`, port **3001**) avec **JWT**, likes, profils : fonctions que JSON-Server ne fournit pas tout seul. |
| **VueUse (autres)** | `@vueuse/core` est installé ; tu peux ajouter `useFetch`, `useOnline`, etc. si besoin. |

---

## Oral BTS SIO — option SLAM (2e année)

### Ce que le jury attend (axe SLAM)

- **Application web complète** : front (Vue 3, composants, routing) + back (API REST Node/Express) + échanges HTTP (JSON, JWT).
- **Séparation des responsabilités** : interface utilisateur ≠ logique métier côté serveur ; persistance identifiable (`db.json` ou évolution SGBDR).
- **Sécurité évoquée** : authentification par token, limites du projet (mot de passe en clair en dev, HTTPS en production, hachage des mots de passe).
- **Pistes d’évolution crédibles** : PostgreSQL, upload fichiers, tests automatisés, accessibilité.

### Pitch court (≈ 2 minutes)

1. **Contexte** : mini réseau social scolaire (fil, profils, likes).
2. **Front** : Vue 3 + Vue Router + Vite ; pages login, inscription, fil, profil ; appels API avec `Authorization: Bearer`.
3. **Back** : Express, routes REST, JWT, données dans `db.json` (prototype rapide).
4. **Fonctionnalités démo** : inscription/connexion, publication avec image (compression côté client), édition profil, likes.

### Questions fréquentes jury SLAM

| Thème | Réponse type |
|--------|----------------|
| Pourquoi Vue ? | Framework progressif, composants réutilisables, écosystème (Router, Vite). |
| Pourquoi JWT ? | Stateless côté serveur, le client renvoie le token à chaque requête protégée. |
| Pourquoi `db.json` ? | Simplicité pour un POC ; en entreprise on passerait à une base SQL et ORM. |
| CORS | Le navigateur bloque les appels cross-origin ; `cors` sur Express autorise le front (Vite). |
| Déploiement | Build Vite (`npm run build`) + serveur Node derrière un reverse proxy ; variables `VITE_API_BASE`, `JWT_SECRET`, `PORT`. |

### Fichiers à montrer vite pendant la démo

| Idée à illustrer | Fichier |
|------------------|---------|
| Point d’entrée SPA | `src/main.js`, `index.html` |
| Routes + protection | `src/router/index.js` |
| URL API centralisée | `src/config.js` |
| Fil d’actualité | `src/viewvs/HomeView.vue` |
| Profil / édition | `src/viewvs/ProfileView.vue` |
| API + JWT | `server/server.js` |
| Données | `db.json` |

---

## 1. Vue d’ensemble du projet

**But** : mini réseau social scolaire (fil de publications, profils utilisateurs, likes, commentaires côté API).

**Architecture** : application **découpée en deux parties** :

| Partie | Rôle | Techno |
|--------|------|--------|
| **Frontend** | Interface Vue (pages, appels HTTP) | Vue 3, Vue Router, Vite, Pinia (store `auth` + `useLocalStorage` comme dans l’annexe) |
| **Backend** | API REST + persistance fichier JSON | Node.js, Express, JWT, `db.json` |

Le frontend tourne en général sur le port **Vite** (ex. 5173) et appelle l’API sur **`VITE_API_BASE`** ou par défaut **`http://localhost:3001`**.

---

## 2. Arborescence utile

```
gshsociale6/
├── index.html              # Point d’entrée HTML
├── vite.config.js          # Vite + alias @ → src/
├── package.json            # Scripts npm (dev, build, dev:api, dev:all)
├── db.json                 # Base “fichier” : users, posts, likes, comments
├── server/
│   ├── package.json
│   └── server.js           # API Express (routes, JWT, lecture/écriture db.json)
└── src/
    ├── main.js             # createApp, Pinia, router
    ├── config.js           # API_BASE (URL unique front ↔ back)
    ├── utils/              # authHeaders, formatDate, compression image
    ├── App.vue             # Shell de l’app
    ├── router/index.js     # Routes + garde d’auth (token localStorage)
    ├── stores/             # Pinia (ex. auth.js — état local, pas le token JWT principal)
    └── viewvs/             # Vues (pages)
        ├── LandingView.vue
        ├── HomeView.vue      # Fil + création de post
        ├── ProfileView.vue # Profil + édition bio / avatar
        ├── loginView.vue
        └── registerView.vue
```

---

## 3. Frontend — routes et navigation

Fichier : `src/router/index.js`

| Route | Composant | Protection |
|-------|-----------|------------|
| `/` | `LandingView` | non |
| `/login` | `LoginView` | non |
| `/register` | `RegisterView` | non |
| `/sio-social` | `HomeView` | **oui** (`meta.requiresAuth`) |
| `/profile/:id` | `ProfileView` | **oui** |

**Garde d’authentification** : `beforeEach` vérifie `localStorage.getItem('token')`. Sans token → redirection vers `/login`.

---

## 4. Authentification côté client

- **Stockage** : `localStorage` avec au minimum `token` (JWT), souvent `userName`, `userId`.
- **En-tête HTTP** : `Authorization: Bearer <token>` sur les routes protégées.
- **Déconnexion** : suppression des clés + redirection login.

**À savoir pour l’oral** : le store Pinia `src/stores/auth.js` gère un état “nom d’utilisateur” en mémoire, mais **la source de vérité pour la session réelle est le JWT + localStorage** dans les vues qui font les `fetch`.

---

## 5. Backend — API Express (résumé)

Fichier principal : `server/server.js`

### 5.1 Données

- Lecture/écriture de **`db.json`** à la racine du projet (`readDb` / `writeDb`).
- Collections : `user`, `posts`, `likes`, `comments`.

### 5.2 Sécurité

- **JWT** (`jsonwebtoken`) : secret `JWT_SECRET` (variable d’environnement ou valeur de dev), durée **2h**.
- Middleware **`requireAuth`** : extrait le Bearer token, vérifie la signature, pose `req.auth.userId`.

### 5.3 Limite des requêtes

- `express.json({ limit: '8mb' })` pour accepter des payloads JSON plus gros (images encodées en **data URL base64** dans `avatarUrl` ou `imageUrl` des posts).

### 5.4 Endpoints principaux

| Méthode | Chemin | Auth | Rôle |
|---------|--------|------|------|
| GET | `/health` | non | Santé de l’API |
| POST | `/register` | non | Création compte (name, email, password) |
| POST | `/login` | non | Retourne `token` + infos user |
| GET | `/me` | oui | Utilisateur connecté |
| PATCH | `/profiles/me` | oui | Mise à jour nom, bio, **avatarUrl** |
| GET | `/profiles/:userId` | oui | Profil public (lecture) |
| GET | `/profiles/:userId/posts` | oui | Posts d’un utilisateur + métadonnées |
| GET | `/posts` | oui | Fil global |
| POST | `/posts` | oui | Créer un post (`content`, optionnel `imageUrl`) |
| PUT / DELETE | `/posts/:postId` | oui | Modifier / supprimer (auteur uniquement) |
| POST | `/posts/:postId/like` | oui | Like / unlike |
| POST | `/posts/:postId/comments` | oui | Ajouter un commentaire |

Les réponses de posts incluent un objet **`author`** avec au minimum `id`, `name`, et **`avatarUrl`** quand c’est implémenté côté serveur — utilisé pour afficher la photo dans le fil.

---

## 6. Modèle de données (db.json)

### Utilisateur (`user[]`)

- `id`, `name`, `email`, `password` (en clair en dev — **à ne pas présenter comme sécurisé en prod**)
- `bio`, `avatarUrl` (souvent une **data URL** `data:image/jpeg;base64,...`)

### Post (`posts[]`)

- `id`, `authorId`, `content`, `imageUrl` (URL ou data URL), `createdAt`

### Likes / commentaires

- `likes` : couples `postId` / `userId`
- `comments` : `postId`, `userId`, `userName`, `content`, `createdAt`

---

## 7. Fonctionnalités clés expliquées pour l’oral

### 7.1 Fil d’actualité (`HomeView.vue`)

- Charge **`GET /me`** pour synchroniser nom / id utilisateur.
- Charge **`GET /posts`** pour la liste.
- Création de post : **`POST /posts`** avec JSON `{ content, imageUrl? }`.
- Images : sélection fichier → lecture **FileReader** → **compression canvas** (JPEG) pour limiter la taille du payload.
- Affichage avatar : si `post.author.avatarUrl` est vide, complément possible via appels **`GET /profiles/:id`** (cache côté client).

### 7.2 Profil (`ProfileView.vue`)

- **`GET /profiles/:id`** pour afficher nom, bio, avatar, puis **`GET /profiles/:id/posts`** pour les posts du profil.
- Édition réservée au **propre utilisateur** (comparaison `route.params.id` et `userId` dans `localStorage`, avec **`GET /me`** si besoin pour remplir `userId`).
- Sauvegarde : **`PATCH /profiles/me`** avec `{ bio, avatarUrl }`.
- Photo : fichier → data URL compressée → enregistrement comme chaîne dans `avatarUrl`.

### 7.3 Pourquoi des images en base64 dans JSON ?

- **Avantage** : pas de stockage fichiers séparé, pas de route d’upload multipart pour un prototype.
- **Inconvénient** : JSON plus lourd, limite côté serveur (`8mb`), base `db.json` qui grossit — **en production** on préférerait un stockage fichier (S3, disque) + URL HTTPS.

---

## 8. Lancer le projet (démo oral)

```bash
# À la racine du projet
npm install
npm run dev          # frontend Vite

# Terminal séparé — API
npm run dev:api      # ou : cd server && npm install && npm run dev
```

Vérifier que **`VITE_API_BASE`** (fichier `.env` si présent) pointe vers le même port que l’API (souvent **3001**).

Script pratique : `npm run dev:all` (frontend + API en parallèle, si configuré dans `package.json`).

---

## 9. Questions fréquentes en oral (réponses courtes)

**Q : Pourquoi Vue Router ?**  
Pour le **SPA** : navigation sans recharger la page, routes déclaratives, garde `beforeEach` pour les pages protégées.

**Q : Comment fonctionne l’authentification ?**  
Login renvoie un **JWT**. Le client le garde et l’envoie en **`Authorization: Bearer`**. Le serveur vérifie la signature et lit `sub` (id utilisateur).

**Q : Où sont les données ?**  
Dans **`db.json`**, lu/écrit à chaque requête — adapté à un **prototype**, pas à forte charge.

**Q : CORS ?**  
`cors` est activé sur Express pour autoriser le navigateur (origine Vite) à appeler l’API.

**Q : Sécurité des mots de passe ?**  
En l’état, stockage en clair — à mentionner comme **limite du projet** et amélioration possible : **hash bcrypt** + HTTPS.

**Q : Différence Pinia vs localStorage ?**  
Pinia = état réactif dans l’app ; **persistance de session** ici assurée surtout par **JWT dans localStorage** et appels API.

**Q : PayloadTooLargeError ?**  
Corps JSON trop gros ; traité en augmentant la limite `express.json` et en **compressant les images** côté client.

---

## 10. Fichiers à citer si on te demande “où c’est dans le code ?”

| Sujet | Fichier |
|-------|---------|
| Routes | `src/router/index.js` |
| Fil + posts + image post | `src/viewvs/HomeView.vue` |
| Profil + édition + image profil | `src/viewvs/ProfileView.vue` |
| Connexion | `src/viewvs/loginView.vue` |
| Inscription | `src/viewvs/registerView.vue` |
| API, JWT, CRUD | `server/server.js` |
| Données persistantes | `db.json` |
| Point d’entrée SPA | `src/main.js`, `index.html` |

---

## 11. Pistes d’évolution (bonnes réponses de fin d’oral)

- Hasher les mots de passe, HTTPS, variables d’environnement pour secrets.
- Upload de fichiers **multipart** + dossier `public/uploads` ou service cloud.
- Base SQL (PostgreSQL) au lieu de `db.json`.
- Tests automatisés (API + composants Vue).
- Pagination du fil pour les gros volumes de posts.

---

*Document généré pour préparation orale — projet aligné sur le dépôt [gshsociale6](https://github.com/KykssSLAM/gshsociale6).*
