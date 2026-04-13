<template>
  <!-- Page pleine hauteur : centre la carte d’inscription -->
  <div class="auth-page">
    <!-- Carte blanche avec bordure (même style que login) -->
    <div class="auth-card">
      <!-- Titre + texte d’accroche -->
      <header class="auth-header">
        <h1 class="auth-title">Inscription</h1>
        <p class="auth-sub">Crée ton compte pour accéder au fil, aux annonces et aux groupes de classe.</p>
      </header>

      <!-- @submit.prevent = envoi du formulaire sans rechargement de page ; appelle handleRegister -->
      <form class="auth-form" @submit.prevent="handleRegister">
        <!-- Nom affiché sur le profil / utilisé côté API -->
        <div class="field">
          <label class="label" for="name">Nom</label>
          <input v-model="name" class="input" type="text" id="name" placeholder="Ex: Alex Dupont" required />
        </div>

        <!-- Email : type="email" valide le format dans le navigateur -->
        <div class="field">
          <label class="label" for="email">Email</label>
          <input v-model="email" class="input" type="email" id="email" placeholder="prenom.nom@exemple.fr" required />
        </div>

        <!-- Mot de passe envoyé au serveur (ne pas afficher en clair) -->
        <div class="field">
          <label class="label" for="password">Mot de passe</label>
          <input v-model="password" class="input" type="password" id="password" placeholder="••••••••" required />
        </div>

        <!-- Vérification côté client dans handleRegister avant POST -->
        <div class="field">
          <label class="label" for="confirmPassword">Confirmer le mot de passe</label>
          <input v-model="confirmPassword" class="input" type="password" id="confirmPassword" placeholder="••••••••" required />
        </div>

        <!-- type="submit" déclenche l’événement submit du <form> -->
        <button type="submit" class="btn-main btn-full">S’inscrire</button>
      </form>

      <!-- Affichage conditionnel des retours utilisateur -->
      <p v-if="errorMessage" class="msg msg--err">{{ errorMessage }}</p>
      <p v-if="successMessage" class="msg msg--ok">{{ successMessage }}</p>

      <!-- Lien vers la page de connexion -->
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
// ref : état réactif modifié par les inputs (v-model) et par handleRegister
import { ref } from 'vue'
// URL de base de l’API (voir src/config.js)
import { API_BASE } from '@/config.js'

// Nom saisi par l’utilisateur
const name = ref('')
// Adresse email
const email = ref('')
// Mot de passe (premier champ)
const password = ref('')
// Confirmation (comparée à password avant envoi)
const confirmPassword = ref('')
// Message d’erreur (rouge sous le formulaire)
const errorMessage = ref('')
// Message de succès (vert)
const successMessage = ref('')

const handleRegister = async () => {
  // Empêche l’appel API si les deux mots de passe diffèrent
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Le mot de passe ne correspond pas'
    return
  }
  try {
    // POST /register : le serveur crée l’utilisateur (sans JWT ici)
    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.value, email: email.value, password: password.value }),
    })
    // Corps de la réponse (succès ou erreur métier)
    const data = await res.json()
    if (res.ok) {
      successMessage.value = 'Inscription réussie !'
      errorMessage.value = ''
    } else {
      errorMessage.value = data.message || 'Erreur lors de l’inscription'
      successMessage.value = ''
    }
  } catch {
    // Erreur réseau / CORS / serveur arrêté
    errorMessage.value = 'Serveur injoignable. Vérifie que ton API tourne et que l’URL est correcte.'
    successMessage.value = ''
  }
}
</script>

<style scoped>
/* Zone pleine page : centre verticalement et horizontalement la carte */
.auth-page {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
}
/* Conteneur du formulaire : largeur max + ombre */
.auth-card {
  width: 100%;
  max-width: 440px;
  background: #FFFFFF;
  border: 2px solid #0284C7;
  border-radius: 20px;
  padding: 40px;
  box-shadow: 0 8px 30px rgba(2, 132, 199, 0.15);
}
/* Espacement sous le titre */
.auth-header { margin-bottom: 28px; }
/* Titre principal (police Sora) */
.auth-title {
  font-family: 'Sora', sans-serif;
  font-size: 28px;
  font-weight: 800;
  color: #0F172A;
  margin: 0 0 8px;
}
/* Sous-titre gris */
.auth-sub { font-size: 16px; color: #64748B; margin: 0; line-height: 1.5; }
/* Colonne de champs espacés */
.auth-form { display: flex; flex-direction: column; gap: 20px; }
/* Un label + un input par ligne */
.field { display: flex; flex-direction: column; gap: 6px; }
.label { font-size: 14px; font-weight: 600; color: #1E293B; }
/* Champs texte : bordure + focus bleu */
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
/* Bouton principal pleine largeur sous les champs */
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
/* Étire le bouton sur toute la largeur de la carte */
.btn-full { width: 100%; }
/* Bandeaux de message sous le formulaire */
.msg { margin: 16px 0 0; padding: 10px 14px; border-radius: 10px; font-size: 14px; }
.msg--ok { background: #DCFCE7; color: #15803D; }
.msg--err { background: #FEE2E2; color: #B91C1C; }
/* Lien vers login centré */
.auth-link { text-align: center; margin: 20px 0 0; font-size: 15px; color: #64748B; }
.auth-link a { color: #0284C7; font-weight: 600; text-decoration: none; }
.auth-link a:hover { text-decoration: underline; }
</style>
