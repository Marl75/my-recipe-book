// ===== ÉCRAN D'IMPORT DE L'EXPORT INSTAGRAM =====
// 1. Choisir le .zip (ou saved_collections.json)  2. Choisir la collection  3. Créer les fiches.
// Tout se passe dans le navigateur (js/igexport.js). Relancer avec un export plus récent
// n'ajoute que les nouvelles publications : le code du lien sert d'identifiant.

const importState = { status: 'idle', fileName: '', collections: [], selected: null, error: '', result: null };
// Une collection dont le nom fait penser à des recettes est proposée d'office
const RECIPE_NAME_RE = /repas|recette|recipe|cuisine|cook|food|meal|miam|plat|dinner|d[iî]ner|bouffe/i;

function renderImport() {
  const s = importState;
  return `
  <header class="top">
    <button class="round" onclick="goBack('add')" aria-label="${t('back')}">${icon('back')}</button>
    <span></span>
  </header>
  <h1 class="big">${esc(t('impTitle')).replace('\n', '<br>')}</h1>
  <div class="pad">
    ${s.status === 'done' ? importDoneHtml() : s.status === 'ready' ? importReadyHtml() : importPickHtml()}
  </div>`;
}

function importPickHtml() {
  const s = importState;
  return `
    <ol class="howto">
      <li>${t('impHow1')}</li><li>${t('impHow2')}</li><li>${t('impHow3')}</li>
    </ol>
    <label class="drop ${s.status === 'reading' ? 'busy' : ''}" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="onImportDrop(event)">
      <span class="ic">${icon('upload')}</span>
      <span><b>${s.status === 'reading' ? t('impReading') : t('impDrop')}</b><small>${t('impLocal')}</small></span>
      <input type="file" accept=".zip,.json,application/zip,application/json" class="hidden" onchange="onImportFile(this.files[0])">
    </label>
    ${s.status === 'error' ? `<div class="notice warn" role="alert">${esc(I18N.fr['impErr_' + s.error] ? t('impErr_' + s.error) : t('impErr_other'))}</div>` : ''}`;
}

function selectedCollection() { return importState.collections.find(c => c.key === importState.selected) || null; }
const fmtDate = ms => ms ? new Date(ms).toLocaleDateString(t('locale'), { day: 'numeric', month: 'short', year: 'numeric' }) : '';

function importReadyHtml() {
  const s = importState;
  const col = selectedCollection();
  const plan = col ? IgExport.plan(col, new Set(Data.recipes.map(r => r.id))) : null;
  return `
    <div class="file-ok">${icon('check', 'i sm')}<span>${esc(s.fileName)} · ${tn('impCollections', s.collections.length)}</span>
      <button class="link" onclick="resetImport()">${t('impChange')}</button></div>
    <h2 class="h2">${t('impWhich')}</h2>
    <div class="radios" role="radiogroup">${s.collections.map(c => `
      <button class="radio ${c.key === s.selected ? 'on' : ''}" role="radio" aria-checked="${c.key === s.selected}" onclick="selectCollection(${jsq(c.key)})">
        <span class="dot"></span>
        <span class="n"><b>${esc(c.name)}</b><small>${c.updatedAt ? t('impUpdated', { d: fmtDate(c.updatedAt) }) : ''}</small></span>
        <span class="c">${c.posts.length}</span>
      </button>`).join('')}</div>
    ${plan ? `
    <h2 class="h2">${t('impBefore')}</h2>
    <div class="sum">
      <div><span>${t('impPosts')}</span><b>${col.posts.length}</b></div>
      <div><span>${t('impAlready')}</span><b>${plan.already.length}</b></div>
      <div><span>${t('impNoLink')}</span><b>${plan.noLink.length}</b></div>
      <div class="tot"><span>${t('impNew')}</span><b>${plan.fresh.length}</b></div>
    </div>
    <p class="muted small">${t('impWhat')}</p>
    <button class="btn full" onclick="runImport()" ${plan.fresh.length ? '' : 'disabled'}>${plan.fresh.length ? tn('impCreate', plan.fresh.length) : t('impNothing')}</button>`
    : `<p class="muted small">${t('impPick')}</p>`}`;
}

function importDoneHtml() {
  const r = importState.result;
  return `
    <div class="done-box">
      <b>${tn('impDone', r.created)}</b>
      <p>${[r.already ? tn('impDoneAlready', r.already) : '', r.noLink.length ? tn('impDoneNoLink', r.noLink.length) : ''].filter(Boolean).join(' · ')}</p>
    </div>
    ${r.noLink.length ? `<details class="nolink"><summary>${t('impNoLinkList')}</summary>
      <ul>${r.noLink.map(p => `<li>${esc((p.caption || '').slice(0, 120) || '—')}${p.owner?.username ? ` <small>@${esc(p.owner.username)}</small>` : ''}</li>`).join('')}</ul></details>` : ''}
    <button class="btn full" onclick="showImported()">${t('impSee')}</button>
    <button class="btn-quiet" onclick="resetImport()">${t('impAnother')}</button>`;
}

// ===== Actions =====
async function onImportFile(file) {
  if (!file) return;
  Object.assign(importState, { status: 'reading', fileName: file.name, error: '', collections: [], selected: null });
  render();
  try {
    const cols = await IgExport.readFile(file);
    const guess = cols.find(c => RECIPE_NAME_RE.test(c.name) && c.posts.length);
    Object.assign(importState, { status: 'ready', collections: cols, selected: guess ? guess.key : null });
  } catch (e) {
    console.warn('Import :', e);
    Object.assign(importState, { status: 'error', error: e.message || 'other' });
  }
  render();
}
function onImportDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('over');
  onImportFile(e.dataTransfer.files[0]);
}
function selectCollection(key) { importState.selected = key; render(); }
function resetImport() { Object.assign(importState, { status: 'idle', fileName: '', collections: [], selected: null, error: '', result: null }); render(); }

// Une fiche « à compléter » par nouvelle publication, avec la légende ; Claude la remplira (étape 4)
function recipeFromPost(p, i, now, collection) {
  return {
    id: p.code, url: p.url, kind: p.kind,
    owner: { username: p.owner.username, name: p.owner.name, url: p.owner.url },
    caption: p.caption, hashtags: p.hashtags,
    source: 'export', importedAt: now - i, updatedAt: now, // ordre de l'export conservé
    status: 'todo', rating: null, redo: false, note: '',
    title: p.title || IgExport.guessTitle(p.caption), titleAuto: true, photo: null,
    servings: null, prepMin: null, cookMin: null, ingredients: [], steps: [],
    tags: { course: null, cuisine: '', diet: [], season: [], difficulty: null },
    extraction: { model: null, at: null, verdict: 'pending', uncertain: [] },
    imported: { collection: collection.name, at: now },
  };
}

function runImport() {
  const col = selectedCollection(); if (!col) return;
  const plan = IgExport.plan(col, new Set(Data.recipes.map(r => r.id)));
  const now = Date.now();
  const recipes = plan.fresh.map((p, i) => recipeFromPost(p, i, now, col));
  if (recipes.length) Backend.putRecipes(recipes);
  importState.result = { created: recipes.length, already: plan.already.length, noLink: plan.noLink };
  importState.status = 'done';
  render();
}

function showImported() {
  resetImport();
  UI.q = ''; UI.quick.clear(); UI.course = null; UI.quick.add('todo');
  go('');
}
