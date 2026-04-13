/**
 * Lit un fichier image, le redimensionne et le renvoie en JPEG (data URL).
 * Sert à limiter la taille des uploads (posts, avatar) avant envoi au serveur.
 * @param {File} file - fichier choisi dans l’input type="file"
 * @param {{ maxSide?: number, quality?: number }} opts - options de compression
 */
export async function fileToCompressedJpeg(file, opts = {}) {
  // Côté le plus long max (px) ; si l’image est plus petite, on ne grossit pas.
  const maxSide = opts.maxSide ?? 1080
  // Qualité JPEG 0–1 (0.8 = bon compromis taille / visuel).
  const quality = opts.quality ?? 0.8

  // Étape 1 : lire le fichier binaire → chaîne data URL (base64) utilisable par <img>.
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'))
    reader.readAsDataURL(file)
  })

  // Étape 2 : charger cette data URL dans un objet Image pour connaître width/height.
  const img = await new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Image invalide.'))
    image.src = dataUrl
  })

  // Facteur d’échelle : réduire si max(width,height) dépasse maxSide ; sinon ratio = 1.
  const ratio = Math.min(1, maxSide / Math.max(img.width, img.height))
  // Nouvelles dimensions arrondies, minimum 1 px pour éviter canvas 0×0.
  const w = Math.max(1, Math.round(img.width * ratio))
  const h = Math.max(1, Math.round(img.height * ratio))

  // Canvas hors écran : on y dessine l’image redimensionnée puis on exporte en JPEG.
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  // Navigateur très limité : pas de contexte 2D → on renvoie l’original non redimensionné.
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, w, h)
  // Data URL JPEG avec la qualité choisie (plus petite que PNG pour les photos).
  return canvas.toDataURL('image/jpeg', quality)
}
