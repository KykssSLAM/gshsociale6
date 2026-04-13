<template>
  <div class="auth-page">
    <div class="auth-card">
      <header class="auth-header">
        <h1 class="auth-title">Inscription</h1>
        <p class="auth-sub">Crée ton compte pour accéder au fil, aux annonces et aux groupes de classe.</p>
      </header>

      <form class="auth-form" @submit.prevent="handleRegister">
        <div class="field">
          <label class="label" for="name">Nom</label>
          <input v-model="name" class="input" type="text" id="name" placeholder="Ex: Alex Dupont" required />
        </div>

        <div class="field">
          <label class="label" for="email">Email</label>
          <input v-model="email" class="input" type="email" id="email" placeholder="prenom.nom@exemple.fr" required />
        </div>

        <div class="field">
          <label class="label" for="password">Mot de passe</label>
          <input v-model="password" class="input" type="password" id="password" placeholder="••••••••" required />
        </div>

        <div class="field">
          <label class="label" for="confirmPassword">Confirmer le mot de passe</label>
          <input v-model="confirmPassword" class="input" type="password" id="confirmPassword" placeholder="••••••••" required />
        </div>

        <button type="submit" class="btn-main btn-full">S’inscrire</button>
      </form>

      <p v-if="errorMessage" class="msg msg--err">{{ errorMessage }}</p>
      <p v-if="successMessage" class="msg msg--ok">{{ successMessage }}</p>

      <p class="auth-link">
        Déjà un compte ? <router-link to="/login">Se connecter</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
/**
 * Page /register — inscription.
 * Envoie nom + email + mot de passe au backend (POST /register).
 * Pas de JWT ici : après succès, l’utilisateur va en général sur /login pour se connecter.
 */
import { ref } from 'vue'
import { API_BASE } from '@/config.js'

// Champs du formulaire (v-model dans le template)
const name = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
// Messages affichés sous le formulaire
const errorMessage = ref('')
const successMessage = ref('')

const handleRegister = async () => {
  // Vérification côté client avant tout appel réseau
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Le mot de passe ne correspond pas'
    return
  }
  try {
    // Corps JSON identique à ce qu’attend Express sur la route /register
    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.value, email: email.value, password: password.value }),
    })
    const data = await res.json()
    if (res.ok) {
      successMessage.value = 'Inscription réussie !'
      errorMessage.value = ''
    } else {
      // ex. nom déjà pris : le serveur renvoie { message: "..." }
      errorMessage.value = data.message || 'Erreur lors de l’inscription'
      successMessage.value = ''
    }
  } catch (err) {
    // fetch lève une erreur si pas de réseau, CORS, etc.
    errorMessage.value = 'Serveur injoignable. Vérifie que ton API tourne et que l’URL est correcte.'
    successMessage.value = ''
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
}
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
  margin-top: 8px;
}
.btn-main:hover { background: #0369A1; }
.btn-full { width: 100%; }
.msg { margin: 16px 0 0; padding: 10px 14px; border-radius: 10px; font-size: 14px; }
.msg--ok { background: #DCFCE7; color: #15803D; }
.msg--err { background: #FEE2E2; color: #B91C1C; }
.auth-link { text-align: center; margin: 20px 0 0; font-size: 15px; color: #64748B; }
.auth-link a { color: #0284C7; font-weight: 600; text-decoration: none; }
.auth-link a:hover { text-decoration: underline; }
</style>
