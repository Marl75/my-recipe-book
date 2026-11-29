// ===== PHOTOS : réduites sur le téléphone avant l'envoi =====
// Une photo est gardée en JPEG d'au plus 1280 px de côté (environ 150 à 300 Ko), assez
// pour l'écran d'un téléphone et sous la limite de 1 Mo d'un document Firestore.
// La vignette de la grille (480 px, environ 30 Ko) est rangée dans la recette elle-même.
const PHOTO_MAX = 1280;
const PHOTO_BYTES = 700 * 1024;
const THUMB_MAX = 480;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

function drawScaled(img, max, quality) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

async function compressPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    let max = PHOTO_MAX, q = 0.8, data = drawScaled(img, max, q);
    while (data.length > PHOTO_BYTES && max > 640) { max -= 160; q -= 0.05; data = drawScaled(img, max, q); }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function makeThumb(dataUrl) {
  if (!dataUrl) return null;
  if (dataUrl.startsWith('data:image/svg')) return dataUrl;   // photos dessinées du mode démo
  const img = await loadImage(dataUrl);
  return drawScaled(img, THUMB_MAX, 0.72);
}
