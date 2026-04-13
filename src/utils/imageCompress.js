/**
 * Fichier image → data URL JPEG redimensionnée (évite d’envoyer des fichiers trop lourds au serveur).
 * @param {File} file - fichier choisi dans l’explorateur
 * @param {{ maxSide?: number, quality?: number }} opts - profil : ~720 ; post : ~1080
 */
export async function fileToCompressedJpeg(file, opts = {}) {
  const maxSide = opts.maxSide ?? 1080
  const quality = opts.quality ?? 0.8

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Image invalide.'))
    image.src = dataUrl
  })

  const ratio = Math.min(1, maxSide / Math.max(img.width, img.height))
  const w = Math.max(1, Math.round(img.width * ratio))
  const h = Math.max(1, Math.round(img.height * ratio))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', quality)
}
