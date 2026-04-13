<template>
  <!-- Conteneur global centré sur la page -->
  <div class="auth-page">
    <!-- Carte visuelle contenant tout le formulaire -->
    <div class="auth-card">
      <!-- En-tête : titre + sous-texte -->
      <header class="auth-header">
        <h1 class="auth-title">Connexion</h1>
        <p class="auth-sub">Retrouve ton fil de classe et les annonces du lycée.</p>
      </header>

      <!-- Zone du formulaire de connexion -->
      <div class="auth-form">
        <!-- Champ lié à la variable `name` -->
        <div class="field">
          <label class="label" for="username">Nom d’utilisateur</label>
          <input id="username" class="input" v-model="name" placeholder="Ex: camille.2A" />
        </div>

        <!-- Champ lié à la variable `password` -->
        <div class="field">
          <label class="label" for="password">Mot de passe</label>
          <input id="password" class="input" v-model="password" type="password" placeholder="••••••••" />
        </div>

        <!-- Boutons qui déclenchent les fonctions du script -->
        <div class="auth-actions">
          <button class="btn-main" type="button" @click="handleLogin">Se connecter</button>
          <button class="btn-sec" type="button" @click="handleLogout">Se déconnecter</button>
        </div>

        <!-- Messages affichés uniquement si une valeur existe -->
        <p v-if="successMessage" class="msg msg--ok">{{ successMessage }}</p>
        <p v-if="errorMessage" class="msg msg--err">{{ errorMessage }}</p>

        <!-- Lien vers la page d'inscription -->
        <p class="auth-link">
          Pas encore de compte ? <router-link to="/register">S’inscrire</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
/** Page /login : API Express + enregistrement de la session dans le store Pinia (annexe SIO2) */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { API_BASE } from '@/config.js'

// Initialisation du routeur pour rediriger après connexion
const router = useRouter()
// Store Pinia qui gère l'état d'authentification
const auth = useAuthStore()
// Données saisies dans les inputs via v-model
const name = ref('')
const password = ref('')
// Messages d'état affichés dans l'interface
const successMessage = ref('')
const errorMessage = ref('')

// Fonction appelée au clic sur "Se connecter"
const handleLogin = async () => {
  // Réinitialise les messages avant une nouvelle tentative
  errorMessage.value = ''
  successMessage.value = ''
  try {
    // Envoi des identifiants à l'API backend
    const response = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.value, password: password.value }),
    })
    // Si l'API renvoie une erreur HTTP, on récupère le message backend
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.message || 'Erreur de connexion')
    }
    // Récupère les données de session puis les enregistre dans Pinia
    const data = await response.json()
    auth.login({ token: data.token, user: data.user })
    // Feedback utilisateur puis redirection différée
    successMessage.value = 'Connexion réussie !'
    setTimeout(() => router.push('/sio-social'), 1000)
  } catch (err) {
    // Gestion des erreurs réseau ou API
    errorMessage.value = err?.message || 'Serveur injoignable.'
  }
}

// Déconnexion locale (suppression de la session côté front)
const handleLogout = () => {
  auth.logout()
  successMessage.value = 'Vous êtes déconnecté.'
  errorMessage.value = ''
}
</script>

<style scoped>
/* Mise en page générale : centre la carte au milieu */
.auth-page {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
}
/* Carte blanche avec bordure et ombre pour le focus visuel */
.auth-card {
  width: 100%;
  max-width: 440px;
  background: #FFFFFF;
  border: 2px solid #0284C7;
  border-radius: 20px;
  padding: 40px;
  box-shadow: 0 8px 30px rgba(2, 132, 199, 0.15);
}
.auth-header { margin-bottom: 28px; }
.auth-title {
  font-family: 'Sora', sans-serif;
  font-size: 28px;
  font-weight: 800;
  color: #0F172A;
  margin: 0 0 8px;
}
.auth-sub { font-size: 16px; color: #64748B; margin: 0; line-height: 1.5; }
.auth-form { display: flex; flex-direction: column; gap: 20px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.label { font-size: 14px; font-weight: 600; color: #1E293B; }
.input {
  padding: 14px 18px;
  border: 1px solid #CBD5E1;
  border-radius: 10px;
  font-size: 16px;
  font-family: 'DM Sans', sans-serif;
  background: #FFFFFF;
  transition: 0.2s;
}
.input:focus {
  outline: none;
  border-color: #0284C7;
  box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15);
}
.input::placeholder { color: #94a3b8; }
.auth-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; }
.btn-main {
  padding: 14px 28px;
  background: #0284C7;
  color: #FFFFFF;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 700;
  font-family: 'Sora', sans-serif;
  cursor: pointer;
  transition: 0.2s;
  box-shadow: 0 4px 14px rgba(2, 132, 199, 0.4);
}
.btn-main:hover { background: #0369A1; }
.btn-sec {
  padding: 14px 24px;
  background: #FFFFFF;
  color: #1E293B;
  border: 1px solid #CBD5E1;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  font-family: 'Sora', sans-serif;
  cursor: pointer;
  transition: 0.2s;
}
.btn-sec:hover { border-color: #0EA5E9; color: #0369A1; }
.msg { margin: 0; padding: 10px 14px; border-radius: 10px; font-size: 14px; }
.msg--ok { background: #DCFCE7; color: #15803D; }
.msg--err { background: #FEE2E2; color: #B91C1C; }
.auth-link { text-align: center; margin: 8px 0 0; font-size: 15px; color: #64748B; }
.auth-link a { color: #0284C7; font-weight: 600; text-decoration: none; }
.auth-link a:hover { text-decoration: underline; }
</style>
