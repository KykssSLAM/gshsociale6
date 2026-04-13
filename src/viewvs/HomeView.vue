<!-- Page /sio-social : liste des posts + formulaire pour en publier un -->
<template>
  <div v-if="isLoggedIn" class="page">
    <header class="topbar">
      <div class="brand">SIO Social</div>
      <div class="topbar-right">
        <span class="user">{{ userName }}</span>
        <router-link v-if="userId" class="btn-sec" :to="`/profile/${userId}`">Mon profil</router-link>
        <button class="btn-sec" type="button" @click="handleLogout">Déconnexion</button>
      </div>
    </header>

    <main class="main">
      <section class="card">
        <h2 class="card-title">Créer un post</h2>
        <textarea
          class="input"
          v-model="newPost"
          placeholder="Écris un message..."
          rows="3"
        ></textarea>
        <input
          id="post-image-file"
          class="input input-file"
          type="file"
          accept="image/*"
          @change="onPostImageSelected"
        />
        <p class="hint">Ajoute une image depuis ton explorateur (optionnel).</p>
        <button class="btn-main btn-full" type="button" @click="addPost" :disabled="!newPost.trim()">
          Publier
        </button>
      </section>

      <section class="card">
        <h2 class="card-title">Fil</h2>

        <div v-if="posts.length === 0" class="empty">
          Aucune publication pour le moment.
        </div>

        <article v-for="post in posts" :key="post.id" class="post">
          <div class="post-head">
            <div class="avatar">
              <img v-if="post.author?.avatarUrl" :src="post.author.avatarUrl" alt="Avatar" />
              <span v-else>{{ (post.author?.name || 'U').charAt(0).toUpperCase() }}</span>
            </div>
            <div>
              <div class="post-author">
                <router-link class="author-link" :to="`/profile/${post.author?.id}`">
                  {{ post.author?.name || 'Utilisateur' }}
                </router-link>
              </div>
              <div class="post-date">{{ formatDateFr(post.createdAt) }}</div>
            </div>
          </div>

          <p class="post-content">{{ post.content }}</p>

          <img v-if="post.imageUrl" class="post-image" :src="post.imageUrl" alt="Image du post" />

          <button class="btn-like" type="button" @click="toggleLike(post.id)">
            {{ post.likedByMe ? '❤️' : '🤍' }} {{ post.likeCount }}
          </button>


        </article>
      </section>
    </main>
  </div>

  <div v-else class="guest">
    <div class="guest-card">
      <h1 class="guest-title">SIO Social</h1>
      <p class="guest-sub">Connecte-toi pour accéder au fil.</p>
      <div class="guest-actions">
        <router-link class="btn-main" to="/login">Se connecter</router-link>
        <router-link class="btn-sec" to="/register">S'inscrire</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * Page « Fil » (/sio-social) — logique :
 * - Lire l’utilisateur connecté (/me), charger les posts (/posts), enrichir les avatars manquants.
 * - Publier un post (texte + image optionnelle en base64 compressée).
 * - Liker un post ; en cas de 401, déconnexion et retour login.
 */
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth.js'
import { API_BASE } from '@/config.js'
import { authHeaders } from '@/utils/authHeaders.js'
import { formatDateFr } from '@/utils/formatDate.js'
import { fileToCompressedJpeg } from '@/utils/imageCompress.js'

// Navigation programmatique (ex. rediriger vers /login après déconnexion)
const router = useRouter()
// Store Pinia : token, nom, etc. (réactif)
const auth = useAuthStore()
// storeToRefs : garde la réactivité sur userName, userId, isLoggedIn quand on les utilise dans le template
const { userName, userId, isLoggedIn } = storeToRefs(auth)

// Texte du nouveau post + image (data URL JPEG après compression)
const newPost = ref('')
const newImageUrl = ref('')
// Liste des publications renvoyée par l’API
const posts = ref([])
/**
 * Cache local { userId → urlAvatar } : le fil ne renvoie pas toujours l’avatar de chaque auteur,
 * donc on complète par un appel GET /profiles/:id pour ceux qui manquent.
 */
const avatarByUserId = ref({})

