// ===== CŒUR : état de l'écran, navigation, panneau du bas =====
// Chargé avant les fichiers de chaque écran ; boot.js démarre l'appli en dernier.
// Navigation par l'adresse (#/r/<id>…) : le bouton Retour du téléphone marche partout.

const UI = {
  q: '',                     // recherche
  quick: new Set(),          // pastilles : under30, vegetarian, todo, tested, redo
  course: null,              // type de plat choisi dans les pastilles
  facets: { cuisine: new Set(), diet: new Set(), season: new Set(), difficulty: new Set() },
  fridgeOn: false, fridge: [], // « Avec ce que j'ai »
  servings: {},              // portions choisies par fiche (non enregistrées)
  ingTab: {},                // onglet Ingrédients / Étapes par fiche
  captionOpen: {},
  cookStep: 0,
};

function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [name, id] = h.split('/');
  if (name === 'r' && id) return { name: 'recipe', id: decodeURIComponent(id) };
  if (name === 'cook' && id) return { name: 'cook', id: decodeURIComponent(id) };
  if (name === 'shopping') return { name: 'shopping' };
  if (name === 'add') return { name: 'add' };
  if (name === 'import') return { name: 'import' };
  return { name: 'library' };
}
function go(path) {
  const target = '#/' + path;
  if (location.hash === target) render();
  else location.hash = target;
}
// Retour : revient en arrière si on vient de l'appli, sinon à la bibliothèque
function goBack(fallback = '') {
  if (window.__navCount > 0) { window.__navCount -= 2; history.back(); }
  else go(fallback);
}
window.__navCount = 0;
let lastRouteName = null;

function render() {
  if (!Data.user) return;
  const r = route();
  if (r.name !== 'cook') releaseWakeLock();
  const view = $('#view');
  let html = '';
  if (r.name === 'recipe') html = recipeRecipeOrMissing(r.id, renderRecipe);
  else if (r.name === 'cook') html = recipeRecipeOrMissing(r.id, renderCook);
  else if (r.name === 'shopping') html = renderShopping();
  else if (r.name === 'add') html = renderAdd();
  else if (r.name === 'import') html = renderImport();
  else html = renderLibrary();
  view.innerHTML = html;
  view.dataset.screen = r.name;
  document.body.dataset.screen = r.name;
  const tabbed = ['library', 'shopping', 'add', 'import'].includes(r.name);
  $('#nav').classList.toggle('hidden', !tabbed);
  $$('#nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === r.name || (b.dataset.tab === 'add' && r.name === 'import')));
  if (r.name !== lastRouteName) { window.scrollTo(0, 0); lastRouteName = r.name; }
  if (r.name === 'cook') afterCookRender();
  if (r.name === 'library') afterLibraryRender();
}
function recipeRecipeOrMissing(id, fn) {
  const rec = recipeById(id);
  if (!rec) { setTimeout(() => go(''), 0); return ''; }
  return fn(rec);
}

// ===== PANNEAU DU BAS =====
let sheetRefresh = null;
function openSheet(html, refresh = null) {
  sheetRefresh = refresh;
  const sheet = $('#sheet');
  sheet.innerHTML = `<div class="handle"></div>${html}`;
  sheet.classList.remove('hidden'); $('#backdrop').classList.remove('hidden');
  requestAnimationFrame(() => { sheet.classList.add('on'); $('#backdrop').classList.add('on'); });
}
function refreshSheet(html) { $('#sheet').innerHTML = `<div class="handle"></div>${html}`; }
function closeSheet() {
  sheetRefresh = null;
  $('#sheet').classList.remove('on'); $('#backdrop').classList.remove('on');
  setTimeout(() => { if (!$('#sheet').classList.contains('on')) { $('#sheet').classList.add('hidden'); $('#backdrop').classList.add('hidden'); } }, 200);
}

// ===== VISUEL D'UNE FICHE =====
// Capture ajoutée (image), plat dessiné de la démo (« art: »), ou tuile typographique colorée par type de plat
const COURSES = ['main', 'starter', 'appetizer', 'dessert', 'breakfast', 'drink'];
function visual(r, { big = false } = {}) {
  const p = r.photo || '';
  if (p.startsWith('data:') || p.startsWith('https:')) return `<div class="ph img"><img src="${esc(p)}" alt="" loading="lazy"></div>`;
  if (p.startsWith('art:')) {
    const [c, d, e] = p.slice(4).split(',');
    return `<div class="ph art" style="--c:${esc(c)};--d:${esc(d)};--e:${esc(e)}"></div>`;
  }
  // Pas encore de type de plat (fiche importée) : une couleur stable tirée de l'identifiant
  let h = 0; for (const ch of String(r.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const course = COURSES.includes(r.tags?.course) ? r.tags.course : COURSES[h % COURSES.length];
  return `<div class="ph typo c-${course}"><span class="typo-t">${esc(r.title || t('untitled'))}</span>${big ? '' : `<span class="typo-c">${esc(r.tags?.course ? t('c_' + r.tags.course) : '')}</span>`}</div>`;
}
const hasImage = r => !!r.photo;

// ===== COMPTE =====
function openAccount() {
  const draw = () => `
    <h3 class="sheet-h">${t('account')}</h3>
    ${DEMO ? `<p class="muted">${t('accountDemo')}</p>` : ''}
    <div class="row-between"><span>${t('language')}</span>
      <div class="seg" role="radiogroup" aria-label="${t('language')}">${['fr', 'en'].map(l =>
        `<button class="${l === currentLang ? 'on' : ''}" role="radio" aria-checked="${l === currentLang}" onclick="setLanguage('${l}')">${l.toUpperCase()}</button>`).join('')}</div>
    </div>
    ${DEMO ? `<button class="btn-line" onclick="resetDemo()">${t('resetDemo')}</button>` : ''}
    <button class="btn-quiet" onclick="closeSheet()">${t('close')}</button>`;
  openSheet(draw(), () => refreshSheet(draw()));
}
function resetDemo() { Backend.reset(); closeSheet(); go(''); toast(t('resetDemoDone')); }

function onLanguageChange() {
  if (DEMO) Backend.syncLang(); // les recettes d'exemple existent dans les deux langues
  const r = route();
  if ((r.name === 'recipe' || r.name === 'cook') && !recipeById(r.id)) go('');
  render();
  if (sheetRefresh) sheetRefresh();
}
