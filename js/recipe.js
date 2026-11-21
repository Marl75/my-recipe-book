// ===== FICHE RECETTE =====

const servingsOf = r => UI.servings[r.id] || r.servings || null;

function renderRecipe(r) {
  const serv = servingsOf(r);
  const tab = UI.ingTab[r.id] || 'ing';
  const uncertain = (r.ingredients || []).some(i => i.uncertain);
  const tags = [
    r.tags?.course && t('c_' + r.tags.course), r.tags?.cuisine,
    ...(r.tags?.diet || []).map(d => t('d_' + d)), ...(r.tags?.season || []).map(s => t('s_' + s)),
    r.tags?.difficulty && t('l_' + r.tags.difficulty),
  ].filter(Boolean);
  const why = r.status === 'todo' || uncertain ? (t('v_' + (r.extraction?.verdict || 'pending'))) : '';
  const showWhy = why && !why.startsWith('v_') && r.extraction?.verdict !== 'complete';
  return `
  <div class="hero">${visual(r, { big: true })}
    <div class="hbar">
      <button class="round light" onclick="goBack('')" aria-label="${t('back')}">${icon('back')}</button>
      <button class="round light" onclick="openRecipeMenu(${jsq(r.id)})" aria-label="${t('more')}">${icon('more')}</button>
    </div>
  </div>
  <article class="sheet-card">
    <div class="handle"></div>
    <h1 class="title">${esc(r.title || t('untitled'))}</h1>
    <div class="by"><span>${r.owner?.username ? '@' + esc(r.owner.username) : ''}</span>
      ${r.url ? `<a class="pillbtn" href="${esc(r.url)}" target="_blank" rel="noopener">${icon('play', 'i sm')}${t('video')}</a>` : ''}</div>
    ${showWhy ? `<div class="notice ${r.status === 'todo' ? 'warn' : ''}">${esc(why)}</div>` : ''}
    <div class="stats">
      <div><small>${t('prep')}</small><b>${fmtMin(r.prepMin)}</b></div>
      <div><small>${t('cook')}</small><b>${fmtMin(r.cookMin)}</b></div>
      <div><small>${t('servings')}</small>${serv ? `<span class="serv">
        <button onclick="changeServings(${jsq(r.id)}, -1)" aria-label="${t('servingsLess')}">−</button><b id="serv-val">${serv}</b>
        <button onclick="changeServings(${jsq(r.id)}, 1)" aria-label="${t('servingsMore')}">+</button></span>` : `<b>${t('noTime')}</b>`}</div>
    </div>
    ${tags.length ? `<div class="tagrow">${tags.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}

    <div class="seg wide" role="tablist">
      <button role="tab" class="${tab === 'ing' ? 'on' : ''}" aria-selected="${tab === 'ing'}" onclick="setIngTab(${jsq(r.id)}, 'ing')">${t('ingredients')}</button>
      <button role="tab" class="${tab === 'steps' ? 'on' : ''}" aria-selected="${tab === 'steps'}" onclick="setIngTab(${jsq(r.id)}, 'steps')">${t('stepsN', { n: (r.steps || []).length })}</button>
    </div>
    ${tab === 'ing' ? ingredientsHtml(r, serv) : stepsHtml(r)}

    <section class="block">
      <h3>${t('myReview')}</h3>
      <div class="stars" role="radiogroup">${[1, 2, 3, 4, 5].map(n =>
        `<button class="${(r.rating || 0) >= n ? 'on' : ''}" role="radio" aria-checked="${r.rating === n}" aria-label="${t('rateN', { n })}" onclick="setRating(${jsq(r.id)}, ${n})">${icon('star', 'i fill')}</button>`).join('')}</div>
      <div class="statusbar" role="radiogroup">${['todo', 'ready', 'tested'].map(s =>
        `<button class="${r.status === s ? 'on st-' + s : ''}" role="radio" aria-checked="${r.status === s}" onclick="setStatus(${jsq(r.id)}, '${s}')">${t('st_' + s)}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" ${r.redo ? 'checked' : ''} onchange="setRedo(${jsq(r.id)}, this.checked)"> ${t('redo')}</label>
      <textarea class="note" rows="2" placeholder="${t('notePh')}" onchange="setNote(${jsq(r.id)}, this.value)">${esc(r.note || '')}</textarea>
    </section>

    ${r.caption ? `<section class="caption-box">
      <button class="link" onclick="toggleCaption(${jsq(r.id)})" aria-expanded="${!!UI.captionOpen[r.id]}">${UI.captionOpen[r.id] ? t('hideCaption') : t('showCaption')}</button>
      ${UI.captionOpen[r.id] ? `<p class="caption">${esc(r.caption)}</p>` : ''}
    </section>` : ''}
  </article>
  <div class="cta">
    <button class="btn sq" onclick="addRecipeToShopping(${jsq(r.id)})" aria-label="${t('addToList')}" ${(r.ingredients || []).length ? '' : 'disabled'}>${icon('basket')}</button>
    <button class="btn" onclick="startCook(${jsq(r.id)})" ${(r.steps || []).length ? '' : 'disabled'}>${icon('pan')}${t('cookBtn')}</button>
  </div>`;
}

function ingredientsHtml(r, serv) {
  const ings = r.ingredients || [];
  if (!ings.length) return `<p class="muted pad-y">${t('noIngredients')}</p>`;
  const uncertain = ings.some(i => i.uncertain);
  return `<ul class="ings">${ings.map((i, idx) => {
    const f = fmtIngredient(i, r.servings, serv);
    return `<li class="${i.uncertain ? 'unsure' : ''}" ${i.uncertain ? `onclick="fixQty(${jsq(r.id)}, ${idx})" role="button" tabindex="0"` : ''}>
      <span class="q">${i.uncertain && i.qty == null ? t('toCheck') : esc(f.qty)}</span><span>${esc(i.name)}</span></li>`;
  }).join('')}</ul>
  ${uncertain ? `<p class="hint">${t('uncertainHint')}</p>` : ''}`;
}

function stepsHtml(r) {
  const steps = r.steps || [];
  if (!steps.length) return `<p class="muted pad-y">${t('noSteps')}</p>`;
  return `<ol class="steps">${steps.map(s => `<li><span>${esc(s.text)}${s.timerMin ? ` <span class="tm">${icon('timer', 'i xs')}${fmtMin(s.timerMin)}</span>` : ''}</span></li>`).join('')}</ol>`;
}

// ===== Actions =====
function changeServings(id, d) {
  const r = recipeById(id); if (!r) return;
  UI.servings[id] = Math.max(1, Math.min(24, servingsOf(r) + d));
  render();
}
function setIngTab(id, tab) { UI.ingTab[id] = tab; render(); }
function toggleCaption(id) { UI.captionOpen[id] = !UI.captionOpen[id]; render(); }
function updateRecipe(id, fn) {
  const r = recipeById(id); if (!r) return;
  const copy = JSON.parse(JSON.stringify(r));
  fn(copy);
  saveRecipe(copy);
}
function setRating(id, n) {
  updateRecipe(id, r => { r.rating = r.rating === n ? null : n; if (r.rating && r.status !== 'tested') r.status = 'tested'; });
}
function setStatus(id, s) { updateRecipe(id, r => { r.status = s; }); toast(t('statusSaved', { x: t('st_' + s) })); }
function setRedo(id, v) { updateRecipe(id, r => { r.redo = v; }); }
function setNote(id, v) { updateRecipe(id, r => { r.note = v.trim(); }); }

// Compléter une quantité « à vérifier » : « 2 c. à s. », « 150 g », « 1 »
function fixQty(id, idx) {
  const r = recipeById(id); if (!r) return;
  const ing = r.ingredients[idx];
  const v = prompt(t('qtyPrompt', { x: ing.name, n: r.servings || 1 }), '');
  if (v == null || !v.trim()) return;
  const parsed = parseQty(v);
  updateRecipe(id, rr => {
    const i = rr.ingredients[idx];
    i.qty = parsed.qty; i.unit = parsed.unit; i.uncertain = false;
    if (rr.extraction) rr.extraction.uncertain = (rr.extraction.uncertain || []).filter(u => u !== 'ingredient:' + i.canonical);
  });
}
// « 2 c. à s. » → { qty: 2, unit: 'tbsp' } ; une unité inconnue est gardée telle quelle dans le nom
function parseQty(s) {
  const m = String(s).trim().replace(',', '.').match(/^(\d+(?:\.\d+)?|½|¼|¾)\s*(.*)$/);
  if (!m) return { qty: null, unit: '' };
  const qty = { '½': 0.5, '¼': 0.25, '¾': 0.75 }[m[1]] ?? parseFloat(m[1]);
  const u = norm(m[2]).replace(/\.$/, '');
  // Libellés des deux langues, au singulier et au pluriel (« gousse », « gousses », « cloves »…)
  const clean = x => norm(x).replace(/\.$/, '');
  const units = Object.keys(I18N.fr).filter(k => k.startsWith('u_')).map(k => k.slice(2));
  const found = units.find(k => [clean(I18N.fr['u_' + k]), clean(I18N.en['u_' + k]), k].includes(u));
  const unit = (found && found.replace(/_pl$/, ''))
    || ({ 'cs': 'tbsp', 'cas': 'tbsp', 'cc': 'tsp', 'cac': 'tsp', 'gousses': 'clove', 'cloves': 'clove' }[u.replace(/[\s.à]/g, '')]) || '';
  return { qty, unit };
}

function startCook(id) { UI.cookStep = 0; go('cook/' + encodeURIComponent(id)); }

// ===== Menu « … » : capture, suppression =====
function openRecipeMenu(id) {
  const r = recipeById(id); if (!r) return;
  const img = !!r.photo;
  openSheet(`
    <h3 class="sheet-h">${esc(r.title || t('untitled'))}</h3>
    <label class="btn-line">${icon('image')}${img ? t('menuPhotoChange') : t('menuPhoto')}
      <input type="file" accept="image/*" class="hidden" onchange="pickPhoto(${jsq(id)}, this.files[0])"></label>
    ${img ? `<button class="btn-line" onclick="removePhoto(${jsq(id)})">${icon('x')}${t('menuPhotoRemove')}</button>` : ''}
    <button class="btn-line danger" onclick="confirmDelete(${jsq(id)})">${icon('trash')}${t('menuDelete')}</button>
    <button class="btn-quiet" onclick="closeSheet()">${t('close')}</button>`);
}
async function pickPhoto(id, file) {
  if (!file) return;
  try {
    const data = await shrinkImage(file);
    updateRecipe(id, r => { r.photo = data; });
    closeSheet(); toast(t('photoAdded'));
  } catch (e) { toast(t('photoTooBig')); }
}
function removePhoto(id) { updateRecipe(id, r => { r.photo = null; }); closeSheet(); }
function confirmDelete(id) {
  const r = recipeById(id); if (!r) return;
  if (!confirm(t('confirmDelete', { x: r.title || t('untitled') }))) return;
  closeSheet();
  deleteRecipe(id);
  go('');
  toast(t('deleted'));
}
