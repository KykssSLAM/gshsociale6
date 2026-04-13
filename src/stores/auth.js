/**
 * Store Pinia « auth » : état de connexion partagé entre les vues.
 * Le JWT est stocké ici (et dans localStorage via VueUse) ; la vérification crypto se fait côté serveur.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useLocalStorage } from '@vueuse/core'

export const useAuthStore = defineStore('auth', () => {
  // Jeton JWT (chaîne) : synchronisé avec la clé localStorage « token » (persistance au refresh).
  const token = useLocalStorage('token', '')
  // Nom affiché sauvegardé pour réaffichage rapide sans recharger /me.
  const userName = useLocalStorage('userName', '')
  // Identifiant utilisateur en chaîne (cohérent avec l’API).
  const userId = useLocalStorage('userId', '')
  // Objet utilisateur riche (profil en mémoire) ; non persisté en localStorage ici.
  const user = ref(null)

  // Dérivé : connecté si la chaîne token est non vide (le serveur peut encore refuser si expiré).
  const isLoggedIn = computed(() => Boolean(token.value))
  // Nom à afficher : priorité à user en mémoire, sinon localStorage, sinon libellé invité.
  const username = computed(() => user.value?.name || userName.value || 'Invité')

  /** Enregistre token + infos utilisateur après login ou restauration de session. */
  function setSession(payload) {
    token.value = payload.token
    const u = payload.user
    if (u) {
      if (u.name) userName.value = u.name
      if (u.id != null) userId.value = String(u.id)
      user.value = u
    }
  }

  /** Alias sémantique : appelé après POST /login quand l’API renvoie { token, user }. */
  function login(payload) {
    setSession(payload)
  }

  /** Met à jour nom, id et fusionne user après GET /me (profil à jour côté serveur). */
  function patchFromMe(u) {
    if (!u) return
    if (u.name) userName.value = u.name
    if (u.id != null) userId.value = String(u.id)
    user.value = { ...user.value, ...u }
  }

  /** Déconnexion : vide token et métadonnées locales (le JWT côté serveur n’est pas « révoqué », il expire seul). */
  function logout() {
    token.value = ''
    userName.value = ''
    userId.value = ''
    user.value = null
  }

  return {
    token,
    userName,
    userId,
    user,
    isLoggedIn,
    username,
    setSession,
    login,
    patchFromMe,
    logout,
  }
})
