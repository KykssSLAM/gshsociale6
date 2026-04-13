<!--
  LandingView — route « / » : page marketing statique (pas d’appel API).
  Elle oriente l’utilisateur vers l’inscription ou la connexion.
-->
<template>
  <!-- Colonne pleine hauteur : fond bleu clair + nav + hero + grille + pied de page -->
  <div class="page">

    <!-- Barre du haut : logo à gauche, actions à droite -->
    <nav class="nav">
      <!-- Nom du produit ; « Social » en couleur d’accent (classe .accent) -->
      <span class="brand">GSH<span class="accent">Social</span></span>
      <div class="nav-links">
        <!-- Liens Vue Router : pas de rechargement complet de la page -->
        <router-link to="/login" class="btn-sec">Se connecter</router-link>
        <router-link to="/register" class="btn-main">Créer un compte</router-link>
      </div>
    </nav>

    <!-- Bloc central : accroche + boutons d’action principaux -->
    <section class="hero">
      <h1 class="hero-title">Le réseau de votre lycée</h1>
      <p class="hero-sub">Échangez et suivez la vie de votre établissement en un seul endroit.</p>
      <div class="hero-actions">
        <router-link to="/register" class="btn-main">Rejoindre</router-link>
        <router-link to="/login" class="btn-sec">Se connecter</router-link>
      </div>
    </section>

    <!-- Grille de 4 cartes : données du tableau `features` dans le script -->
    <section class="features">
      <!-- v-for : une carte par entrée ; :key="i" pour la réconciliation Vue -->
      <div class="feat" v-for="(f, i) in features" :key="i">
        <div class="feat-icon">
          <!-- v-html injecte le fragment SVG (path) défini dans chaque feature -->
          <svg viewBox="0 0 24 24" fill="none" stroke="#0284C7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="f.svg"></svg>
        </div>
        <div class="feat-title">{{ f.title }}</div>
        <div class="feat-desc">{{ f.desc }}</div>
      </div>
    </section>

    <!-- Pied de page légal / crédit -->
    <footer class="footer">
      © 2025 GSH<span class="accent">Social</span> — Réseau scolaire privé
    </footer>

  </div>
</template>

<script setup>
// Liste des arguments affichés sur la landing (titre, texte, icône SVG en chaîne)
const features = [
  // Carte 1 : messagerie / fil
  {
    title: 'Discussions',
    desc: 'Échangez avec vos camarades et profs en temps réel.',
    svg: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
  },
  // Carte 2 : alertes
  {
    title: 'Notifications',
    desc: 'Restez informé de tout ce qui se passe dans l\'établissement.',
    svg: `<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>`,
  },
  // Carte 3 : vie associative
  {
    title: 'Clubs & Associations',
    desc: 'Rejoignez vos clubs et suivez leurs actualités.',
    svg: `<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>`,
  },
  // Carte 4 : argument confiance / accès restreint
  {
    title: 'Espace sécurisé',
    desc: 'Accessible uniquement aux membres de votre établissement.',
    svg: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
  },
]
// Pas d’import Vue ici : le script ne fait que fournir des données statiques au template.
</script>

<style scoped>
/* Taille des boîtes : padding inclus dans width/height */
* { box-sizing: border-box; }

/* Page racine : colonne flex, fond #F0F9FF */
.page {
  min-height: 100vh;
  background: #F0F9FF;
  font-family: sans-serif;
  color: #0F172A;
  display: flex;
  flex-direction: column;
}

/* Mot en bleu dans le logo et le footer */
.accent { color: #0284C7; }

/* Barre de navigation : flex space-between, fond blanc */
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 32px;
  background: #fff;
  border-bottom: 1px solid #BAE6FD;
}

/* Texte du logo */
.brand {
  font-size: 18px;
  font-weight: 700;
}

/* Groupe des deux liens à droite */
.nav-links {
  display: flex;
  gap: 10px;
}

/* Section héro : occupe l’espace vertical restant (flex: 1), texte centré */
.hero {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 80px 24px;
}

/* Titre principal du héro */
.hero-title {
  font-size: 40px;
  font-weight: 700;
  margin: 0 0 16px;
  color: #0F172A;
}

/* Paragraphe descriptif : largeur max pour la lisibilité */
.hero-sub {
  font-size: 17px;
  color: #64748B;
  margin: 0 0 36px;
  max-width: 480px;
  line-height: 1.6;
}

/* Boutons côte à côte, retour à la ligne sur petit écran */
.hero-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

/* Bouton rempli (primaire) — aussi utilisé comme lien <router-link> */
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

/* Bouton contour (secondaire) */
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

/* Grille 4 colonnes sur grand écran */
.features {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  padding: 40px 32px;
  background: #fff;
  border-top: 1px solid #BAE6FD;
}

/* Une cellule de la grille « fonctionnalités » */
.feat {
  padding: 24px;
  border: 1px solid #BAE6FD;
  border-radius: 10px;
}

/* Carré arrondi derrière l’icône SVG */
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

/* Taille fixe du pictogramme */
.feat-icon svg { width: 20px; height: 20px; }

.feat-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 6px;
  color: #0F172A;
}

/* Texte secondaire sous le titre */
.feat-desc {
  font-size: 13px;
  color: #64748B;
  line-height: 1.5;
}

/* Bas de page discret */
.footer {
  text-align: center;
  padding: 20px;
  font-size: 13px;
  color: #94A3B8;
  border-top: 1px solid #BAE6FD;
  background: #fff;
}

/* Tablette : 2 colonnes pour les cartes */
@media (max-width: 768px) {
  .features { grid-template-columns: 1fr 1fr; }
  .hero-title { font-size: 28px; }
}

/* Mobile : une colonne + nav moins large */
@media (max-width: 480px) {
  .features { grid-template-columns: 1fr; }
  .nav { padding: 14px 16px; }
}
</style>