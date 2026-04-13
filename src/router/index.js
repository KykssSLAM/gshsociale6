/**
 * Routage Vue Router (SPA) — navigation sans rechargement de page.
 * Garde d’accès : JWT présent dans le store Pinia (VueUse useLocalStorage).
 */
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import RegisterView from '@/viewvs/registerView.vue'
import HomeView from '@/viewvs/HomeView.vue'
import LoginView from '@/viewvs/loginView.vue'
import LandingView from '@/viewvs/LandingView.vue'
import ProfileView from '@/viewvs/ProfileView.vue'

/** Routes publiques vs routes protégées (meta.requiresAuth → JWT obligatoire) */
const routes = [
  { path: '/', name: 'landing', component: LandingView },
  { path: '/login', name: 'login', component: LoginView },
  { path: '/register', name: 'register', component: RegisterView },
  { path: '/sio-social', name: 'sio-social', component: HomeView, meta: { requiresAuth: true } },
  { path: '/profile/:id', name: 'profile', component: ProfileView, meta: { requiresAuth: true } },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta?.requiresAuth && !auth.token) {
    return { name: 'login' }
  }
})

export default router
