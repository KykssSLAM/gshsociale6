/**
 * =============================================================================
 * API BACKEND — server/server.js  (Express + JWT + fichier db.json)
 * =============================================================================
 * Points clés :
 *   • Persistance : lecture/écriture de ../db.json (pas de SQL).
 *   • Auth : JWT dans Authorization: Bearer <token>, middleware requireAuth.
 *   • Images profil/posts : souvent data URL base64 → limite JSON express.json.
 * =============================================================================
 */
import express from 'express'
import cors from 'cors'
import jwt from 'jsonwebtoken'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const app = express()
const PORT = process.env.PORT ? Number(process.env.PORT) : 3001
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-a-changer'
const JWT_EXPIRES_IN = '2h'

app.use(cors({ origin: true, credentials: true }))
// 8mb pour accepter les images encodées en JSON (avatarUrl / imageUrl des posts)
app.use(express.json({ limit: '8mb' }))

// --- Chemin vers la base fichier (à la racine du projet, pas dans server/) ---
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_PATH = path.resolve(__dirname, '../db.json')

/** charge db.json — structure { user, posts, likes, comments } */
function readDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8')
    const parsed = JSON.parse(raw)
    if (!parsed.user || !Array.isArray(parsed.user)) parsed.user = []
    if (!parsed.posts || !Array.isArray(parsed.posts)) parsed.posts = []
    if (!parsed.likes || !Array.isArray(parsed.likes)) parsed.likes = []
    if (!parsed.comments || !Array.isArray(parsed.comments)) parsed.comments = []
    return parsed
  } catch {
    return { user: [], posts: [], likes: [], comments: [] }
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 4), 'utf8')
}

function getUserById(db, userId) {
  const id = Number(userId)
  return db.user.find((u) => Number(u.id) === id) || null
}

/** vérifie le JWT, pose req.auth.userId (payload.sub) */
function requireAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Non authentifié (token manquant)' })
  }

  const token = header.slice('Bearer '.length)
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    req.auth = {
      userId: Number(payload.sub),
    }
    return next()
  } catch {
    return res.status(401).json({ message: 'Non authentifié (token invalide)' })
  }
}

function getPostLikeCount(db, postId) {
  const id = Number(postId)
  return db.likes.filter((l) => Number(l.postId) === id).length
}

function toISOorNow(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return new Date().toISOString()
  return d.toISOString()
}

// --- Santé (pas d’auth) ---
app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'gshsocial-api', time: new Date().toISOString() })
})

// inscription — crée un user avec bio/avatarUrl vides
app.post('/register', (req, res) => {
  const { name, email, password } = req.body ?? {}

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Champs requis: name, email, password' })
  }

  const normalizedName = String(name).trim()
  const normalizedEmail = String(email).trim().toLowerCase()

  if (normalizedName.length < 3) {
    return res.status(400).json({ message: 'Le nom doit faire au moins 3 caractères' })
  }
  if (!normalizedEmail.includes('@')) {
    return res.status(400).json({ message: 'Email invalide' })
  }
  if (String(password).length < 4) {
    return res.status(400).json({ message: 'Mot de passe trop court (min 4)' })
  }

  const db = readDb()
  const exists = db.user.find((u) => String(u.name).trim() === normalizedName)
  if (exists) {
    return res.status(409).json({ message: "Ce nom d’utilisateur existe déjà" })
  }

  const id = db.user.length > 0 ? Math.max(...db.user.map((u) => Number(u.id) || 0)) + 1 : 1

  db.user.push({
    id,
    name: normalizedName,
    email: normalizedEmail,
    password: String(password), 
    bio: '',
    avatarUrl: '',
  })

  writeDb(db)

  return res.status(201).json({ ok: true })
})

// connexion — renvoie token JWT + infos user (id, bio, avatarUrl)
app.post('/login', (req, res) => {
  const { name, password } = req.body ?? {}

  if (!name || !password) {
    return res.status(400).json({ message: 'Champs requis: name, password' })
  }

  const normalizedName = String(name).trim()
  const db = readDb()
  const user = db.user.find((u) => String(u.name).trim() === normalizedName)
  if (!user || String(user.password) !== String(password)) {
    return res.status(401).json({ message: 'Identifiants invalides' })
  }

  const token = jwt.sign(
    {
      sub: user.id,
      name: user.name,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN },
  )

  return res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, bio: user.bio || '', avatarUrl: user.avatarUrl || '' },
  })
})

// ---------- Auth & profils (toutes les routes ci-dessous : requireAuth) ----------
app.get('/me', requireAuth, (req, res) => {
  const db = readDb()
  const user = getUserById(db, req.auth.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  return res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      bio: user.bio || '',
      avatarUrl: user.avatarUrl || '',
    },
  })
})

