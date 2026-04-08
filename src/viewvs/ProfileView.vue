<template>
  <div v-if="isLoggedIn" class="page">
    <header class="topbar">
      <router-link class="brand" to="/sio-social">SIO Social</router-link>
      <div class="topbar-right">
        <router-link v-if="myUserId" class="btn-sec" :to="`/profile/${myUserId}`">Mon profil</router-link>
        <button class="btn-sec" type="button" @click="handleLogout">Déconnexion</button>
      </div>
    </header>

    <main class="main">
      <section class="card">
        <div v-if="loadingProfile" class="empty">Chargement du profil…</div>
        <div v-else-if="errorProfile" class="msg msg--err">{{ errorProfile }}</div>
        <div v-else class="profile">
          <div class="profile-left">
            <div class="avatar-lg">
              <img v-if="profile?.avatarUrl" :src="profile.avatarUrl" alt="Avatar" />
              <span v-else>{{ (profile?.name || 'U').charAt(0).toUpperCase() }}</span>
            </div>
          </div>

          <div class="profile-right">
            <h1 class="profile-name">{{ profile?.name || 'Utilisateur' }}</h1>
            <p class="profile-bio" v-if="profile?.bio">{{ profile.bio }}</p>
            <p class="profile-bio profile-bio--muted" v-else>Aucune bio.</p>
          </div>
        </div>
      </section>

      <section v-if="canEditProfile" class="card">
        <h2 class="card-title">Modifier mon profil</h2>
        <p v-if="editError" class="msg msg--err">{{ editError }}</p>
        <p v-if="editSuccess" class="msg msg--ok">{{ editSuccess }}</p>

        <label class="label" for="avatar-file">Photo de profil</label>
        <input
          id="avatar-file"
          class="input input-file"
          type="file"
          accept="image/*"
          @change="handleAvatarFileChange"
        />
        <p class="hint">Choisis une image depuis ton explorateur (JPG, PNG, WEBP...).</p>

        <label class="label" for="bio">Bio</label>
        <textarea
          id="bio"
          class="input"
          v-model="editBio"
          rows="4"
          maxlength="280"
          placeholder="Parle un peu de toi..."
        ></textarea>

        <button class="btn-main" type="button" :disabled="savingProfile" @click="saveProfile">
          {{ savingProfile ? 'Enregistrement...' : 'Enregistrer les modifications' }}
        </button>
      </section>

      <section class="card">
        <h2 class="card-title">Posts</h2>

        <div v-if="loadingPosts" class="empty">Chargement des posts…</div>
        <div v-else-if="posts.length === 0" class="empty">Aucun post pour le moment.</div>

        <article v-for="post in posts" :key="post.id" class="post">
          <div class="post-head">
            <div class="avatar">{{ (post.author?.name || 'U').charAt(0).toUpperCase() }}</div>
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
      <p class="guest-sub">Connecte-toi pour accéder au profil.</p>
      <div class="guest-actions">
        <router-link class="btn-main" to="/login">Se connecter</router-link>
        <router-link class="btn-sec" to="/register">S'inscrire</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const base = import.meta.env.VITE_API_BASE || 'http://localhost:3001'
const isLoggedIn = computed(() => !!localStorage.getItem('token'))
const myUserId = ref(localStorage.getItem('userId') || '')

const profile = ref(null)
const posts = ref([])
const loadingProfile = ref(false)
const loadingPosts = ref(false)
const errorProfile = ref('')
const editBio = ref('')
const editAvatarUrl = ref('')
const editError = ref('')
const editSuccess = ref('')
const savingProfile = ref(false)
const canEditProfile = computed(() => String(route.params.id || '') === String(myUserId.value || ''))

const getAuthHeaders = () => {
  const token = localStorage.getItem('token')
  if (!token) return {}
  return { Authorization: `Bearer ${token}` }
}

const handleUnauthorized = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('userName')
  localStorage.removeItem('userId')
  router.push('/login')
}

const formatDate = (isoOrString) => {
  if (!isoOrString) return ''
  const d = new Date(isoOrString)
  if (Number.isNaN(d.getTime())) return String(isoOrString)
  return d.toLocaleString('fr-FR')
}

const loadProfileAndPosts = async () => {
  const id = route.params.id
  if (!id) return

  errorProfile.value = ''
  editError.value = ''
  editSuccess.value = ''
  loadingProfile.value = true
  loadingPosts.value = true

  try {
    const res = await fetch(`${base}/profiles/${id}`, { headers: getAuthHeaders() })
    if (res.status === 401) return handleUnauthorized()
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.message || 'Impossible de charger le profil.')
    }
    const data = await res.json()
    profile.value = data?.user || null
    editBio.value = profile.value?.bio || ''
    editAvatarUrl.value = profile.value?.avatarUrl || ''
  } catch (e) {
    errorProfile.value = e?.message || 'Impossible de charger le profil.'
    profile.value = null
  } finally {
    loadingProfile.value = false
  }

  try {
    const res = await fetch(`${base}/profiles/${id}/posts`, { headers: getAuthHeaders() })
    if (res.status === 401) return handleUnauthorized()
    if (!res.ok) {
      posts.value = []
      return
    }
    const data = await res.json()
    posts.value = data?.posts || []
  } catch {
    posts.value = []
  } finally {
    loadingPosts.value = false
  }
}

