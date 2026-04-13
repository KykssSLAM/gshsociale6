/**
 * Client (Vite) ↔ Serveur (Express) : une seule URL pour tous les fetch.
 * Démo / prod : définir VITE_API_BASE dans .env (ex. http://localhost:3001).
 */
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001'
