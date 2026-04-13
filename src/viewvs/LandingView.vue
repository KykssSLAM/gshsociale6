<!--
  LandingView — page d’accueil (/) : présentation statique + liens login/register.
-->
<template>
  <div class="page">

    <!-- NAV -->
    <nav class="nav">
      <span class="brand">GSH<span class="accent">Social</span></span>
      <div class="nav-links">
        <router-link to="/login" class="btn-sec">Se connecter</router-link>
        <router-link to="/register" class="btn-main">Créer un compte</router-link>
      </div>
    </nav>

    <!-- HERO -->
    <section class="hero">
      <h1 class="hero-title">Le réseau de votre lycée</h1>
      <p class="hero-sub">Échangez et suivez la vie de votre établissement en un seul endroit.</p>
      <div class="hero-actions">
        <router-link to="/register" class="btn-main">Rejoindre</router-link>
        <router-link to="/login" class="btn-sec">Se connecter</router-link>
      </div>
    </section>

    <!-- FEATURES -->
    <section class="features">
      <div class="feat" v-for="(f, i) in features" :key="i">
        <div class="feat-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="#0284C7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="f.svg"></svg>
        </div>
        <div class="feat-title">{{ f.title }}</div>
        <div class="feat-desc">{{ f.desc }}</div>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="footer">
      © 2025 GSH<span class="accent">Social</span> — Réseau scolaire privé
    </footer>

  </div>
</template>

<script setup>
const features = [
  {
    title: 'Discussions',
    desc: 'Échangez avec vos camarades et profs en temps réel.',
    svg: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
  },
  {
    title: 'Notifications',
    desc: 'Restez informé de tout ce qui se passe dans l\'établissement.',
    svg: `<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>`,
  },
  {
    title: 'Clubs & Associations',
    desc: 'Rejoignez vos clubs et suivez leurs actualités.',
    svg: `<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>`,
  },
  {
    title: 'Espace sécurisé',
    desc: 'Accessible uniquement aux membres de votre établissement.',
    svg: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
  },
]
</script>

<style scoped>
* { box-sizing: border-box; }

.page {
  min-height: 100vh;
  background: #F0F9FF;
  font-family: sans-serif;
  color: #0F172A;
  display: flex;
  flex-direction: column;
}

.accent { color: #0284C7; }

/* ── Nav ── */
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 32px;
  background: #fff;
  border-bottom: 1px solid #BAE6FD;
}

.brand {
  font-size: 18px;
  font-weight: 700;
}

.nav-links {
  display: flex;
  gap: 10px;
}

/* ── Hero ── */
.hero {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 80px 24px;
}

.hero-title {
  font-size: 40px;
  font-weight: 700;
  margin: 0 0 16px;
  color: #0F172A;
}

.hero-sub {
  font-size: 17px;
  color: #64748B;
  margin: 0 0 36px;
  max-width: 480px;
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

/* ── Boutons ── */
.btn-main {
  padding: 12px 24px;
  background: #0284C7;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.btn-main:hover { background: #0369A1; }

.btn-sec {
  padding: 12px 24px;
  background: #fff;
  color: #0284C7;
  border: 1px solid #0284C7;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.btn-sec:hover { background: #EFF6FF; }

/* ── Features ── */
.features {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  padding: 40px 32px;
  background: #fff;
  border-top: 1px solid #BAE6FD;
}

.feat {
  padding: 24px;
  border: 1px solid #BAE6FD;
  border-radius: 10px;
}

.feat-icon {
  width: 40px;
  height: 40px;
  background: #E0F2FE;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.feat-icon svg { width: 20px; height: 20px; }

.feat-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 6px;
  color: #0F172A;
}

.feat-desc {
  font-size: 13px;
  color: #64748B;
  line-height: 1.5;
}

/* ── Footer ── */
.footer {
  text-align: center;
  padding: 20px;
  font-size: 13px;
  color: #94A3B8;
  border-top: 1px solid #BAE6FD;
  background: #fff;
}

/* ── Responsive ── */
@media (max-width: 768px) {
  .features { grid-template-columns: 1fr 1fr; }
  .hero-title { font-size: 28px; }
}

@media (max-width: 480px) {
  .features { grid-template-columns: 1fr; }
  .nav { padding: 14px 16px; }
}
</style>