const saveProfile = async () => {
  editError.value = ''
  editSuccess.value = ''

  const payload = {
    bio: String(editBio.value || ''),
    avatarUrl: String(editAvatarUrl.value || '').trim(),
  }

  savingProfile.value = true
  try {
    const res = await fetch(`${base}/profiles/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(payload),
    })
    if (res.status === 401) return handleUnauthorized()
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.message || 'Impossible de mettre à jour le profil.')
    }
    const data = await res.json()
    profile.value = data?.user || profile.value
    editBio.value = profile.value?.bio || ''
    editAvatarUrl.value = profile.value?.avatarUrl || ''
    editSuccess.value = 'Profil mis à jour.'
  } catch (e) {
    editError.value = e?.message || 'Impossible de mettre à jour le profil.'
  } finally {
    savingProfile.value = false
  }
}

const ensureMyUserId = async () => {
  if (myUserId.value) return
  try {
    const res = await fetch(`${base}/me`, { headers: getAuthHeaders() })
    if (res.status === 401) return handleUnauthorized()
    if (!res.ok) return
    const data = await res.json()
    const id = data?.user?.id
    if (id) {
      myUserId.value = String(id)
      localStorage.setItem('userId', String(id))
    }
  } catch {
    // ignore: l'UI continue de fonctionner en lecture seule
  }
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

const compressImageDataUrl = async (dataUrl, maxSide = 720, quality = 0.78) => {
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

const handleAvatarFileChange = (event) => {
  const file = event?.target?.files?.[0]
  if (!file) return
  if (!String(file.type || '').startsWith('image/')) {
    editError.value = 'Le fichier sélectionné doit être une image.'
    editSuccess.value = ''
    return
  }

  ;(async () => {
    try {
      const sourceDataUrl = await fileToDataUrl(file)
      const compressed = await compressImageDataUrl(sourceDataUrl)
      editAvatarUrl.value = compressed
      editError.value = ''
      editSuccess.value = 'Image prête et optimisée. Clique sur "Enregistrer les modifications".'
    } catch (e) {
      editError.value = e?.message || 'Impossible de traiter le fichier sélectionné.'
      editSuccess.value = ''
    }
  })()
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

const handleLogout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('userName')
  localStorage.removeItem('userId')
  router.push('/login')
}

onMounted(() => {
  myUserId.value = localStorage.getItem('userId') || ''
  void ensureMyUserId()
  void loadProfileAndPosts()
})

watch(
  () => route.params.id,
  () => {
    void loadProfileAndPosts()
  },
)
</script>

<style scoped>
* { box-sizing: border-box; }

.page { min-height: 100vh; background: #F0F9FF; }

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
.brand { font-size: 17px; font-weight: 700; letter-spacing: .5px; color: #fff; text-decoration: none; }
.topbar-right { display: flex; align-items: center; gap: 10px; }

.main {
  max-width: 640px;
  margin: 24px auto;
  padding: 0 16px 40px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card {
  background: #fff;
  border: 1px solid #BAE6FD;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.card-title { font-size: 15px; font-weight: 700; color: #0F172A; margin: 0; }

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
.btn-main:disabled { opacity: .65; cursor: not-allowed; }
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

.empty { font-size: 14px; color: #94A3B8; text-align: center; padding: 10px 0; }
.msg { margin: 0; padding: 10px 14px; border-radius: 10px; font-size: 14px; }
.msg--err { background: #FEE2E2; color: #B91C1C; }
.msg--ok { background: #DCFCE7; color: #166534; }
.label { font-size: 13px; font-weight: 600; color: #334155; }
.hint { margin: 0; font-size: 12px; color: #64748B; }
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

.profile { display: flex; gap: 14px; align-items: center; }
.avatar-lg {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #0284C7;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 22px;
  overflow: hidden;
}
.avatar-lg img { width: 100%; height: 100%; object-fit: cover; display: block; }
.profile-name { margin: 0; font-size: 18px; font-weight: 800; color: #0F172A; }
.profile-bio { margin: 4px 0 0; font-size: 14px; color: #334155; line-height: 1.55; white-space: pre-wrap; }
.profile-bio--muted { color: #94A3B8; }

.post { border-top: 1px solid #E2E8F0; padding-top: 14px; }
.post:first-of-type { border-top: none; padding-top: 0; }
.post-head { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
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
}
.post-author { font-size: 14px; font-weight: 700; color: #0F172A; }
.author-link { color: inherit; text-decoration: none; }
.author-link:hover { text-decoration: underline; }
.post-date { font-size: 12px; color: #94A3B8; }
.post-content { font-size: 14px; color: #1E293B; line-height: 1.6; margin: 0 0 6px; white-space: pre-wrap; }
.post-image { width: 100%; max-height: 240px; object-fit: cover; border-radius: 8px; margin-bottom: 8px; }
.btn-like { background: none; border: none; cursor: pointer; font-size: 14px; color: #64748B; padding: 0; margin-top: 4px; }
.btn-like:hover { color: #0284C7; }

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
.guest-title { font-size: 22px; font-weight: 700; color: #0284C7; margin: 0 0 8px; }
.guest-sub { font-size: 14px; color: #64748B; margin: 0 0 20px; }
.guest-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
</style>

