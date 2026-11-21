// ===== BIBLIOTHÈQUE : grille, recherche, filtres, « Avec ce que j'ai » =====

const QUICK = ['under30', 'vegetarian'];
const STATUS_CHIPS = ['todo', 'tested', 'redo'];
// Ingrédients de placard qu'on ne compte pas comme « manquants »
const STAPLES = ['sel', 'poivre', 'huile', 'eau', 'salt', 'pepper', 'oil', 'water', 'huile d’olive', 'olive oil'].map(norm);

function haystack(r) {
  return norm([r.title, r.owner?.username, r.owner?.name, r.tags?.cuisine, r.caption, (r.hashtags || []).join(' '),
    ...(r.ingredients || []).map(i => i.name), r.tags?.course ? t('c_' + r.tags.course) : '',
    ...(r.tags?.diet || []).map(d => t('d_' + d)), r.note].join(' '));
}

function dietOk(r, d) {
  const diet = r.tags?.diet || [];
  return diet.includes(d) || (d === 'vegetarian' && diet.includes('vegan'));
}

function passesFilters(r) {
  if (UI.q) {
    const h = haystack(r);
    if (!norm(UI.q).split(/\s+/).every(w => h.includes(w))) return false;
  }
  if (UI.quick.has('under30') && !(totalMin(r) != null && totalMin(r) <= 30)) return false;
  if (UI.quick.has('vegetarian') && !dietOk(r, 'vegetarian')) return false;
  if (UI.quick.has('todo') && r.status !== 'todo') return false;
  if (UI.quick.has('tested') && r.status !== 'tested') return false;
  if (UI.quick.has('redo') && !r.redo) return false;
  if (UI.course && r.tags?.course !== UI.course) return false;
  const f = UI.facets;
  if (f.cuisine.size && !f.cuisine.has(r.tags?.cuisine)) return false;
  for (const d of f.diet) if (!dietOk(r, d)) return false;
  if (f.season.size && !(r.tags?.season || []).some(s => f.season.has(s))) return false;
  if (f.difficulty.size && !f.difficulty.has(r.tags?.difficulty)) return false;
  return true;
}

// « Avec ce que j'ai » : ce qui manque pour chaque recette
function fridgeMatch(r) {
  const tokens = UI.fridge.map(norm);
  const ings = (r.ingredients || []).filter(i => !STAPLES.includes(i.canonical));
  const has = i => tokens.some(tk => i.canonical.includes(tk) || tk.includes(i.canonical) || norm(i.name).includes(tk));
  const matched = ings.filter(has);
  const missing = ings.filter(i => !has(i));
  return { matched: matched.length, missing };
}

function filteredRecipes() {
  let list = Data.recipes.filter(passesFilters);
  if (UI.fridgeOn && UI.fridge.length) {
    list = list.map(r => ({ r, m: fridgeMatch(r) })).filter(x => x.m.matched > 0)
      .sort((a, b) => a.m.missing.length - b.m.missing.length || b.m.matched - a.m.matched)
      .map(x => x.r);
  } else {
    list.sort((a, b) => (b.importedAt || 0) - (a.importedAt || 0));
  }
  return list;
}

const filtersActive = () => UI.q || UI.quick.size || UI.course || Object.values(UI.facets).some(s => s.size) || (UI.fridgeOn && UI.fridge.length);
const facetCount = () => Object.values(UI.facets).reduce((n, s) => n + s.size, 0);

// Une recette prête, avec image, pas encore testée : change chaque jour
function featured() {
  const pool = Data.recipes.filter(r => r.status === 'ready' && hasImage(r)).sort((a, b) => a.id.localeCompare(b.id));
  if (!pool.length) return null;
  return pool[Math.floor(Date.now() / 86400000) % pool.length];
}

function chip(label, on, onclick, extra = '') {
  return `<button class="chip ${on ? 'on' : ''} ${extra}" aria-pressed="${on}" onclick="${onclick}">${label}</button>`;
}

