/** Affiche une date ISO en français (fil, profil) */
export function formatDateFr(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString('fr-FR')
}
