// ===== AJOUTER : une vidéo (lien + légende) =====
// L'import de l'export Instagram est dans import.js ; les captures lues par Claude arrivent à l'étape 5.

const addDraft = { url: '', title: '', caption: '' };

function renderAdd() {
  return `
  <header class="top">
    <button class="round" onclick="goBack('')" aria-label="${t('back')}">${icon('back')}</button>
    <span></span>
  </header>
  <h1 class="big">${esc(t('addTitle')).replace('\n', '<br>')}</h1>
  <div class="pad">
    <button class="big-opt main" onclick="go('import')"><span class="ic">${icon('upload')}</span><span><b>${t('optExport')}</b><small>${t('optExportSub')}</small></span></button>
    <button class="big-opt" disabled><span class="ic">${icon('image')}</span><span><b>${t('optShots')}</b><small>${t('optShotsSub')}</small></span></button>

    <h2 class="h2">${t('optLink')}</h2>
    <p class="muted">${t('optLinkSub')}</p>
    <form class="form" onsubmit="event.preventDefault();createFromForm()">
      <label class="lbl" for="add-url">${t('linkLabel')}</label>
      <div class="inrow">
        <input id="add-url" type="url" inputmode="url" value="${esc(addDraft.url)}" placeholder="${t('linkPh')}" oninput="addDraft.url=this.value" autocomplete="off">
        <button type="button" class="btn small ghost" onclick="pasteLink()">${icon('clip', 'i sm')}${t('paste')}</button>
      </div>
      <label class="lbl" for="add-title">${t('titleLabel')}</label>
      <input id="add-title" value="${esc(addDraft.title)}" placeholder="${t('titlePh')}" oninput="addDraft.title=this.value" autocomplete="off">
      <label class="lbl" for="add-caption">${t('captionLabel')}</label>
      <textarea id="add-caption" rows="5" placeholder="${t('captionPh')}" oninput="addDraft.caption=this.value">${esc(addDraft.caption)}</textarea>
      <button class="btn full">${t('createCard')}</button>
    </form>
  </div>`;
}

// iPhone : la lecture du presse-papiers n'est permise qu'après un geste, d'où ce bouton
async function pasteLink() {
  try {
    const txt = await navigator.clipboard.readText();
    const m = txt.match(/https?:\/\/\S*instagram\.com\/\S+/i);
    if (!m) { toast(t('noLinkInClipboard')); return; }
    addDraft.url = m[0];
    $('#add-url').value = m[0];
  } catch (e) { toast(t('pasteFailed')); }
}

// Crée une fiche « à compléter » ; si la vidéo est déjà là (même code), ouvre la fiche existante
function createRecipeFromInput({ url = '', title = '', caption = '' }) {
  url = url.trim(); caption = caption.trim(); title = title.trim();
  let code = null;
  if (url) {
    code = igCode(url);
    if (!code) return { error: 'badLink' };
    if (recipeById(code.code)) return { duplicate: code.code };
  } else if (!caption) return { error: 'needSomething' };
  const id = code ? code.code : 'm-' + uid();
  const now = Date.now();
  const r = {
    id, url: code ? igUrl(code.kind, code.code) : '', kind: code ? code.kind : '',
    owner: { username: '', name: '' }, caption, hashtags: (caption.match(/#[\p{L}\p{N}_]+/gu) || []).map(h => h.slice(1)),
    source: 'manual', importedAt: now, updatedAt: now,
    status: 'todo', rating: null, redo: false, note: '',
    title: title || '', photo: null, servings: null, prepMin: null, cookMin: null,
    ingredients: [], steps: [], tags: { course: null, cuisine: '', diet: [], season: [], difficulty: null },
    extraction: { model: null, at: null, verdict: 'pending', uncertain: [] },
  };
  saveRecipe(r);
  return { created: id };
}

function createFromForm() {
  const res = createRecipeFromInput(addDraft);
  if (res.error) { toast(t(res.error)); return; }
  Object.assign(addDraft, { url: '', title: '', caption: '' });
  if (res.duplicate) { toast(t('duplicate')); go('r/' + encodeURIComponent(res.duplicate)); return; }
  toast(t('created'));
  go('r/' + encodeURIComponent(res.created));
}
