/**
 * Store d’authentification (Pinia) : session partagée + VueUse useLocalStorage.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useLocalStorage } from '@vueuse/core'

export const useAuthStore = defineStore('auth', () => {
  const token = useLocalStorage('token', '')
  const userName = useLocalStorage('userName', '')
  const userId = useLocalStorage('userId', '')
  const user = ref(null)

  const isLoggedIn = computed(() => Boolean(token.value))
  const username = computed(() => user.value?.name || userName.value || 'Invité')

  function setSession(payload) {
    token.value = payload.token
    const u = payload.user
    if (u) {
      if (u.name) userName.value = u.name
      if (u.id != null) userId.value = String(u.id)
      user.value = u
    }
  }

  /** Après POST /login : enregistre le JWT et l’utilisateur (alias pratique de setSession). */
  function login(payload) {
    setSession(payload)
  }

  /** Après GET /me : met à jour nom, id, objet user */
  function patchFromMe(u) {
    if (!u) return
    if (u.name) userName.value = u.name
    if (u.id != null) userId.value = String(u.id)
    user.value = { ...(user.value || {}), ...u }
  }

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