// Au premier affichage de la page : charger le fil
onMounted(() => {
  loadFeed()
})

/** Jeton expiré ou invalide : on vide la session et on renvoie vers la page de connexion */
function onUnauthorized() {
  auth.logout()
  router.push('/login')
}

/**
 * Enchaîne : 1) /me pour mettre à jour le profil dans le store + notre propre avatar dans le cache
 *           2) /posts pour la liste
 *           3) fillAuthorAvatars pour les photos d’auteur manquantes
 */
async function loadFeed() {
  if (!auth.token) return

  try {
    const meRes = await fetch(`${API_BASE}/me`, { headers: authHeaders() })
    if (meRes.status === 401) return onUnauthorized()
    if (meRes.ok) {
      const { user } = await meRes.json()
      if (user) {
        auth.patchFromMe(user) // synchronise nom / id / bio côté store
        if (user.id && user.avatarUrl) {
          avatarByUserId.value[String(user.id)] = String(user.avatarUrl)
        }
      }
    }
  } catch {
    // Pas de réseau : on n’abandonne pas, on tente quand même de charger les posts
  }

  const postsRes = await fetch(`${API_BASE}/posts`, { headers: authHeaders() })
  if (postsRes.status === 401) return onUnauthorized()
  if (!postsRes.ok) return

  const data = await postsRes.json()
  posts.value = data?.posts || []
  await fillAuthorAvatars()
}

/**
 * Pour chaque auteur de post sans avatar dans la réponse : une requête profil en parallèle,
 * puis on recolle avatarUrl sur chaque post pour l’affichage.
 */
async function fillAuthorAvatars() {
  const needIds = new Set()
  for (const p of posts.value) {
    const id = String(p?.author?.id || '')
    if (!id || p.author?.avatarUrl || avatarByUserId.value[id]) continue
    needIds.add(id)
  }

  await Promise.all(
    [...needIds].map(async (id) => {
      try {
        const res = await fetch(`${API_BASE}/profiles/${id}`, { headers: authHeaders() })
        if (!res.ok) return
        const json = await res.json()
        avatarByUserId.value[id] = String(json?.user?.avatarUrl || '')
      } catch {
        // profil introuvable ou erreur réseau : on laisse vide
      }
    }),
  )

  posts.value = posts.value.map((p) => {
    const id = String(p?.author?.id || '')
    const url = p?.author?.avatarUrl || avatarByUserId.value[id] || ''
    return { ...p, author: { ...p.author, avatarUrl: url } }
  })
}

/** Fichier choisi dans l’input type=file → image compressée en JPEG (data URL) pour limiter la taille du JSON */
async function onPostImageSelected(event) {
  const file = event?.target?.files?.[0]
  if (!file || !String(file.type || '').startsWith('image/')) return
  try {
    newImageUrl.value = await fileToCompressedJpeg(file, { maxSide: 1080, quality: 0.8 })
  } catch {
    newImageUrl.value = ''
  }
}

