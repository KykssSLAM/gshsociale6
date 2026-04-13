<!--
  Page route /profile/:id :
  - Si connecté : bandeau + fiche profil + (optionnel) édition + liste des posts.
  - Sinon : écran invité avec liens login / register.
-->
<template>
  <!-- Vue « membre connecté » : tout le contenu métier -->
  <div v-if="isLoggedIn" class="page">
    <!-- En-tête fixe visuelle : retour fil + profil perso + déconnexion -->
    <header class="topbar">
      <!-- Lien vers le fil social principal -->
      <router-link class="brand" to="/sio-social">SIO Social</router-link>
      <div class="topbar-right">
        <!-- Affiché seulement si le store connaît déjà notre userId -->
        <router-link v-if="userId" class="btn-sec" :to="`/profile/${userId}`">Mon profil</router-link>
        <!-- Vide la session Pinia et renvoie vers /login -->
        <button class="btn-sec" type="button" @click="handleLogout">Déconnexion</button>
      </div>
    </header>

    <!-- Colonne centrale limitée en largeur (640px) -->
    <main class="main">
      <!-- Bloc 1 : avatar, nom, bio (données GET /profiles/:id) -->
      <section class="card">
        <!-- État chargement API profil -->
        <div v-if="loadingProfile" class="empty">Chargement du profil…</div>
        <!-- Erreur réseau ou 404 profil -->
        <div v-else-if="errorProfile" class="msg msg--err">{{ errorProfile }}</div>
        <!-- Contenu une fois profile rempli -->
        <div v-else class="profile">
          <div class="profile-left">
            <!-- Cercle : image si avatarUrl, sinon initiale du nom -->
            <div class="avatar-lg">
              <img v-if="profile?.avatarUrl" :src="profile.avatarUrl" alt="Avatar" />
              <span v-else>{{ (profile?.name || 'U').charAt(0).toUpperCase() }}</span>
            </div>
          </div>

          <div class="profile-right">
            <h1 class="profile-name">{{ profile?.name || 'Utilisateur' }}</h1>
            <!-- Bio réelle ou placeholder gris -->
            <p class="profile-bio" v-if="profile?.bio">{{ profile.bio }}</p>
            <p class="profile-bio profile-bio--muted" v-else>Aucune bio.</p>
          </div>
        </div>
      </section>

      <!-- Bloc 2 : visible uniquement si l’URL = ton propre id (computed isMyProfile) -->
      <section v-if="isMyProfile" class="card">
        <h2 class="card-title">Modifier mon profil</h2>
        <p v-if="editError" class="msg msg--err">{{ editError }}</p>
        <p v-if="editSuccess" class="msg msg--ok">{{ editSuccess }}</p>

        <label class="label" for="avatar-file">Photo de profil</label>
        <!-- @change déclenche compression → data URL stockée dans editAvatarUrl -->
        <input
          id="avatar-file"
          class="input input-file"
          type="file"
          accept="image/*"
          @change="onAvatarFileSelected"
        />
        <p class="hint">Choisis une image depuis ton explorateur (JPG, PNG, WEBP...).</p>

        <label class="label" for="bio">Bio</label>
        <!-- v-model bidirectionnel avec editBio ; maxlength côté UI -->
        <textarea
          id="bio"
          class="input"
          v-model="editBio"
          rows="4"
          maxlength="280"
          placeholder="Parle un peu de toi..."
        ></textarea>

        <!-- :disabled évite les double-clics pendant PATCH /profiles/me -->
        <button class="btn-main" type="button" :disabled="savingProfile" @click="saveProfile">
          {{ savingProfile ? 'Enregistrement...' : 'Enregistrer les modifications' }}
        </button>
      </section>

      <!-- Bloc 3 : posts de l’utilisateur dont l’id est dans la route -->
      <section class="card">
        <h2 class="card-title">Posts</h2>

        <div v-if="loadingPosts" class="empty">Chargement des posts…</div>
        <div v-else-if="posts.length === 0" class="empty">Aucun post pour le moment.</div>

        <!-- Une <article> par élément du tableau posts -->
        <article v-for="post in posts" :key="post.id" class="post">
          <div class="post-head">
            <!-- Initiale de l’auteur (ici = profil affiché) -->
            <div class="avatar">{{ (post.author?.name || 'U').charAt(0).toUpperCase() }}</div>
            <div>
              <div class="post-author">
                <!-- Clic → profil de l’auteur -->
                <router-link class="author-link" :to="`/profile/${post.author?.id}`">
                  {{ post.author?.name || 'Utilisateur' }}
                </router-link>
              </div>
              <!-- Date formatée en français -->
              <div class="post-date">{{ formatDateFr(post.createdAt) }}</div>
            </div>
          </div>

          <p class="post-content">{{ post.content }}</p>
          <!-- Image optionnelle (data URL ou URL) -->
          <img v-if="post.imageUrl" class="post-image" :src="post.imageUrl" alt="Image du post" />

          <!-- POST /posts/:id/like : met à jour likedByMe et likeCount en local -->
          <button class="btn-like" type="button" @click="toggleLike(post.id)">
            {{ post.likedByMe ? '❤️' : '🤍' }} {{ post.likeCount }}
          </button>
        </article>
      </section>
    </main>
  </div>

  <!-- Vue « invité » : isLoggedIn === false dans le store -->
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
/**
 * Page profil /profile/:id — logique :
 * - Afficher les infos publiques + les posts de cet utilisateur.
 * - Si l’URL correspond à « mon » id (userId du store), afficher le formulaire d’édition (PATCH /profiles/me).
 * - Au chargement, si le store n’a pas encore userId (ex. rechargement de page), on le récupère via GET /me.
 */
