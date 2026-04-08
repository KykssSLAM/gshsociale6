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
          @change="handlePostImageFileChange"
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
              <div class="post-date">{{ formatDate(post.createdAt) }}</div>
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
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const base = import.meta.env.VITE_API_BASE || 'http://localhost:3001'
const userName = ref('')
const userId = ref('')
const newPost = ref('')
const newImageUrl = ref('')
const posts = ref([])
const commentDraft = ref({})
const authorAvatarMap = ref({})
const isLoggedIn = computed(() => !!localStorage.getItem('token'))

onMounted(() => {
  userName.value = localStorage.getItem('userName') || ''
  userId.value = localStorage.getItem('userId') || ''
  void refresh()
})

const getAuthHeaders = () => {
  const token = localStorage.getItem('token')
  if (!token) return {}
  return { Authorization: `Bearer ${token}` }
}

const formatDate = (isoOrString) => {
  if (!isoOrString) return ''
  const d = new Date(isoOrString)
  if (Number.isNaN(d.getTime())) return String(isoOrString)
  return d.toLocaleString('fr-FR')
}

const handleUnauthorized = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('userName')
  router.push('/login')
}

const refresh = async () => {
  const token = localStorage.getItem('token')
  if (!token) return

  try {
    const meRes = await fetch(`${base}/me`, { headers: getAuthHeaders() })
    if (meRes.status === 401) return handleUnauthorized()
    if (meRes.ok) {
      const meData = await meRes.json()
      userName.value = meData?.user?.name || userName.value
      if (meData?.user?.name) localStorage.setItem('userName', meData.user.name)
      if (meData?.user?.id) {
        userId.value = String(meData.user.id)
        localStorage.setItem('userId', String(meData.user.id))
      }
      if (meData?.user?.id && meData?.user?.avatarUrl) {
        authorAvatarMap.value[String(meData.user.id)] = String(meData.user.avatarUrl)
      }
    }
  } catch { /* ignore */ }

  const postsRes = await fetch(`${base}/posts`, { headers: getAuthHeaders() })
  if (postsRes.status === 401) return handleUnauthorized()
  if (!postsRes.ok) return

  const postsData = await postsRes.json()
  posts.value = postsData?.posts || []
  await hydrateMissingAuthorAvatars()
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug('[SIO Social] Fil chargé —', posts.value.length, 'publication(s)')
  }
}

const hydrateMissingAuthorAvatars = async () => {
  const idsToFetch = Array.from(
    new Set(
      posts.value
        .map((p) => String(p?.author?.id || ''))
        .filter((id) => id && !authorAvatarMap.value[id]),
    ),
  )
  if (idsToFetch.length === 0) {
    posts.value = posts.value.map((p) => ({
      ...p,
      author: { ...p.author, avatarUrl: p?.author?.avatarUrl || authorAvatarMap.value[String(p?.author?.id || '')] || '' },
    }))
    return
  }

  await Promise.all(
    idsToFetch.map(async (id) => {
      try {
        const res = await fetch(`${base}/profiles/${id}`, { headers: getAuthHeaders() })
        if (!res.ok) return
        const data = await res.json()
        authorAvatarMap.value[id] = String(data?.user?.avatarUrl || '')
      } catch {
        // ignore
      }
    }),
  )

  posts.value = posts.value.map((p) => ({
    ...p,
    author: { ...p.author, avatarUrl: p?.author?.avatarUrl || authorAvatarMap.value[String(p?.author?.id || '')] || '' },
  }))
}

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Impossible de lire le fichier sélectionné.'))
    reader.readAsDataURL(file)
  })

const loadImageElement = (dataUrl) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Image invalide.'))
    img.src = dataUrl
  })

const compressImageDataUrl = async (dataUrl, maxSide = 1080, quality = 0.8) => {
  const img = await loadImageElement(dataUrl)
  const ratio = Math.min(1, maxSide / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * ratio))
  const height = Math.max(1, Math.round(img.height * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', quality)
}

const handlePostImageFileChange = (event) => {
  const file = event?.target?.files?.[0]
  if (!file) return
  if (!String(file.type || '').startsWith('image/')) return

  ;(async () => {
    try {
      const sourceDataUrl = await fileToDataUrl(file)
      newImageUrl.value = await compressImageDataUrl(sourceDataUrl)
    } catch {
      newImageUrl.value = ''
    }
  })()
}

const addPost = async () => {
  const content = newPost.value.trim()
  if (!content) return

  const payload = { content }
  if (newImageUrl.value.trim()) payload.imageUrl = newImageUrl.value.trim()

  const res = await fetch(`${base}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  })

  if (res.status === 401) return handleUnauthorized()
  if (!res.ok) return

  newPost.value = ''
  newImageUrl.value = ''

  try {
    const data = await res.json()
    if (data?.post) {
      posts.value.unshift(data.post)
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.debug('[SIO Social] Post publié —', String(data.post.content).slice(0, 120))
      }
    }
  } catch { /* fallback */ }

  commentDraft.value = {}
}

const toggleLike = async (postId) => {
  const res = await fetch(`${base}/posts/${postId}/like`, {
    method: 'POST',
    headers: getAuthHeaders(),
  })
  if (res.status === 401) return handleUnauthorized()
  if (!res.ok) return

  const data = await res.json()
  const post = posts.value.find((p) => Number(p.id) === Number(postId))
  if (!post) return
  post.likedByMe = !!data?.liked
  post.likeCount = Number(data?.likeCount || 0)
}

const addComment = async (postId) => {
  const draft = String(commentDraft.value?.[postId] ?? '').trim()
  if (!draft) return

  const res = await fetch(`${base}/posts/${postId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ content: draft }),
  })
  if (res.status === 401) return handleUnauthorized()
  if (!res.ok) return

  const data = await res.json()
  const post = posts.value.find((p) => Number(p.id) === Number(postId))
  if (!post) return
  if (!post.comments) post.comments = []
  post.comments.push(data?.comment)
  commentDraft.value[postId] = ''
}

const handleLogout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('userName')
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