/** POST /posts : envoie le texte et éventuellement imageUrl ; ajoute le post en tête de liste si succès */
async function addPost() {
  const content = newPost.value.trim()
  if (!content) return

  const body = { content }
  if (newImageUrl.value.trim()) body.imageUrl = newImageUrl.value.trim()

  const res = await fetch(`${API_BASE}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
  })

  if (res.status === 401) return onUnauthorized()
  if (!res.ok) return

  newPost.value = ''
  newImageUrl.value = ''

  try {
    const json = await res.json()
    if (json?.post) posts.value.unshift(json.post)
  } catch {
    // corps de réponse absent ou invalide
  }
}

/** POST /posts/:id/like : le serveur renvoie liked + likeCount ; on met à jour le post dans le tableau local */
async function toggleLike(postId) {
  const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
    method: 'POST',
    headers: authHeaders(),
  })
  if (res.status === 401) return onUnauthorized()
  if (!res.ok) return

  const json = await res.json()
  const post = posts.value.find((p) => Number(p.id) === Number(postId))
  if (!post) return
  post.likedByMe = !!json?.liked
  post.likeCount = Number(json?.likeCount || 0)
}

function handleLogout() {
  auth.logout()
  router.push('/login')
}
</script>

<style scoped>
/* ── Reset de base ── */
* { box-sizing: border-box; }

/* ── Layout ── */
.page {
  min-height: 100vh;
  background: #F0F9FF;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: #0284C7;
  color: #fff;
  max-width: 640px;
  margin: 20px auto 0;
  border-radius: 14px;
}

.brand {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: .5px;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user { font-weight: 600; font-size: 14px; }

.main {
  max-width: 640px;
  margin: 24px auto;
  padding: 0 16px 40px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ── Carte ── */
.card {
  background: #fff;
  border: 1px solid #BAE6FD;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.card-title {
  font-size: 15px;
  font-weight: 700;
  color: #0F172A;
  margin: 0;
}

/* ── Inputs ── */
.input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #CBD5E1;
  border-radius: 8px;
  font-size: 14px;
  background: #fff;
  resize: vertical;
  font-family: inherit;
}
.input:focus {
  outline: none;
  border-color: #0284C7;
  box-shadow: 0 0 0 2px rgba(2,132,199,.15);
}

.input--sm { flex: 1; min-width: 0; padding: 8px 10px; font-size: 13px; }

/* ── Boutons ── */
.btn-main {
  padding: 10px 16px;
  background: #0284C7;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.btn-main:hover:not(:disabled) { background: #0369A1; }
.btn-main:disabled { opacity: .55; cursor: not-allowed; }
.btn-full { width: 100%; }

.btn-sec {
  padding: 8px 14px;
  background: #fff;
  color: #0284C7;
  border: 1px solid #0284C7;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
}
.btn-sec:hover { background: #EFF6FF; }
.btn-sec:disabled { opacity: .5; cursor: not-allowed; }

/* Bouton like : discret */
.btn-like {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #64748B;
  padding: 0;
  margin-top: 4px;
}
.btn-like:hover { color: #0284C7; }

/* ── Posts ── */
.empty {
  font-size: 14px;
  color: #94A3B8;
  text-align: center;
  padding: 16px 0;
}

.post {
  border-top: 1px solid #E2E8F0;
  padding-top: 14px;
}
.post:first-of-type { border-top: none; padding-top: 0; }

.post-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #0284C7;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
  overflow: hidden;
}
.avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }

.post-author { font-size: 14px; font-weight: 700; color: #0F172A; }
.author-link { color: inherit; text-decoration: none; }
.author-link:hover { text-decoration: underline; }
.post-date { font-size: 12px; color: #94A3B8; }

.post-content {
  font-size: 14px;
  color: #1E293B;
  line-height: 1.6;
  margin: 0 0 6px;
  white-space: pre-wrap;
}

.post-image {
  width: 100%;
  max-height: 240px;
  object-fit: cover;
  border-radius: 8px;
  margin-bottom: 8px;
}

/* ── Commentaires ── */
.comments { margin-top: 10px; }

.hint { font-size: 12px; color: #94A3B8; }
.input-file {
  padding: 8px;
  cursor: pointer;
  border-style: dashed;
}
.input-file::file-selector-button {
  margin-right: 10px;
  border: none;
  border-radius: 8px;
  background: #0284C7;
  color: #fff;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.input-file::file-selector-button:hover { background: #0369A1; }

.comment-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px 0;
}

.comment {
  background: #F8FAFC;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
}

.comment-author { font-weight: 700; color: #0F172A; margin-right: 6px; }
.comment-date { font-size: 11px; color: #94A3B8; }
.comment-body { color: #334155; margin-top: 4px; line-height: 1.5; }

.comment-form {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 8px;
}

/* ── Page non connecté ── */
.guest {
  min-height: 100vh;
  background: #F0F9FF;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.guest-card {
  background: #fff;
  border: 1px solid #BAE6FD;
  border-radius: 12px;
  padding: 36px 28px;
  max-width: 400px;
  width: 100%;
  text-align: center;
}

.guest-title {
  font-size: 22px;
  font-weight: 700;
  color: #0284C7;
  margin: 0 0 8px;
}

.guest-sub {
  font-size: 14px;
  color: #64748B;
  margin: 0 0 20px;
}

.guest-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}
</style>