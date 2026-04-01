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