// computed : dérivé réactif ; onMounted / watch : cycle de vie et route
import { computed, onMounted, ref, watch } from 'vue'
// Accès à la route courante et navigation programmatique
import { useRoute, useRouter } from 'vue-router'
// Extrait des refs réactives depuis le store sans perdre la réactivité
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth.js'
import { API_BASE } from '@/config.js'
// Ajoute Authorization: Bearer … si un token est en mémoire
import { authHeaders } from '@/utils/authHeaders.js'
import { formatDateFr } from '@/utils/formatDate.js'
// Réduit la taille de l’image avant envoi en base64 dans le JSON
import { fileToCompressedJpeg } from '@/utils/imageCompress.js'

// route.params.id = identifiant du profil affiché dans l’URL
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
// userId et isLoggedIn restent synchronisés avec le store
const { userId, isLoggedIn } = storeToRefs(auth)

// Objet utilisateur renvoyé par l’API (null tant que pas chargé ou en erreur)
const profile = ref(null)
// Tableau des posts de cet utilisateur
const posts = ref([])
const loadingProfile = ref(false)
const loadingPosts = ref(false)
const errorProfile = ref('')
// Valeurs du formulaire d’édition (bio + avatar en data URL)
const editBio = ref('')
const editAvatarUrl = ref('')
const editError = ref('')
const editSuccess = ref('')
const savingProfile = ref(false)

// Comparaison en string pour éviter number vs string entre URL et store
const isMyProfile = computed(() => String(route.params.id || '') === String(userId.value || ''))

// 401 : token expiré ou invalide → on nettoie et on redirige
function onUnauthorized() {
  auth.logout()
  router.push('/login')
}

/**
 * Deux appels séquentiels : 1) détail profil 2) liste des posts de ce profil.
 * Les erreurs profil sont affichées ; pour les posts on vide silencieusement en cas d’échec.
 */
async function loadProfileAndPosts() {
  const id = route.params.id
  if (!id) return

  // Réinitialise les messages avant un nouveau chargement
  errorProfile.value = ''
  editError.value = ''
  editSuccess.value = ''
  loadingProfile.value = true
  loadingPosts.value = true

  try {
    // Étape A : métadonnées utilisateur
    const res = await fetch(`${API_BASE}/profiles/${id}`, { headers: authHeaders() })
    if (res.status === 401) return onUnauthorized()
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.message || 'Impossible de charger le profil.')
    }
    const json = await res.json()
    profile.value = json?.user || null
    // Pré-remplit le formulaire d’édition si on est sur notre profil
    editBio.value = profile.value?.bio || ''
    editAvatarUrl.value = profile.value?.avatarUrl || ''
  } catch (e) {
    errorProfile.value = e?.message || 'Impossible de charger le profil.'
    profile.value = null
  } finally {
    loadingProfile.value = false
  }

  try {
    // Étape B : fil des posts (indépendant ; en échec on affiche liste vide)
    const res = await fetch(`${API_BASE}/profiles/${id}/posts`, { headers: authHeaders() })
    if (res.status === 401) return onUnauthorized()
    if (!res.ok) {
      posts.value = []
      return
    }
    const json = await res.json()
    posts.value = json?.posts || []
  } catch {
    posts.value = []
  } finally {
    loadingPosts.value = false
  }
}

