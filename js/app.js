// ===== ÉCRANS =====
// Navigation par l'adresse (#r/ID recette, #edit/ID modifier, #new nouvelle recette, rien = carnet),
// pour que le bouton retour du téléphone fonctionne. Chaque écran est redessiné en entier.

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const CATS = ['entree', 'plat', 'dessert'];

const ui = {
  cat: 'all', tag: null, q: '', sort: 'recent',
  unitMode: 'g',          // 'g' ou 'cup' (verre doseur)
  servings: {},           // parts choisies par recette (non enregistré)
  draft: null,            // formulaire en cours
};
try { ui.unitMode = localStorage.getItem('mrb-unit') === 'cup' ? 'cup' : 'g'; } catch (e) {}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function route() {
  const h = location.hash.replace(/^#/, '');
  if (h.startsWith('r/')) return { name: 'recipe', id: decodeURIComponent(h.slice(2)) };
  if (h.startsWith('edit/')) return { name: 'edit', id: decodeURIComponent(h.slice(5)) };
  if (h === 'new') return { name: 'edit', id: null };
  return { name: 'library' };
}

function go(hash) {
  if (location.hash === hash || (!hash && !location.hash)) render();
  else location.hash = hash;
}

function render() {
  const view = $('#view');
  document.body.classList.toggle('is-demo', Store.mode === 'demo');
  if (!Store.ready) { view.innerHTML = `<div class="center-msg"><p>${t('loading')}</p></div>`; return; }
  if (Store.error === 'shareGone') { view.innerHTML = messageScreen(t('shareGoneTitle'), t('shareGoneBody')); return; }
  if (Store.error === 'noConfig') { view.innerHTML = messageScreen(t('noConfigTitle'), t('noConfigBody')); return; }
  if (Store.error === 'load') { view.innerHTML = messageScreen(t('loadErrorTitle'), t('loadErrorBody')); return; }
  if (Store.mode === 'account' && !Store.user) { renderAuth(view); return; }
  const r = route();
  if (r.name === 'recipe') renderRecipe(view, r.id);
  else if (r.name === 'edit' && !Store.readOnly) renderEditor(view, r.id);
  else renderLibrary(view);
}

function messageScreen(title, body) {
  return `<div class="center-msg"><h1>${esc(title)}</h1><p>${esc(body)}</p>
    <a class="btn ghost" href="?demo">${t('tryDemo')}</a></div>`;
}

// ---------- Connexion ----------
let authTab = 'login';
function renderAuth(view) {
  const reg = authTab === 'register';
  view.innerHTML = `<div class="auth">
    <div class="auth-card">
      <h1 class="brand">${t('appName')}</h1>
      <p class="auth-sub">${t('authSubtitle')}</p>
      <div class="seg" role="tablist">
        <button type="button" class="${reg ? '' : 'on'}" data-tab="login">${t('login')}</button>
        <button type="button" class="${reg ? 'on' : ''}" data-tab="register">${t('register')}</button>
      </div>
      <form id="auth-form" class="form">
        <p class="form-error" id="auth-error" hidden></p>
        ${reg ? `<label class="field"><span>${t('firstName')}</span><input id="auth-name" maxlength="40" autocomplete="given-name"></label>` : ''}
        <label class="field"><span>${t('email')}</span><input id="auth-email" type="email" required autocomplete="email"></label>
        <label class="field"><span>${t('password')}</span><input id="auth-password" type="password" required minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}"><small>${reg ? t('passwordHint') : ''}</small></label>
        <button class="btn primary wide" type="submit">${reg ? t('createAccount') : t('login')}</button>
        ${reg ? '' : `<button class="btn ghost wide" type="button" id="auth-reset">${t('forgot')}</button>`}
      </form>
      <div class="auth-foot"><a href="?demo">${t('tryDemo')}</a><a href="privacy-policy.html">${t('privacy')}</a><button type="button" class="link" id="auth-lang">${t('otherLang')}</button></div>
    </div></div>`;
  $$('[data-tab]', view).forEach(b => b.onclick = () => { authTab = b.dataset.tab; render(); });
  $('#auth-lang', view).onclick = toggleLang;
  const err = msg => { const e = $('#auth-error'); e.textContent = msg; e.hidden = !msg; };
  $('#auth-form', view).onsubmit = async ev => {
    ev.preventDefault();
    err('');
    const email = $('#auth-email').value.trim(), pw = $('#auth-password').value;
    try {
      if (reg) await signUp(email, pw, ($('#auth-name').value || '').trim());
      else await signIn(email, pw);
    } catch (e) { err(authError(e)); }
  };
  const reset = $('#auth-reset', view);
  if (reset) reset.onclick = async () => {
    const email = $('#auth-email').value.trim();
    if (!email) { err(t('resetNeedEmail')); return; }
    try { await resetPassword(email); toast(t('resetSent')); } catch (e) { err(authError(e)); }
  };
}

function authError(e) {
  const code = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return t('errCredentials');
  if (/email-already-in-use/.test(code)) return t('errEmailUsed');
  if (/weak-password/.test(code)) return t('passwordHint');
  if (/invalid-email/.test(code)) return t('errEmail');
  if (/network/.test(code)) return t('errNetwork');
  return t('errGeneric');
}

// ---------- Carnet ----------
function totalMin(r) { return (Number(r.prepMin) || 0) + (Number(r.cookMin) || 0); }

function matches(r) {
  if (ui.cat !== 'all' && r.category !== ui.cat) return false;
  if (ui.tag && !(r.tags || []).includes(ui.tag)) return false;
  if (ui.q) {
    const hay = norm([r.title, (r.tags || []).join(' '), r.ingredients, r.notes].join(' '));
    return norm(ui.q).split(/\s+/).filter(Boolean).every(w => hay.includes(w));
  }
  return true;
}

function sorted(list) {
  const by = {
    recent: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
    rating: (a, b) => (b.rating || 0) - (a.rating || 0) || (b.createdAt || 0) - (a.createdAt || 0),
    alpha: (a, b) => a.title.localeCompare(b.title, currentLang()),
    quick: (a, b) => (totalMin(a) || 9999) - (totalMin(b) || 9999),
  };
  return [...list].sort(by[ui.sort] || by.recent);
}

function topTags() {
  const count = new Map();
  Store.recipes.forEach(r => (r.tags || []).forEach(tg => count.set(tg, (count.get(tg) || 0) + 1)));
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(e => e[0]);
}

function bookTitle() {
  if (Store.readOnly) return t('sharedTitle', { name: Store.book.ownerName || t('someone') });
  return t('appName');
}

function renderLibrary(view) {
  const all = Store.recipes;
  const list = sorted(all.filter(matches));
  const tags = topTags().slice(0, 12);
  const catChip = (id, label) => `<button type="button" class="chip ${ui.cat === id ? 'on' : ''}" data-cat="${id}">${label}</button>`;
  const countText = t(all.length === 1 ? 'countOne' : 'countMany', { n: all.length });
  view.innerHTML = `
  ${Store.mode === 'demo' ? `<div class="demo-bar"><span>${t('demoBar')}</span>${FIREBASE_CONFIG ? `<a href="./">${t('demoCreate')}</a>` : ''}</div>` : ''}
  <header class="band"><div class="band-in">
    <div class="band-top">
      <div class="band-title">
        <h1 class="brand">${esc(bookTitle())}</h1>
        <p>${countText}${Store.readOnly ? ` · <span class="ro">${t('readOnly')}</span>` : ''}</p>
      </div>
      <button type="button" class="icon-btn" id="open-menu" aria-label="${t('menu')}">${icon('menu')}</button>
    </div>
    <label class="search">${icon('search')}<input id="q" type="search" placeholder="${t('searchPh')}" value="${esc(ui.q)}" autocomplete="off"></label>
  </div></header>
  <div class="filters">
    <div class="chips" role="toolbar">
      ${catChip('all', t('all'))}${CATS.map(c => catChip(c, t('cat_' + c + 's'))).join('')}
      ${tags.length ? '<span class="chip-sep" aria-hidden="true"></span>' : ''}
      ${tags.map(tg => `<button type="button" class="chip tag ${ui.tag === tg ? 'on' : ''}" data-tag="${esc(tg)}">#${esc(tg)}</button>`).join('')}
    </div>
    <div class="toolbar">
      <span class="result-count">${list.length !== all.length ? t(list.length === 1 ? 'shownOne' : 'shownMany', { n: list.length }) : ''}</span>
      <label class="sort"><span class="sr">${t('sortBy')}</span>
        <select id="sort">${['recent', 'rating', 'alpha', 'quick'].map(s => `<option value="${s}" ${ui.sort === s ? 'selected' : ''}>${t('sort_' + s)}</option>`).join('')}</select>
      </label>
    </div>
  </div>
  <main class="grid-wrap">
    ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : emptyState(all.length)}
  </main>
  ${Store.readOnly ? '' : `<a class="fab" href="#new" aria-label="${t('addRecipe')}">${icon('plus')}</a>`}`;

  const q = $('#q', view);
  q.oninput = () => { ui.q = q.value; refreshGrid(); };
  $$('[data-cat]', view).forEach(b => b.onclick = () => { ui.cat = b.dataset.cat; render(); });
  $$('[data-tag]', view).forEach(b => b.onclick = () => { ui.tag = ui.tag === b.dataset.tag ? null : b.dataset.tag; render(); });
  $('#sort', view).onchange = e => { ui.sort = e.target.value; render(); };
  $('#open-menu', view).onclick = openMenu;
}

// Pendant la frappe, on ne redessine que la grille (le champ garde le clavier ouvert)
function refreshGrid() {
  const all = Store.recipes;
  const list = sorted(all.filter(matches));
  $('.grid-wrap').innerHTML = list.length ? `<div class="grid">${list.map(card).join('')}</div>` : emptyState(all.length);
  $('.result-count').textContent = list.length !== all.length ? t(list.length === 1 ? 'shownOne' : 'shownMany', { n: list.length }) : '';
}

function emptyState(total) {
  if (!total) {
    if (Store.readOnly) return `<div class="empty"><h2>${t('emptySharedTitle')}</h2></div>`;
    return `<div class="empty"><h2>${t('emptyTitle')}</h2><p>${t('emptyBody')}</p><a class="btn primary" href="#new">${t('addFirst')}</a></div>`;
  }
  const label = ui.cat !== 'all' ? t('cat_' + ui.cat + 's').toLowerCase() : null;
  return `<div class="empty"><h2>${label && !ui.q && !ui.tag ? t('emptyCat', { cat: label }) : t('emptyFilter')}</h2>
    <button type="button" class="btn ghost" id="clear-filters">${t('clearFilters')}</button></div>`;
}

document.addEventListener('click', e => {
  if (e.target.closest('#clear-filters')) { ui.cat = 'all'; ui.tag = null; ui.q = ''; render(); }
});

function card(r) {
  const time = formatMinutes(totalMin(r));
  const meta = [r.rating ? `<span class="star">★</span> ${r.rating}` : '', time].filter(Boolean).join(' · ');
  const cat = CATS.includes(r.category) ? r.category : null;
  return `<a class="card" href="#r/${encodeURIComponent(r.id)}">
    <div class="ph ${r.thumb ? '' : 'ph-empty c-' + (cat || 'none')}">
      ${r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy">` : `<span>${esc(r.title)}</span>`}
      ${cat ? `<span class="badge c-${cat}">${t('cat_' + cat)}</span>` : ''}
    </div>
    <b>${esc(r.title)}</b>
    ${meta ? `<small>${meta}</small>` : ''}
  </a>`;
}

// ---------- Recette ----------
function stars(n, interactive) {
  return `<span class="stars ${interactive ? 'can-rate' : ''}" ${interactive ? `role="radiogroup" aria-label="${t('rating')}"` : `aria-label="${t('ratingOf', { n: n || 0 })}"`}>` +
    [1, 2, 3, 4, 5].map(i => interactive
      ? `<button type="button" data-rate="${i}" class="${i <= n ? 'full' : ''}" aria-label="${i}">★</button>`
      : `<i class="${i <= n ? 'full' : ''}">★</i>`).join('') + '</span>';
}

function renderRecipe(view, id) {
  const r = Store.byId(id);
  if (!r) { view.innerHTML = `<div class="center-msg"><h1>${t('notFound')}</h1><a class="btn ghost" href="#">${t('backToBook')}</a></div>`; return; }
  const lang = currentLang();
  const base = Number(r.servings) || null;
  const servings = ui.servings[id] || base;
  const factor = base && servings ? servings / base : 1;
  const items = parseIngredients(r.ingredients);
  const steps = parseSteps(r.steps);
  const hasEq = items.some(i => equivalence(i, 1, lang));
  const cup = ui.unitMode === 'cup' && hasEq;
  const cat = CATS.includes(r.category) ? r.category : null;
  const th = thermostat(r.temp);

  const ingLine = i => {
    const eq = equivalence(i, factor, lang);
    const qty = scaleLabel(i, factor, lang);
    if (cup && eq) {
      const label = eq.value ? `${formatQty(eq.value, 'mL', lang)} mL` : eq.text;
      return `<li><span class="q">${esc(label)}</span> ${esc(i.rest)}</li>`;
    }
    return `<li>${qty ? `<span class="q">${esc(qty)}</span> ${esc(i.rest)}` : esc(i.rest)}</li>`;
  };
  // Chaque intertitre (« Pour la pâte ») ouvre son propre bloc sur deux colonnes,
  // pour qu'un groupe ne soit jamais coupé entre deux colonnes
  const blocks = [];
  items.forEach(i => {
    if (i.kind === 'group' || !blocks.length) blocks.push({ title: i.kind === 'group' ? i.text : null, items: [] });
    if (i.kind === 'item') blocks[blocks.length - 1].items.push(i);
  });
  const ingHtml = blocks.filter(b => b.title || b.items.length).map(b =>
    `${b.title ? `<p class="ing-group">${esc(b.title)}</p>` : ''}<ul class="ing2">${b.items.map(ingLine).join('')}</ul>`).join('');

  let n = 0;
  const stepHtml = steps.map(s => s.kind === 'group'
    ? `<li class="group">${esc(s.text)}</li>`
    : `<li><b>${++n}</b><span>${esc(s.text)}</span></li>`).join('');

  const cook = [];
  if (r.temp) cook.push(`<div class="cook-item">${icon('temp')}<div><b>${esc(r.temp)} °C</b><small>${th ? t('thermostat', { n: th }) : ''}</small></div></div>`);
  if (r.cookMin) cook.push(`<div class="cook-item">${icon('clock')}<div><b>${esc(formatMinutes(r.cookMin, lang))}</b><small>${t('cooking')}</small></div></div>`);

  view.innerHTML = `<article class="recipe">
    <div class="topbar" id="rtop">
      <a class="icon-btn" href="#" aria-label="${t('backToBook')}">${icon('back')}</a>
      <span class="topbar-title">${esc(r.title)}</span>
      ${Store.readOnly ? '' : `<div class="topbar-actions">
        <a class="icon-btn" href="#edit/${encodeURIComponent(r.id)}" aria-label="${t('edit')}">${icon('edit')}</a>
        <button type="button" class="icon-btn" id="del" aria-label="${t('delete')}">${icon('trash')}</button></div>`}
    </div>
    ${(r.photoIds || []).length ? `<div class="gallery" id="gallery">${r.photoIds.map((pid, k) => `<div class="slide" data-pid="${esc(pid)}">${k === 0 && r.thumb ? `<img src="${esc(r.thumb)}" alt="">` : ''}</div>`).join('')}</div>
      ${r.photoIds.length > 1 ? `<div class="dots">${r.photoIds.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</div>` : ''}` : '<div class="no-photo"></div>'}
    <div class="rbody">
      <div class="rhead">
        <div class="kick">${cat ? `<span class="badge-in c-${cat}">${t('cat_' + cat)}</span>` : '<span></span>'}${stars(r.rating || 0, !Store.readOnly)}</div>
        <h1>${esc(r.title)}</h1>
        ${(r.tags || []).length || r.prepMin ? `<p class="tags">${[...(r.tags || []).map(tg => '#' + esc(tg)), r.prepMin ? esc(t('prepLine', { t: formatMinutes(r.prepMin, lang) })) : ''].filter(Boolean).join(' · ')}</p>` : ''}
        ${cook.length ? `<div class="cook">${cook.join('<span class="sep"></span>')}</div>` : ''}
      </div>
      ${items.length ? `<section class="ing">
        <div class="h-sc"><h2>${t('ingredients')}</h2>
          ${base ? `<span class="serv"><button type="button" data-serv="-1" aria-label="${t('fewer')}">−</button><span>${t(servings === 1 ? 'servingOne' : 'servingMany', { n: servings })}</span><button type="button" data-serv="1" aria-label="${t('more')}">+</button></span>` : ''}
        </div>
        ${hasEq ? `<div class="unit-row"><span>${t('unitLabel')}</span><span class="unit" role="group"><button type="button" data-unit="g" class="${cup ? '' : 'on'}">${t('unitWeight')}</button><button type="button" data-unit="cup" class="${cup ? 'on' : ''}">${t('unitCup')}</button></span></div>` : ''}
        <div class="ing-blocks">${ingHtml}</div>
      </section>` : ''}
      ${steps.length ? `<section class="steps-sec"><div class="h-sc"><h2>${t('steps')}</h2></div><ol class="steps">${stepHtml}</ol></section>` : ''}
      ${r.notes ? `<section class="note"><h2>${t('notes')}</h2><p>${esc(r.notes).replace(/\n/g, '<br>')}</p></section>` : ''}
    </div>
  </article>`;
  window.scrollTo(0, 0);
  onScrollTopbar();

  $$('[data-serv]', view).forEach(b => b.onclick = () => {
    ui.servings[id] = Math.max(1, Math.min(50, servings + Number(b.dataset.serv)));
    keepScroll(() => renderRecipe(view, id));
  });
  $$('[data-unit]', view).forEach(b => b.onclick = () => {
    ui.unitMode = b.dataset.unit;
    try { localStorage.setItem('mrb-unit', ui.unitMode); } catch (e) {}
    keepScroll(() => renderRecipe(view, id));
  });
  $$('[data-rate]', view).forEach(b => b.onclick = () => {
    const val = Number(b.dataset.rate) === r.rating ? 0 : Number(b.dataset.rate);
    saveRecipe({ ...r, rating: val }, (r.photoIds || []).map(pid => ({ id: pid })));
  });
  const del = $('#del', view);
  if (del) del.onclick = () => confirmSheet(t('deleteTitle'), t('deleteBody', { title: r.title }), t('delete'), () => { deleteRecipe(id); go(''); toast(t('deleted')); });
  loadGallery(view, r);
}

// En haut de la fiche, les boutons flottent sur la photo ; dès qu'on descend,
// la barre prend un fond et le nom de la recette, pour ne plus passer sur le texte
function onScrollTopbar() {
  const bar = $('#rtop');
  if (bar) bar.classList.toggle('scrolled', window.scrollY > 120);
}
window.addEventListener('scroll', onScrollTopbar, { passive: true });

function keepScroll(fn) {
  const y = window.scrollY;
  fn();
  window.scrollTo(0, y);
  onScrollTopbar();
}

async function loadGallery(view, r) {
  const g = $('#gallery', view);
  if (!g) return;
  for (const slide of $$('.slide', g)) {
    const data = await photoData(slide.dataset.pid).catch(() => null);
    if (data && slide.isConnected) slide.innerHTML = `<img src="${esc(data)}" alt="">`;
  }
  const dots = $$('.dots i', view);
  if (dots.length) g.onscroll = () => {
    const k = Math.round(g.scrollLeft / g.clientWidth);
    dots.forEach((d, i) => d.classList.toggle('on', i === k));
  };
}

// ---------- Formulaire ----------
function renderEditor(view, id) {
  const existing = id ? Store.byId(id) : null;
  if (id && !existing) { go(''); return; }
  if (!ui.draft || ui.draft.forId !== id) {
    const r = existing || { title: '', category: 'plat', tags: [], rating: 0, servings: 4, prepMin: '', cookMin: '', temp: '', ingredients: '', steps: '', notes: '' };
    ui.draft = { forId: id, r: { ...r, tags: [...(r.tags || [])] }, photos: (r.photoIds || []).map(pid => ({ id: pid })) };
  }
  const d = ui.draft, r = d.r;
  const known = topTags().filter(tg => !r.tags.includes(tg)).slice(0, 10);
  const th = thermostat(r.temp);
  view.innerHTML = `<form class="editor" id="editor" novalidate>
    <div class="topbar solid">
      <button type="button" class="btn ghost small" id="cancel">${t('cancel')}</button>
      <h1>${existing ? t('editTitle') : t('newTitle')}</h1>
      <button type="submit" class="btn primary small">${t('save')}</button>
    </div>
    <div class="editor-body">
      <button type="button" class="paste-open" id="paste-open">${icon('paste')}<span><b>${t('pasteBtn')}</b><small>${t('pasteBtnSub')}</small></span></button>
      <section class="photos-field">
        <div class="photo-strip" id="photo-strip"></div>
        <label class="add-photo">${icon('camera')}<span>${t('addPhoto')}</span><input type="file" id="photo-input" accept="image/*" multiple hidden></label>
        <small>${t('photoHint')}</small>
      </section>
      <label class="field"><span>${t('fTitle')}</span><input id="f-title" required maxlength="120" value="${esc(r.title)}" placeholder="${t('fTitlePh')}"></label>
      <div class="field"><span>${t('fCategory')}</span>
        <div class="seg cat-seg">${CATS.map(c => `<button type="button" data-fcat="${c}" class="${r.category === c ? 'on' : ''}">${t('cat_' + c)}</button>`).join('')}</div></div>
      <div class="field"><span>${t('rating')}</span>${stars(r.rating || 0, true)}</div>
      <label class="field"><span>${t('fTags')}</span>
        <div class="tag-input" id="tag-box">${r.tags.map(tg => `<button type="button" class="chip on" data-rmtag="${esc(tg)}">#${esc(tg)} ×</button>`).join('')}<input id="f-tag" placeholder="${t('fTagsPh')}" maxlength="30" enterkeyhint="done"></div>
        ${known.length ? `<div class="tag-suggest">${known.map(tg => `<button type="button" class="chip" data-addtag="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>` : ''}
      </label>
      <div class="field-row">
        <label class="field"><span>${t('fServings')}</span><input id="f-servings" type="number" inputmode="numeric" min="1" max="50" value="${esc(r.servings)}"></label>
        <label class="field"><span>${t('fPrep')}</span><input id="f-prep" type="number" inputmode="numeric" min="0" max="2000" value="${esc(r.prepMin)}" placeholder="min"></label>
      </div>
      <fieldset class="cook-field">
        <legend>${t('fCooking')}</legend>
        <div class="field-row">
          <label class="field"><span>${t('fTemp')}</span><input id="f-temp" type="number" inputmode="numeric" min="0" max="300" value="${esc(r.temp)}" placeholder="°C"><small id="th-hint">${th ? t('thermostat', { n: th }) : ''}</small></label>
          <label class="field"><span>${t('fCookTime')}</span><input id="f-cook" type="number" inputmode="numeric" min="0" max="2000" value="${esc(r.cookMin)}" placeholder="min"></label>
        </div>
      </fieldset>
      <label class="field"><span>${t('ingredients')}</span>
        <textarea id="f-ing" rows="8" placeholder="${t('fIngPh')}">${esc(r.ingredients)}</textarea>
        <small>${t('fIngHint')}</small>
      </label>
      <label class="field"><span>${t('steps')}</span>
        <textarea id="f-steps" rows="8" placeholder="${t('fStepsPh')}">${esc(r.steps)}</textarea>
        <small>${t('fStepsHint')}</small>
      </label>
      <label class="field"><span>${t('notes')}</span><textarea id="f-notes" rows="3" placeholder="${t('fNotesPh')}">${esc(r.notes)}</textarea></label>
      <p class="form-error" id="ed-error" hidden></p>
    </div>
  </form>`;

  const sync = () => {
    r.title = $('#f-title').value;
    r.servings = $('#f-servings').value;
    r.prepMin = $('#f-prep').value;
    r.temp = $('#f-temp').value;
    r.cookMin = $('#f-cook').value;
    r.ingredients = $('#f-ing').value;
    r.steps = $('#f-steps').value;
    r.notes = $('#f-notes').value;
  };
  // Sur le formulaire, pas sur #view : l'écouteur disparaît avec lui (sinon la recherche de la bibliothèque plante)
  $('#editor', view).oninput = e => {
    sync();
    if (e.target.id === 'f-temp') { const n = thermostat(r.temp); $('#th-hint').textContent = n ? t('thermostat', { n }) : ''; }
  };
  // Un tag tapé mais pas encore validé est gardé quand le formulaire se redessine ou s'enregistre
  const takePendingTag = () => { const el = $('#f-tag'); if (el && el.value.trim()) { addTag(el.value); el.value = ''; } };
  const rerender = () => { sync(); takePendingTag(); keepScroll(() => renderEditor(view, id)); };
  $$('[data-fcat]', view).forEach(b => b.onclick = () => { r.category = b.dataset.fcat; rerender(); });
  $$('[data-rate]', view).forEach(b => b.onclick = () => { r.rating = Number(b.dataset.rate) === r.rating ? 0 : Number(b.dataset.rate); rerender(); });
  $$('[data-rmtag]', view).forEach(b => b.onclick = () => { r.tags = r.tags.filter(x => x !== b.dataset.rmtag); rerender(); });
  $$('[data-addtag]', view).forEach(b => b.onclick = () => { addTag(b.dataset.addtag); rerender(); });
  const tagIn = $('#f-tag', view);
  const commitTag = () => { if (tagIn.value.trim()) { addTag(tagIn.value); rerender(); $('#f-tag').focus(); } };
  tagIn.onkeydown = e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commitTag(); } };
  function addTag(v) {
    const tg = v.replace(/^#/, '').replace(/,/g, '').trim().toLowerCase();
    if (tg && !r.tags.includes(tg) && r.tags.length < 15) r.tags.push(tg);
  }

  $('#cancel', view).onclick = () => { ui.draft = null; go(existing ? '#r/' + encodeURIComponent(id) : ''); };
  $('#photo-input', view).onchange = async e => {
    const files = [...e.target.files].slice(0, 6 - d.photos.length);
    if (!files.length) { if (d.photos.length >= 6) toast(t('photoMax')); return; }
    toast(t('photoWorking'));
    for (const f of files) {
      try { d.photos.push({ data: await compressPhoto(f) }); }
      catch (err) { toast(t('photoFailed'), true); }
    }
    drawPhotos();
  };
  drawPhotos();
  $('#paste-open', view).onclick = () => openPasteSheet(found => {
    sync(); takePendingTag();
    ['title', 'category', 'servings', 'prepMin', 'cookMin', 'temp', 'ingredients', 'steps', 'notes'].forEach(k => {
      if (found[k] != null && found[k] !== '') r[k] = found[k];
    });
    found.tags.forEach(addTag);
    keepScroll(() => renderEditor(view, id));
    window.scrollTo(0, 0);
  });

  function drawPhotos() {
    const strip = $('#photo-strip');
    strip.innerHTML = d.photos.map((p, k) => `<div class="pthumb ${k ? '' : 'cover'}" data-k="${k}">
      <img alt="" ${p.data ? `src="${esc(p.data)}"` : ''}>
      ${k ? `<button type="button" class="pcover" data-cover="${k}">${t('makeCover')}</button>` : `<span class="pcover is">${t('cover')}</span>`}
      <button type="button" class="prm" data-rmphoto="${k}" aria-label="${t('removePhoto')}">×</button></div>`).join('');
    d.photos.forEach(async (p, k) => {
      if (p.data) return;
      const data = p.id ? await photoData(p.id).catch(() => null) : null;
      const img = $(`.pthumb[data-k="${k}"] img`, strip);
      if (img && data) img.src = data;
    });
    $$('[data-rmphoto]', strip).forEach(b => b.onclick = () => { d.photos.splice(Number(b.dataset.rmphoto), 1); drawPhotos(); });
    $$('[data-cover]', strip).forEach(b => b.onclick = () => { const [p] = d.photos.splice(Number(b.dataset.cover), 1); d.photos.unshift(p); drawPhotos(); });
  }

  $('#editor', view).onsubmit = async e => {
    e.preventDefault();
    sync(); takePendingTag();
    const errBox = $('#ed-error');
    if (!r.title.trim()) { errBox.textContent = t('needTitle'); errBox.hidden = false; $('#f-title').focus(); return; }
    const num = v => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
    const clean = {
      ...(existing || {}),
      id: existing ? existing.id : null,
      title: r.title.trim(), category: r.category, tags: r.tags, rating: r.rating || 0,
      servings: num(r.servings), prepMin: num(r.prepMin), cookMin: num(r.cookMin), temp: num(r.temp),
      ingredients: r.ingredients.trim(), steps: r.steps.trim(), notes: r.notes.trim(),
    };
    try {
      const newId = await saveRecipe(clean, d.photos);
      ui.draft = null;
      toast(existing ? t('saved') : t('added'));
      go('#r/' + encodeURIComponent(newId));
    } catch (err) {
      console.error(err);
      errBox.textContent = t('saveFailed'); errBox.hidden = false;
    }
  };
}

// ---------- Coller une recette ----------
// Un copier-coller suffit : le texte est lu sur place (js/paste.js), sans IA ni envoi.
// La consigne optionnelle aide ChatGPT à rendre un texte que l'appli lit sans erreur.
function openPasteSheet(onFill) {
  const lang = currentLang();
  const s = openSheet(`<h2>${t('pasteTitle')}</h2>
    <p class="sheet-text">${t('pasteBody')}</p>
    <textarea id="paste-text" class="paste-area" rows="9" placeholder="${t('pastePh')}"></textarea>
    <p class="form-error" id="paste-error" hidden></p>
    <button type="button" class="btn primary wide" id="paste-fill">${t('pasteFill')}</button>
    <details class="paste-tip"><summary>${t('pastePromptTitle')}</summary>
      <p>${t('pastePromptBody')}</p>
      <pre id="paste-prompt">${esc(PASTE_PROMPT[lang])}</pre>
      <button type="button" class="btn ghost small" id="paste-copy">${t('pastePromptCopy')}</button>
    </details>`);
  const area = $('#paste-text', s);
  setTimeout(() => area.focus(), 250);
  $('#paste-copy', s).onclick = async () => {
    try { await navigator.clipboard.writeText(PASTE_PROMPT[lang]); toast(t('copied')); }
    catch (e) { const r = document.createRange(); r.selectNodeContents($('#paste-prompt', s)); getSelection().removeAllRanges(); getSelection().addRange(r); }
  };
  $('#paste-fill', s).onclick = () => {
    const found = parseRecipeText(area.value);
    if (!area.value.trim() || (!found.ingredients && !found.steps)) {
      const err = $('#paste-error', s); err.textContent = t('pasteNothing'); err.hidden = false; return;
    }
    closeSheet();
    onFill(found);
    toast(t('pasteDone'));
  };
}

// ---------- Menu, partage, installation ----------
function openMenu() {
  const lines = [];
  if (Store.mode === 'account') {
    const name = Store.user.displayName || '';
    lines.push(`<div class="menu-who"><b>${esc(name || Store.user.email)}</b>${name ? `<small>${esc(Store.user.email)}</small>` : ''}</div>`);
  }
  if (!Store.readOnly) lines.push(shareBlock());
  lines.push(`<button type="button" class="menu-item" id="m-install">${icon('phone')}<span>${t('install')}</span></button>`);
  if (Store.mode === 'account') lines.push(`<button type="button" class="menu-item" id="m-export">${icon('download')}<span>${t('export')}</span></button>`);
  if (Store.mode === 'account') lines.push(`<label class="menu-item" id="m-import">${icon('upload')}<span>${t('importBackup')}</span><input type="file" accept="application/json,.json" hidden></label>`);
  lines.push(`<button type="button" class="menu-item" id="m-lang">${icon('globe')}<span>${t('otherLang')}</span></button>`);
  if (Store.mode === 'account') lines.push(`<button type="button" class="menu-item" id="m-out">${icon('out')}<span>${t('signOut')}</span></button>`);
  if (Store.mode === 'account') lines.push(`<a class="menu-item" href="privacy-policy.html">${icon('book')}<span>${t('privacy')}</span></a>`);
  if (Store.mode === 'account') lines.push(`<button type="button" class="menu-item" id="m-delete">${icon('trash')}<span>${t('deleteAccount')}</span></button>`);
  if (Store.readOnly) lines.push(`<a class="menu-item" href="./">${icon('book')}<span>${t('ownBook')}</span></a>`);
  const sheet = openSheet(`<h2>${t('menu')}</h2>${lines.join('')}`);
  bindShare(sheet);
  $('#m-lang', sheet).onclick = toggleLang;
  $('#m-install', sheet).onclick = () => { closeSheet(); installHelp(); };
  const out = $('#m-out', sheet);
  if (out) out.onclick = () => { closeSheet(); signOut(); };
  const del = $('#m-delete', sheet);
  if (del) del.onclick = openDeleteAccount;
  const exp = $('#m-export', sheet);
  if (exp) exp.onclick = async () => {
    const data = await exportBackup();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `my-recipe-book-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const imp = $('#m-import input', sheet);
  if (imp) imp.onchange = async () => {
    const file = imp.files[0];
    if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { data = null; }
    try {
      const { added } = await importBackup(data);
      closeSheet();
      toast(added ? t('importDone', { n: added }) : t('importNone'));
    } catch (e) {
      console.error(e);
      toast(e.message === 'not a backup' ? t('importBad') : t('saveFailed'), true);
    }
  };
}

function openDeleteAccount() {
  const s = openSheet(`<h2>${t('deleteAccount')}</h2>
    <p class="sheet-text">${t('deleteBody', { n: Store.recipes.length })}</p>
    <form id="del-form" class="form">
      <p class="form-error" id="del-error" hidden></p>
      <label class="field"><span>${t('password')}</span><input id="del-pw" type="password" required autocomplete="current-password"></label>
      <button class="btn danger wide" type="submit">${t('deleteConfirm')}</button>
      <button class="btn ghost wide" type="button" data-close>${t('cancel')}</button>
    </form>`);
  $('#del-pw', s).focus();
  $('#del-form', s).onsubmit = async e => {
    e.preventDefault();
    const btn = $('.btn.danger', s), box = $('#del-error', s);
    btn.disabled = true; box.hidden = true;
    try { await deleteAccount($('#del-pw', s).value); }
    catch (err) {
      console.error(err);
      box.textContent = authError(err); box.hidden = false; btn.disabled = false;
    }
  };
}

function shareBlock() {
  const on = !!(Store.book && Store.book.shared);
  const demo = Store.mode === 'demo';
  return `<section class="share-box">
    <label class="switch-row"><span><b>${t('shareTitle')}</b><small>${t('shareBody')}</small></span>
      <input type="checkbox" id="share-toggle" ${on ? 'checked' : ''} ${demo ? 'disabled' : ''}><i class="switch" aria-hidden="true"></i></label>
    ${demo ? `<p class="hint">${t('demoNoShare')}</p>` : ''}
    ${on && !demo ? `<div class="share-link"><input id="share-url" readonly value="${esc(shareLink())}"><button type="button" class="btn primary small" id="share-copy">${t('copy')}</button></div>
      <p class="hint">${t('shareStop')}</p>` : ''}
  </section>`;
}

function bindShare(sheet) {
  const tog = $('#share-toggle', sheet);
  if (tog) tog.onchange = async () => {
    try { await setShared(tog.checked); } catch (e) { console.error(e); toast(t('saveFailed'), true); }
    const box = $('.share-box', sheet);
    box.outerHTML = shareBlock();
    bindShare(sheet);
  };
  const copy = $('#share-copy', sheet);
  if (copy) copy.onclick = async () => {
    const input = $('#share-url', sheet);
    try { await navigator.clipboard.writeText(input.value); toast(t('copied')); }
    catch (e) { input.select(); }
  };
}

let installEvent = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; });

function installHelp() {
  if (installEvent) { installEvent.prompt(); installEvent = null; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  openSheet(`<h2>${t('install')}</h2><p class="sheet-text">${ios ? t('installIos') : t('installOther')}</p>
    <button type="button" class="btn primary wide" data-close>${t('ok')}</button>`);
}

// ---------- Fenêtres du bas, confirmation, messages ----------
function openSheet(html) {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(wrap);
  wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
  requestAnimationFrame(() => wrap.classList.add('open'));
  return $('.sheet', wrap);
}

function closeSheet() { $$('.sheet-wrap').forEach(w => w.remove()); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

function confirmSheet(title, body, action, onYes) {
  const s = openSheet(`<h2>${esc(title)}</h2><p class="sheet-text">${esc(body)}</p>
    <div class="sheet-actions"><button type="button" class="btn ghost" data-close>${t('cancel')}</button><button type="button" class="btn danger" id="yes">${esc(action)}</button></div>`);
  $('#yes', s).onclick = () => { closeSheet(); onYes(); };
}

let toastTimer = null;
function toast(msg, isError) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg;
  el.className = 'show' + (isError ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 2600);
}

// ---------- Icônes (traits, couleur du texte) ----------
const ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  temp: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 11v6"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/>',
  knife: '<path d="M4 20L18 6c1.5-1.5 3 0 1.5 1.5L10 17"/><path d="M4 20l3-1"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3.5 3 13.5 0 17M12 3.5c-3 3.5-3 13.5 0 17"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  paste: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
};
function icon(name) {
  return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
}

// ---------- Démarrage ----------
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#edit') && location.hash !== '#new') ui.draft = null; closeSheet(); render(); });
Store.onChange(() => {
  // Pendant la saisie d'une recette, une mise à jour venue d'un autre appareil ne doit pas effacer le formulaire
  if (route().name === 'edit' && $('#editor')) return;
  if (route().name === 'library' && document.activeElement && document.activeElement.id === 'q') { refreshGrid(); return; }
  if (route().name === 'recipe' && $('.recipe')) { keepScroll(render); return; }
  render();
});
applyI18n();
startStore();
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
