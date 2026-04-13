<script setup>
/**
 * App.vue — coque globale (nav + footer), <router-view> affiche la page courante.
 * Landing (/) sans barre du haut ; autres routes avec layout complet.
 */
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()
const hideNav = computed(() => route.path === '/')
</script>

<template>
  <div class="app" :class="{ 'app--landing': hideNav }">
    <!-- Nav style landing (pour toutes les pages sauf landing) -->
    <header v-if="!hideNav" class="glass-nav">
      <div class="nav-inner">
        <router-link to="/" class="logo" aria-label="GSH Social - Accueil">
          <div class="logo-mark">
            <svg class="logo-svg" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="40" height="40" rx="10" fill="url(#app-logo-grad)"/>
              <path d="M22 12H18c-2.2 0-4 1.8-4 4v8c0 2.2 1.8 4 4 4h8c2.2 0 4-1.8 4-4v-4" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M22 20h6" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
              <defs>
                <linearGradient id="app-logo-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#38BDF8"/>
                  <stop offset="1" stop-color="#0369A1"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span class="logo-name">GSH<span class="accent">Social</span></span>
        </router-link>
        <nav class="nav-links">
          <router-link to="/">Accueil</router-link>
          <router-link to="/sio-social" class="nav-link">SIO Social</router-link>
          <router-link to="/login" class="nav-link">Se connecter</router-link>
          <router-link to="/register" class="nav-cta">Créer un compte</router-link>
        </nav>
      </div>
    </header>

    <main class="main">
      <router-view v-if="hideNav" />
      <div v-else class="main-inner">
        <router-view />
      </div>
    </main>

    <footer v-if="!hideNav" class="footer">
      <div class="footer-inner">
        <router-link to="/" class="footer-logo">
          <span>GSH<span class="accent">Social</span></span>
        </router-link>
        <span class="footer-note">© 2025 GSH Social — Réseau scolaire privé</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.app,
.app--landing {
  background: #F0F9FF;
  min-height: 100vh;
  font-family: 'DM Sans', sans-serif;
}
.main { min-height: calc(100vh - 80px); }
.main-inner { max-width: 1400px; margin: 0 auto; padding: 24px 40px 48px; }
.footer { background: #0F172A; padding: 48px 40px; }
.footer-inner { max-width: 1400px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; }
.footer-logo { font-family: 'Sora', sans-serif; font-weight: 800; font-size: 18px; color: white; text-decoration: none; }
.footer-logo .accent { color: #0EA5E9; }
.footer-note { font-size: 15px; color: #475569; }
</style>

<style>
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=DM+Sans:wght@400;500;600&display=swap');

.app .glass-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(14, 165, 233, 0.15);
}
.app .nav-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 40px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.app .logo {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: #0F172A;
}
.app .logo-mark {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.app .logo-mark .logo-svg { width: 46px; height: 46px; display: block; }
.app .logo-name {
  font-family: 'Sora', sans-serif;
  font-weight: 800;
  font-size: 22px;
  letter-spacing: -0.5px;
}
.app .logo-name .accent { color: #0EA5E9; }
.app .nav-links {
  display: flex;
  align-items: center;
  gap: 12px;
}
.app .nav-links a {
  padding: 10px 22px;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 500;
  color: #64748B;
  text-decoration: none;
  transition: 0.2s;
}
.app .nav-links a:hover { background: #E0F2FE; color: #0369A1; }
.app .nav-links a.nav-cta {
  padding: 12px 28px;
  background: #0284C7;
  color: #FFFFFF;
  font-weight: 600;
}
.app .nav-links a.nav-cta:hover { background: #0369A1; }
</style>
