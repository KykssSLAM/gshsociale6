// Import du store Pinia « auth » : contient le token JWT après connexion.
import { useAuthStore } from '@/stores/auth.js'

/**
 * Retourne l’en-tête HTTP à fusionner avec fetch/axios pour les routes protégées.
 * Le serveur Express lit `Authorization: Bearer <jwt>` et vérifie le jeton.
 */
export function authHeaders() {
  // Récupère l’instance du store (doit être appelé dans un contexte Vue / après setup Pinia).
  const auth = useAuthStore()
  // Pas encore connecté : pas d’en-tête (requête anonyme).
  if (!auth.token) return {}
  // En-tête standard : le backend extrait le JWT après « Bearer ».
  return { Authorization: `Bearer ${auth.token}` }
}