function renderLibrary() {
  const n = Data.recipes.length;
  const todo = Data.recipes.filter(r => r.status === 'todo').length;
  const courses = COURSES.filter(c => Data.recipes.some(r => r.tags?.course === c));
  const chips = [
    chip(icon('basket', 'i sm') + t('fridge'), UI.fridgeOn, 'toggleFridge()', 'fridge-chip'),
    chip(t('under30'), UI.quick.has('under30'), "toggleQuick('under30')"),
    chip(t('d_vegetarian'), UI.quick.has('vegetarian'), "toggleQuick('vegetarian')"),
    ...courses.map(c => chip(t('c_' + c + '_pl'), UI.course === c, `setCourse('${c}')`)),
    todo ? chip(t('st_todo_n', { n: todo }), UI.quick.has('todo'), "toggleQuick('todo')", 'todo') : '',
    chip(t('st_tested_chip'), UI.quick.has('tested'), "toggleQuick('tested')"),
    chip(t('redoChip'), UI.quick.has('redo'), "toggleQuick('redo')"),
    chip(icon('filter', 'i sm') + t('filters') + (facetCount() ? ` · ${facetCount()}` : ''), facetCount() > 0, 'openFilters()'),
  ].join('');
  return `
  <header class="top">
    <span class="brand">${icon('logo', 'i brand-mark')}${APP_NAME}</span>
    <button class="round" onclick="openAccount()" aria-label="${t('account')}">${icon('user')}</button>
  </header>
  <h1 class="big">${esc(t('libTitle')).replace('\n', '<br>')}</h1>
  <p class="count">${tn('recipeCount', n)}</p>
  <label class="search">${icon('search')}
    <input id="q" type="search" value="${esc(UI.q)}" placeholder="${t('searchPh')}" oninput="onSearch(this.value)" autocomplete="off" enterkeyhint="search">
    <button class="clear ${UI.q ? '' : 'hidden'}" onclick="onSearch('');$('#q').value='';$('#q').focus()" aria-label="${t('clearSearch')}">${icon('x', 'i sm')}</button>
  </label>
  <div class="chips" id="chips">${chips}</div>
  ${UI.fridgeOn ? renderFridgeBox() : ''}
  <div id="lib-results">${renderResults()}</div>`;
}

function renderFridgeBox() {
  return `<div class="fridge">
    <p>${t('fridgeHint')}</p>
    <div class="tokens" onclick="$('#fridge-in').focus()">
      ${UI.fridge.map((x, i) => `<span class="tok">${esc(x)}<button onclick="event.stopPropagation();removeFridge(${i})" aria-label="${esc(t('removeIng', { x }))}">${icon('x', 'i xs')}</button></span>`).join('')}
      <input id="fridge-in" placeholder="${t('fridgePh')}" enterkeyhint="done" autocomplete="off" onkeydown="fridgeKey(event)">
    </div>
  </div>`;
}

function renderResults() {
  const list = filteredRecipes();
  const fridge = UI.fridgeOn && UI.fridge.length;
  const feat = !filtersActive() && !UI.fridgeOn ? featured() : null;
  const head = filtersActive() ? `<p class="results">${tn('results', list.length)}</p>` : '';
  if (!list.length) return head + `<div class="empty"><b>${t('emptyTitle')}</b><p>${t('emptyText')}</p></div>`;
  const featHtml = feat ? `
    <button class="feature" onclick="go('r/${esc(feat.id)}')">
      ${visual(feat)}<span class="shade"></span>
      <span class="over"><small>${t('featureLabel')}</small><b>${esc(feat.title)}</b></span>
    </button>` : '';
  const grid = list.filter(r => r !== feat).map(r => tileHtml(r, fridge ? fridgeMatch(r) : null)).join('');
  return head + featHtml + `<div class="grid">${grid}</div>`;
}