/** Enregistre bio + avatar (data URL) sur « mon » profil côté serveur, puis met à jour le store pour le reste de l’app */
async function saveProfile() {
  editError.value = ''
  editSuccess.value = ''
  savingProfile.value = true
  try {
    // « me » = profil du porteur du JWT, pas besoin d’id dans l’URL
    const res = await fetch(`${API_BASE}/profiles/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        bio: String(editBio.value || ''),
        avatarUrl: String(editAvatarUrl.value || '').trim(),
      }),
    })
    if (res.status === 401) return onUnauthorized()
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.message || 'Impossible de mettre à jour le profil.')
    }
    const json = await res.json()
    profile.value = json?.user || profile.value
    // Met à jour nom / avatar dans le store pour le bandeau et les autres vues
    if (json?.user) auth.patchFromMe(json.user)
    editBio.value = profile.value?.bio || ''
    editAvatarUrl.value = profile.value?.avatarUrl || ''
    editSuccess.value = 'Profil mis à jour.'
  } catch (e) {
    editError.value = e?.message || 'Impossible de mettre à jour le profil.'
  } finally {
    savingProfile.value = false
  }
}

/** Après F5, le store peut ne pas avoir userId : /me le remplit pour que isMyProfile fonctionne */
async function ensureMyUserId() {
  if (userId.value) return
  try {
    const res = await fetch(`${API_BASE}/me`, { headers: authHeaders() })
    if (res.status === 401) return onUnauthorized()
    if (!res.ok) return
    const json = await res.json()
    if (json?.user) auth.patchFromMe(json.user)
  } catch {
    // Sans id local, isMyProfile reste false mais le profil /profiles/:id peut s’afficher
  }
}

/** Fichier image → JPEG compressé en data URL ; l’enregistrement serveur se fait au clic sur « Enregistrer » */
async function onAvatarFileSelected(event) {
  // Premier fichier sélectionné dans l’input type="file"
  const file = event?.target?.files?.[0]
  if (!file) return
  if (!String(file.type || '').startsWith('image/')) {
    editError.value = 'Choisis une image (JPG, PNG…).'
    editSuccess.value = ''
    return
  }
  try {
    // data URL JPEG ; l’API la stocke telle quelle (souvent en base)
    editAvatarUrl.value = await fileToCompressedJpeg(file, { maxSide: 720, quality: 0.78 })
    editError.value = ''
    editSuccess.value = 'Image prête — clique sur Enregistrer.'
  } catch (e) {
    editError.value = e?.message || 'Fichier invalide.'
    editSuccess.value = ''
  }
}

/** Même principe que sur le fil : like/unlike et mise à jour locale du compteur */
async function toggleLike(postId) {
  const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
    method: 'POST',
    headers: authHeaders(),
  })
  if (res.status === 401) return onUnauthorized()
  if (!res.ok) return
  const json = await res.json()
  // Mise à jour optimiste du post concerné dans le tableau
  const post = posts.value.find((p) => Number(p.id) === Number(postId))
  if (!post) return
  post.likedByMe = !!json?.liked
  post.likeCount = Number(json?.likeCount || 0)
}

function handleLogout() {
  auth.logout()
  router.push('/login')
}

onMounted(() => {
  // Ordre : d’abord réhydrater userId si F5, puis charger la page
  ensureMyUserId()
  loadProfileAndPosts()
})

watch(
  () => route.params.id,
  () => {
    loadProfileAndPosts()
  },
)
</script>

<style scoped>
* { box-sizing: border-box; }

/* Fond page profil (connecté) */
.page { min-height: 100vh; background: #F0F9FF; }

/* Bandeau bleu arrondi, centré comme le contenu */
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
/* Lien « SIO Social » : pas de soulignement par défaut */
.brand { font-size: 17px; font-weight: 700; letter-spacing: .5px; color: #fff; text-decoration: none; }
.topbar-right { display: flex; align-items: center; gap: 10px; }

/* Colonne des cartes avec espacement vertical */
.main {
  max-width: 640px;
  margin: 24px auto;
  padding: 0 16px 40px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Carte blanche commune (profil, édition, posts) */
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

/* Bouton primaire (enregistrer) */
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
/* Boutons contour (déconnexion, mon profil, invité) */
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

/* Ligne avatar + texte */
.profile { display: flex; gap: 14px; align-items: center; }
/* Grand cercle : photo ou lettre */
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

/* Séparateur entre posts dans la même carte */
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

/* Plein écran si non connecté */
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