// mise à jour profil connecté (bio, avatarUrl data URL, nom optionnel)
app.patch('/profiles/me', requireAuth, (req, res) => {
  const { name, bio, avatarUrl } = req.body ?? {}
  const db = readDb()
  const user = getUserById(db, req.auth.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  if (typeof name !== 'undefined') {
    const normalizedName = String(name).trim()
    if (normalizedName.length < 3) {
      return res.status(400).json({ message: 'Le nom doit faire au moins 3 caractères' })
    }
    const exists = db.user.some((u) => String(u.name).trim().toLowerCase() === normalizedName.toLowerCase() && Number(u.id) !== Number(user.id))
    if (exists) return res.status(409).json({ message: 'Ce nom d’utilisateur existe déjà' })
    user.name = normalizedName
  }

  if (typeof bio !== 'undefined') user.bio = String(bio)
  if (typeof avatarUrl !== 'undefined') user.avatarUrl = String(avatarUrl)

  writeDb(db)
  return res.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, bio: user.bio || '', avatarUrl: user.avatarUrl || '' },
  })
})

app.get('/profiles/:userId', requireAuth, (req, res) => {
  const db = readDb()
  const user = getUserById(db, req.params.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  return res.json({
    user: {
      id: user.id,
      name: user.name,
      bio: user.bio || '',
      avatarUrl: user.avatarUrl || '',
    },
  })
})

// liste des posts d’un utilisateur (profil) + likes/comments enrichis
app.get('/profiles/:userId/posts', requireAuth, (req, res) => {
  const db = readDb()
  const viewerId = Number(req.auth.userId)
  const profileId = Number(req.params.userId)
  const profileUser = getUserById(db, profileId)
  if (!profileUser) return res.status(404).json({ message: 'Utilisateur introuvable' })

  // agrégation likes / commentaires par postId (même logique que GET /posts)
  const likesByPost = new Map()
  const likedByViewerPost = new Set()
  for (const l of db.likes) {
    const postId = Number(l.postId)
    likesByPost.set(postId, (likesByPost.get(postId) || 0) + 1)
    if (Number(l.userId) === viewerId) likedByViewerPost.add(`${postId}:${viewerId}`)
  }

  const commentsByPost = new Map()
  for (const c of db.comments) {
    const postId = Number(c.postId)
    if (!commentsByPost.has(postId)) commentsByPost.set(postId, [])
    commentsByPost.get(postId).push(c)
  }
  for (const [postId, arr] of commentsByPost.entries()) {
    arr.sort((a, b) => toISOorNow(a.createdAt).localeCompare(toISOorNow(b.createdAt)))
    commentsByPost.set(postId, arr)
  }

  const posts = db.posts
    .filter((p) => Number(p.authorId) === profileId)
    .slice()
    .sort((a, b) => Number(b.id) - Number(a.id))
    .map((p) => {
      const postId = Number(p.id)
      const likeCount = likesByPost.get(postId) || 0
      const likedByMe = likedByViewerPost.has(`${postId}:${viewerId}`)

      return {
        id: p.id,
        content: p.content,
        imageUrl: p.imageUrl || '',
        createdAt: p.createdAt,
        author: { id: profileUser.id, name: profileUser.name, avatarUrl: profileUser.avatarUrl || '' },
        likeCount,
        likedByMe,
        comments: (commentsByPost.get(postId) || []).map((c) => ({
          id: c.id,
          content: c.content,
          createdAt: c.createdAt,
          user: { id: c.userId, name: c.userName || 'Utilisateur' },
        })),
      }
    })

  return res.json({ posts })
})

// ---------- Fil global + CRUD posts + likes + commentaires ----------
app.get('/posts', requireAuth, (req, res) => {
  const db = readDb()
  const userId = Number(req.auth.userId)

  // index likes/comments pour éviter trop de reparcours
  const likesByPost = new Map()
  const likedByUserPost = new Set()
  for (const l of db.likes) {
    const postId = Number(l.postId)
    likesByPost.set(postId, (likesByPost.get(postId) || 0) + 1)
    if (Number(l.userId) === userId) likedByUserPost.add(`${postId}:${userId}`)
  }

  const commentsByPost = new Map()
  for (const c of db.comments) {
    const postId = Number(c.postId)
    if (!commentsByPost.has(postId)) commentsByPost.set(postId, [])
    commentsByPost.get(postId).push(c)
  }
  for (const [postId, arr] of commentsByPost.entries()) {
    arr.sort((a, b) => toISOorNow(a.createdAt).localeCompare(toISOorNow(b.createdAt)))
    commentsByPost.set(postId, arr)
  }

  const posts = db.posts
    .slice()
    .sort((a, b) => Number(b.id) - Number(a.id))
    .map((p) => {
      const author = getUserById(db, p.authorId) || { id: p.authorId, name: 'Utilisateur', email: '', avatarUrl: '' }
      const postId = Number(p.id)
      const likeCount = likesByPost.get(postId) || 0
      const likedByMe = likedByUserPost.has(`${postId}:${userId}`)

      return {
        id: p.id,
        content: p.content,
        imageUrl: p.imageUrl || '',
        createdAt: p.createdAt,
        author: { id: author.id, name: author.name, avatarUrl: author.avatarUrl || '' },
        likeCount,
        likedByMe,
        comments: (commentsByPost.get(postId) || []).map((c) => ({
          id: c.id,
          content: c.content,
          createdAt: c.createdAt,
          user: { id: c.userId, name: c.userName || 'Utilisateur' },
        })),
      }
    })

  return res.json({ posts })
})

// création post — authorId = user du token ; imageUrl optionnel (souvent JPEG base64)
app.post('/posts', requireAuth, (req, res) => {
  const { content, imageUrl } = req.body ?? {}
  const db = readDb()
  const user = getUserById(db, req.auth.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  const text = String(content ?? '').trim()
  if (!text) return res.status(400).json({ message: 'Le champ content est requis' })

  if (process.env.LOG_BODY !== '0') {
    const img =
      typeof imageUrl !== 'undefined' && String(imageUrl).trim() ? String(imageUrl).trim() : ''
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ content: text, imageUrl: img }))
  }

  const nextId = db.posts.length > 0 ? Math.max(...db.posts.map((p) => Number(p.id) || 0)) + 1 : 1
  const post = {
    id: nextId,
    authorId: user.id,
    content: text,
    imageUrl: typeof imageUrl !== 'undefined' && String(imageUrl).trim() ? String(imageUrl).trim() : '',
    createdAt: new Date().toISOString(),
  }
  db.posts.push(post)
  writeDb(db)

  return res.status(201).json({
    post: {
      ...post,
      author: { id: user.id, name: user.name, avatarUrl: user.avatarUrl || '' },
      likeCount: 0,
      likedByMe: false,
      comments: [],
    },
  })
})

