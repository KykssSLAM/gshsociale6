import { useAuthStore } from '@/stores/auth.js'

/** JWT pour les requêtes vers l’API Express (Authorization: Bearer …) */
export function authHeaders() {
  const auth = useAuthStore()
  if (!auth.token) return {}
  return { Authorization: `Bearer ${auth.token}` }
}
