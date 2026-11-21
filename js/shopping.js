// ===== LISTE DE COURSES =====
// Un article par ingrédient et par unité : « 400 g de feta » pour deux recettes qui en demandent 150 et 250.
// Chaque article garde la part de chaque recette, pour pouvoir retirer une recette de la liste.

const itemKey = (canonical, unit) => `${canonical}|${unit || ''}`;
const itemQty = it => it.parts.some(p => p.qty != null) ? it.parts.reduce((s, p) => s + (p.qty || 0), 0) : null;

function addRecipeToShopping(id) {
  const r = recipeById(id); if (!r) return;
  const serv = servingsOf(r);
  const items = JSON.parse(JSON.stringify(Data.shopping));
  for (const ing of r.ingredients || []) {
    const key = itemKey(ing.canonical, ing.unit);
    const qty = scaleQty(ing.qty, ing.unit, r.servings, serv);
    let it = items.find(x => x.key === key);
    if (!it) { it = { key, name: ing.name, unit: ing.unit || '', parts: [], done: false }; items.push(it); }
    const part = it.parts.find(p => p.recipeId === id);
    if (part) part.qty = qty; else it.parts.push({ recipeId: id, qty });
    it.done = false;
  }
  Backend.putShopping(items);
  toast(t('addedToList'));
}

function renderShopping() {
  const items = Data.shopping;
  const recipeIds = [...new Set(items.flatMap(it => it.parts.map(p => p.recipeId)))].filter(recipeById);
  const sorted = [...items].sort((a, b) => a.done - b.done || a.name.localeCompare(b.name, currentLang));
  return `
  <header class="top">
    <span class="brand">${icon('logo', 'i brand-mark')}${APP_NAME}</span>
    <button class="round" onclick="openAccount()" aria-label="${t('account')}">${icon('user')}</button>
  </header>
  <h1 class="big">${t('shopTitle')}</h1>
  ${recipeIds.length ? `<div class="chips wrap pad-x"><span class="chips-label">${t('shopFrom')}</span>${recipeIds.map(id => {
    const r = recipeById(id);
    return `<span class="chip on removable"><button class="link-plain" onclick="go('r/${esc(id)}')">${esc(r.title)}</button>
      <button onclick="removeRecipeFromShopping(${jsq(id)})" aria-label="${esc(t('removeRecipeFromList', { x: r.title }))}">${icon('x', 'i xs')}</button></span>`;
  }).join('')}</div>` : ''}
  <form class="shop-add" onsubmit="event.preventDefault();addManualItem(this.item.value);this.item.value=''">
    <input name="item" placeholder="${t('shopAddPh')}" autocomplete="off" enterkeyhint="done">
    <button class="round accent" aria-label="${t('shopAddPh')}">${icon('plus')}</button>
  </form>
  ${items.length ? `<ul class="shop">${sorted.map(it => {
    const q = itemQty(it);
    const qty = q == null ? '' : [fmtQty(q), unitLabel(it.unit, q)].filter(Boolean).join(' ');
    return `<li><button class="shop-row ${it.done ? 'done' : ''}" aria-pressed="${it.done}" onclick="toggleItem(${jsq(it.key)})">
      <span class="box">${icon('check', 'i xs')}</span><span class="n">${esc(it.name)}</span><span class="q">${esc(qty)}</span></button></li>`;
  }).join('')}</ul>
  <div class="shop-actions">
    ${items.some(i => i.done) ? `<button class="btn ghost" onclick="clearDone()">${t('shopClearDone')}</button>` : ''}
    <button class="btn-quiet" onclick="clearAll()">${t('shopClearAll')}</button>
  </div>` : `<div class="empty"><b>${t('shopEmpty')}</b><p>${t('shopEmptyText')}</p></div>`}`;
}

function toggleItem(key) {
  Backend.putShopping(Data.shopping.map(it => it.key === key ? { ...it, done: !it.done } : it));
}
function addManualItem(v) {
  v = v.trim(); if (!v) return;
  const key = itemKey(norm(v), '');
  if (Data.shopping.some(it => it.key === key)) return;
  Backend.putShopping([...Data.shopping, { key, name: cap(v), unit: '', parts: [], done: false, manual: true }]);
}
function removeRecipeFromShopping(id) {
  Backend.putShopping(Data.shopping.map(it => ({ ...it, parts: it.parts.filter(p => p.recipeId !== id) }))
    .filter(it => it.parts.length || it.manual));
}
function clearDone() { Backend.putShopping(Data.shopping.filter(it => !it.done)); }
function clearAll() { if (confirm(t('confirmClearAll'))) Backend.putShopping([]); }