app.put('/posts/:postId', requireAuth, (req, res) => {
  const postId = Number(req.params.postId)
  const { content, imageUrl } = req.body ?? {}
  const db = readDb()
  const user = getUserById(db, req.auth.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  const post = db.posts.find((p) => Number(p.id) === postId)
  if (!post) return res.status(404).json({ message: 'Post introuvable' })
  if (Number(post.authorId) !== Number(user.id)) return res.status(403).json({ message: 'Modification non autorisée' })

  if (typeof content !== 'undefined') {
    const text = String(content).trim()
    if (!text) return res.status(400).json({ message: 'Le champ content ne peut pas être vide' })
    post.content = text
  }
  if (typeof imageUrl !== 'undefined') post.imageUrl = String(imageUrl).trim()

  writeDb(db)
  return res.json({ ok: true })
})

app.delete('/posts/:postId', requireAuth, (req, res) => {
  const postId = Number(req.params.postId)
  const db = readDb()
  const user = getUserById(db, req.auth.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  const post = db.posts.find((p) => Number(p.id) === postId)
  if (!post) return res.status(404).json({ message: 'Post introuvable' })
  if (Number(post.authorId) !== Number(user.id)) return res.status(403).json({ message: 'Suppression non autorisée' })

  db.posts = db.posts.filter((p) => Number(p.id) !== postId)
  db.likes = db.likes.filter((l) => Number(l.postId) !== postId)
  db.comments = db.comments.filter((c) => Number(c.postId) !== postId)

  writeDb(db)
  return res.json({ ok: true })
})

// toggle like (si déjà liké → retire le like)
app.post('/posts/:postId/like', requireAuth, (req, res) => {
  const postId = Number(req.params.postId)
  const db = readDb()
  const user = getUserById(db, req.auth.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  const post = db.posts.find((p) => Number(p.id) === postId)
  if (!post) return res.status(404).json({ message: 'Post introuvable' })

  const idx = db.likes.findIndex((l) => Number(l.postId) === postId && Number(l.userId) === Number(user.id))
  const likedBefore = idx !== -1

  if (likedBefore) db.likes.splice(idx, 1)
  else db.likes.push({ postId, userId: user.id })

  writeDb(db)

  const likeCount = getPostLikeCount(db, postId)
  return res.json({ liked: !likedBefore, likeCount })
})

app.post('/posts/:postId/comments', requireAuth, (req, res) => {
  const postId = Number(req.params.postId)
  const { content } = req.body ?? {}
  const text = String(content ?? '').trim()
  if (!text) return res.status(400).json({ message: 'Le champ content est requis' })

  const db = readDb()
  const user = getUserById(db, req.auth.userId)
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

  const post = db.posts.find((p) => Number(p.id) === postId)
  if (!post) return res.status(404).json({ message: 'Post introuvable' })

  const nextId = db.comments.length > 0 ? Math.max(...db.comments.map((c) => Number(c.id) || 0)) + 1 : 1
  const comment = {
    id: nextId,
    postId,
    userId: user.id,
    userName: user.name,
    content: text,
    createdAt: new Date().toISOString(),
  }

  db.comments.push(comment)
  writeDb(db)

  return res.status(201).json({
    comment: {
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt,
      user: { id: user.id, name: user.name },
    },
  })
})

// démarrage — URL affichée en console (souvent http://localhost:3001)
app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API GSH Social (Express): http://localhost:${PORT}`)
})