function tileHtml(r, fm) {
  const tm = totalMin(r);
  const img = hasImage(r);
  const missing = fm ? (fm.missing.length === 0 ? `<span class="match full">${t('haveAll')}</span>`
    : `<span class="match">${esc(missingText(fm.missing))}</span>`) : '';
  return `<button class="tile ${r.status === 'todo' ? 'todo' : ''}" onclick="go('r/${esc(r.id)}')">
    <span class="tile-ph">${visual(r)}
      ${r.status === 'todo' ? `<span class="pill warn">${t('st_todo')}</span>` : ''}
      ${tm != null && r.status !== 'todo' ? `<span class="pill time">${icon('clock', 'i xs')}${fmtMin(tm)}</span>` : ''}
      ${r.status === 'tested' && r.rating ? `<span class="pill rate">${icon('star', 'i xs fill')}${r.rating}</span>` : ''}
    </span>
    ${img ? `<span class="t">${esc(r.title)}</span>` : ''}
    ${r.owner?.username ? `<span class="m">@${esc(r.owner.username)}</span>` : ''}
    ${missing}
  </button>`;
}
function missingText(missing) {
  const names = missing.map(i => i.name.toLowerCase());
  if (names.length <= 3) return t('missing', { list: names.join(', ') });
  return t('missing', { list: t('missingMore', { list: names.slice(0, 2).join(', '), n: names.length - 2 }) });
}

// Mise à jour des résultats seuls, pour garder le clavier ouvert pendant la frappe
function updateResults() {
  const el = $('#lib-results');
  if (el) el.innerHTML = renderResults();
}
function onSearch(v) {
  UI.q = v;
  const c = $('.search .clear'); if (c) c.classList.toggle('hidden', !v);
  updateResults();
}
function toggleQuick(k) { UI.quick.has(k) ? UI.quick.delete(k) : UI.quick.add(k); render(); }
function setCourse(c) { UI.course = UI.course === c ? null : c; render(); }
function toggleFridge() {
  UI.fridgeOn = !UI.fridgeOn;
  render();
  if (UI.fridgeOn) setTimeout(() => $('#fridge-in')?.focus(), 50);
}
function addFridge(v) {
  v = v.trim().replace(/,$/, '');
  if (!v || UI.fridge.some(x => norm(x) === norm(v))) return;
  UI.fridge.push(v);
}
function fridgeKey(e) {
  const v = e.target.value;
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault(); addFridge(v); render(); $('#fridge-in')?.focus();
  } else if (e.key === 'Backspace' && !v && UI.fridge.length) {
    UI.fridge.pop(); render(); $('#fridge-in')?.focus();
  }
}
function removeFridge(i) { UI.fridge.splice(i, 1); render(); }
function afterLibraryRender() {}

// ===== Panneau des filtres =====
function openFilters() {
  const cuisines = [...new Set(Data.recipes.map(r => r.tags?.cuisine).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const group = (key, values, label) => `
    <div class="fgroup"><h4>${t(key)}</h4><div class="chips wrap">
      ${values.map(v => chip(esc(label(v)), UI.facets[key.slice(2)].has(v), `toggleFacet('${key.slice(2)}', ${jsq(v)})`)).join('')}
    </div></div>`;
  const draw = () => `
    <h3 class="sheet-h">${t('filtersTitle')}</h3>
    ${group('f_diet', ['vegetarian', 'vegan', 'glutenfree', 'dairyfree'], v => t('d_' + v))}
    ${group('f_season', ['spring', 'summer', 'autumn', 'winter'], v => t('s_' + v))}
    ${group('f_difficulty', ['easy', 'medium', 'hard'], v => t('l_' + v))}
    ${cuisines.length ? group('f_cuisine', cuisines, v => v) : ''}
    <div class="sheet-actions">
      <button class="btn ghost" onclick="clearFacets()">${t('resetFilters')}</button>
      <button class="btn" onclick="closeSheet()">${tn('showResults', Data.recipes.filter(passesFilters).length)}</button>
    </div>`;
  openSheet(draw(), () => refreshSheet(draw()));
}
function toggleFacet(k, v) {
  const s = UI.facets[k];
  s.has(v) ? s.delete(v) : s.add(v);
  render(); if (sheetRefresh) sheetRefresh();
}
function clearFacets() { Object.values(UI.facets).forEach(s => s.clear()); render(); if (sheetRefresh) sheetRefresh(); }
