/**
 * Formate une date pour l’affichage (fil d’actualité, profil, etc.).
 * @param {string|number|Date} value - date ISO, timestamp ou objet Date
 * @returns {string} date lisible en français, ou chaîne vide / valeur brute si invalide
 */
export function formatDateFr(value) {
  // Pas de valeur : rien à afficher (évite « Invalid Date »).
  if (!value) return ''
  // Conversion en objet Date JavaScript (accepte ISO, ms depuis epoch, etc.).
  const d = new Date(value)
  // Date illisible pour JS : on renvoie la valeur telle quelle (debug / données bizarres).
  if (Number.isNaN(d.getTime())) return String(value)
  // Locale fr-FR : jour/mois/année et heure selon les conventions françaises.
  return d.toLocaleString('fr-FR')
}
