// ===== OUTILS =====
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Valeur passée à une fonction dans un attribut onclick : échappée pour JavaScript puis pour HTML
const jsq = v => esc(JSON.stringify(String(v ?? '')));
const icon = (id, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
// Sans accents ni majuscules, pour chercher « creme » dans « Crème »
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').trim();
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Durée en minutes : « 25 min », « 1 h 10 »
function fmtMin(m) {
  if (m == null || m === '') return t('noTime');
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`;
}

// Quantités : ½, ¼, ¾ pour les petites fractions, virgule en français
const FRACTIONS = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1 / 3, '⅓'], [2 / 3, '⅔']];
function fmtQty(q) {
  if (q == null) return '';
  const whole = Math.floor(q), frac = q - whole;
  if (frac > 0.01 && q < 10) {
    const f = FRACTIONS.find(([v]) => Math.abs(v - frac) < 0.04);
    if (f) return (whole ? whole + ' ' : '') + f[1];
  }
  const s = String(Math.round(q * 10) / 10);
  return currentLang === 'en' ? s : s.replace('.', ',');
}

// Recalcul d'une quantité pour un autre nombre de portions, arrondie de façon lisible :
// ce qui se compte (sans unité, gousses…) à la demi-unité, les grammes à 5 près au-delà de 50
const COUNTABLE = ['', 'clove', 'can', 'bunch', 'pinch'];
function scaleQty(q, unit, from, to) {
  if (q == null || !from || from === to) return q;
  const v = q * to / from;
  if (COUNTABLE.includes(unit || '')) return Math.max(0.5, Math.round(v * 2) / 2);
  if (['g', 'ml'].includes(unit) && v >= 50) return Math.round(v / 5) * 5;
  if (v >= 10) return Math.round(v);
  return Math.round(v * 4) / 4;
}
// Unité au pluriel quand il le faut : « 6 gousses », « 2 boîtes »
function unitLabel(unit, q) {
  if (!unit) return '';
  const plural = q != null && (currentLang === 'fr' ? q >= 2 : q > 1);
  return plural && I18N[currentLang]['u_' + unit + '_pl'] ? t('u_' + unit + '_pl') : t('u_' + unit);
}
function fmtIngredient(ing, from, to) {
  const q = scaleQty(ing.qty, ing.unit, from, to);
  const unit = unitLabel(ing.unit, q);
  return { qty: q == null ? '' : [fmtQty(q), unit].filter(Boolean).join(' '), q };
}

// Code d'une publication Instagram : /reel/<code>/, /p/<code>/, /tv/<code>/
function igCode(url) {
  const m = String(url || '').match(/instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reels?|p|tv)\/([A-Za-z0-9_-]{5,})/i);
  return m ? { kind: m[1].toLowerCase().startsWith('reel') ? 'reel' : 'post', code: m[2] } : null;
}
const igUrl = (kind, code) => `https://www.instagram.com/${kind === 'reel' ? 'reel' : 'p'}/${code}/`;

// Petit message en bas de l'écran
let toastTimer = null;
function toast(msg) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

// Réduit une image (capture d'écran) avant de la garder : 900 px de large au plus, WebP ou JPEG
function shrinkImage(file, max = 900) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let data = c.toDataURL('image/webp', 0.8);
      if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/jpeg', 0.82);
      resolve(data);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}
