import RegisterView from '@/viewvs/registerView.vue'
import HomeView from '../viewvs/HomeView.vue'
import LoginView from '../viewvs/loginView.vue'
import LandingView from '../viewvs/LandingView.vue'
import ProfileView from '../viewvs/ProfileView.vue'
import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'landing', component: LandingView },
  { path: '/sio-social', name: 'sio-social', component: HomeView, meta: { requiresAuth: true } },
  { path: '/profile/:id', name: 'profile', component: ProfileView, meta: { requiresAuth: true } },
  { path: '/login', name: 'login', component: LoginView },
  {path: '/register', name : 'register', component : RegisterView},
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  if (to.meta?.requiresAuth) {
    const token = localStorage.getItem('token')
    if (!token) return { name: 'login' }
  }
})

export default router
