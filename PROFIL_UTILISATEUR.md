# Profil utilisateur — Implémentation

Ce document explique ce qui a été ajouté pour mettre en place la fonctionnalité **Profil utilisateur** (informations utilisateur + liste de ses posts), conformément au cahier des charges.

## Résumé de la fonctionnalité

- **Page profil** accessible via une URL du type ` /profile/:id `
- Affiche les **informations du user** (nom, avatar, bio)
- Affiche la **liste des posts** de cet utilisateur
- Les **auteurs** dans le fil d’actualité sont cliquables pour ouvrir leur profil
- Bouton **“Mon profil”** (redirige vers le profil de l’utilisateur connecté)

## Changements côté Backend (API Express)

Fichier modifié :
- `server/server.js`

### Nouveaux endpoints

- **`GET /profiles/:userId`** *(protégé par token)*
  - Retourne les infos “publiques” du profil :
  - `id`, `name`, `bio`, `avatarUrl`

- **`GET /profiles/:userId/posts`** *(protégé par token)*
  - Retourne la liste des posts de l’utilisateur ciblé
  - Les posts renvoyés contiennent aussi :
    - `author` (id, name)
    - `likeCount`
    - `likedByMe`
    - `comments` (si présents)

> Note : La logique de calcul des likes/commentaires est alignée avec l’existant de `GET /posts`.

## Changements côté Frontend (Vue)

### 1) Nouvelle vue `ProfileView`

Fichier ajouté :
- `src/viewvs/ProfileView.vue`

Cette page :
- lit l’ID depuis l’URL (`/profile/:id`)
- charge le profil via `GET /profiles/:id`
- charge les posts via `GET /profiles/:id/posts`
- permet de liker un post via `POST /posts/:postId/like`
- gère le cas 401 (token invalide/expiré) en renvoyant vers `/login`

### 2) Nouvelle route

Fichier modifié :
- `src/router/index.js`

Route ajoutée :
- `'/profile/:id'` avec `meta: { requiresAuth: true }`

### 3) Améliorations du fil (`HomeView`)

Fichier modifié :
- `src/viewvs/HomeView.vue`

Ajouts principaux :
- Un bouton **“Mon profil”** dans la topbar
- Les noms d’auteur dans le fil deviennent des liens vers ` /profile/{authorId} `
- Stockage de `userId` en `localStorage` après l’appel à `GET /me` (pour construire “Mon profil”)

## Comment tester

### Démarrer l’API

Dans `gshsocial/server` :

```bash
npm run dev
```

L’API doit afficher quelque chose comme :
- `API GSH Social (Express): http://localhost:3001`

### Démarrer le front

Dans `gshsocial` :

```bash
npm run dev
```

### Parcours de test

- Se connecter avec un utilisateur existant (voir `db.json`, ex: `Voltaa91 / 1234`)
- Aller sur **SIO Social**
- Cliquer sur **Mon profil** (ouvre ` /profile/<tonId> `)
- Cliquer sur un **nom d’auteur** dans un post (ouvre le profil correspondant)

## Fichiers impactés (récap)

- **Ajouté**
  - `src/viewvs/ProfileView.vue`
  - `PROFIL_UTILISATEUR.md` (ce fichier)
- **Modifiés**
  - `server/server.js`
  - `src/router/index.js`
  - `src/viewvs/HomeView.vue`

