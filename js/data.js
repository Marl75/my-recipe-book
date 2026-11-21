// ===== DONNÉES =====
// Une fiche par publication : users/{uid}/recipes/{code Instagram} (voir PLAN.md, §1).
// Pour l'instant seul le mode démo existe : tout est gardé dans ce navigateur (localStorage).
// Firebase arrive à l'étape 3 avec la même interface (listen, putRecipe, delRecipe, putShopping).

const DEMO = !FIREBASE_CONFIG || new URLSearchParams(location.search).has('demo');

const Data = {
  user: null,
  recipes: [],   // toutes les fiches
  shopping: [],  // liste de courses : [{ key, name, unit, parts: [{ recipeId, qty }], done }]
};

const Backend = demoBackend();

// Mode démo : on arrive directement dans l'appli avec 20 recettes d'exemple, refaites si la langue change
function demoBackend() {
  const KEY = 'cookbook-demo-v1';
  let store = null, emitCb = null;
  try { store = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const fresh = () => ({ lang: currentLang, recipes: Object.fromEntries(demoRecipes().map(r => [r.id, r])), shopping: [] });
  if (!store || store.lang !== currentLang) store = fresh();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); }
    catch (e) { toast('Stockage du navigateur plein'); }
  };
  const push = () => {
    Data.recipes = Object.values(store.recipes);
    Data.shopping = store.shopping;
    if (emitCb) emitCb();
  };
  return {
    start(emit) { emitCb = emit; Data.user = { uid: 'demo', email: '' }; push(); },
    putRecipe(r) { store.recipes[r.id] = r; save(); push(); },
    // Import : une seule écriture pour toutes les fiches
    putRecipes(list) { list.forEach(r => { store.recipes[r.id] = r; }); save(); push(); },
    delRecipe(id) { delete store.recipes[id]; save(); push(); },
    putShopping(items) { store.shopping = items; save(); push(); },
    // Changement de langue ou bouton « Remettre la démo à zéro »
    reset() { store = fresh(); save(); push(); },
    syncLang() { if (store.lang !== currentLang) this.reset(); },
  };
}

const recipeById = id => Data.recipes.find(r => r.id === id);
function saveRecipe(r) {
  r.updatedAt = Date.now();
  Backend.putRecipe(JSON.parse(JSON.stringify(r)));
}
function deleteRecipe(id) {
  Backend.delRecipe(id);
  // ses ingrédients quittent aussi la liste de courses
  const items = Data.shopping.map(it => ({ ...it, parts: it.parts.filter(p => p.recipeId !== id) }))
    .filter(it => it.parts.length || it.manual);
  Backend.putShopping(items);
}
const totalMin = r => (r.prepMin == null && r.cookMin == null) ? null : (r.prepMin || 0) + (r.cookMin || 0);
