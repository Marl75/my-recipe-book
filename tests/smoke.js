// ===== TEST DE NON-RÉGRESSION (mode démo uniquement) =====
// Ouvrir l'appli avec ?demo&smoke : parcourt les écrans et les actions, affiche le résultat
// et le met dans window.SMOKE_RESULT. Refuse de tourner hors du mode démo.
(async () => {
  if (!DEMO) { console.error('Test refusé : uniquement en mode démo (?demo).'); return; }
  const wait = (ms = 80) => new Promise(r => setTimeout(r, ms));
  const results = [], errors = [];
  window.addEventListener('error', e => errors.push(String(e.message)));
  window.addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
  const realConfirm = window.confirm, realPrompt = window.prompt;
  window.confirm = () => true;
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
  async function step(name, fn) {
    try { await fn(); results.push({ name, ok: true }); }
    catch (e) { results.push({ name, ok: false, err: e.message }); }
  }
  const nav = async path => { go(path); await wait(); };
  const tiles = () => $$('#lib-results .tile');
  const resetUI = () => {
    UI.q = ''; UI.quick.clear(); UI.course = null; Object.values(UI.facets).forEach(s => s.clear());
    UI.fridgeOn = false; UI.fridge = []; UI.servings = {};
  };

  // Le test vérifie des textes français : il part du français et remet la langue d'origine à la fin
  const startLang = currentLang;
  if (currentLang !== 'fr') setLanguage('fr');

  await step('Démarrage et 20 recettes', async () => {
    Backend.reset(); resetUI(); await nav('');
    ok(Data.recipes.length === 20, `${Data.recipes.length} recettes au lieu de 20`);
    ok($('h1.big') && $('.count').textContent === '20 recettes', 'en-tête de la bibliothèque');
    ok($('.feature') && tiles().length === 19, `grille : ${tiles().length} tuiles + mise en avant`);
    ok($('.tile.todo .pill.warn'), 'tuile « à compléter » absente');
  });

  await step('Recherche plein texte', async () => {
    onSearch('lentilles'); await wait();
    const titles = tiles().map(x => x.textContent);
    ok(tiles().length === 2 && titles.some(x => x.includes('Dahl')) && titles.some(x => x.includes('Salade')), 'recherche « lentilles » : ' + tiles().length);
    onSearch('creme coco'); await wait(); // sans accents, plusieurs mots
    ok(tiles().length >= 1, 'recherche sans accents');
    onSearch('@introuvable'); await wait();
    ok($('#lib-results .empty'), 'état vide absent');
    onSearch(''); await wait();
  });

  await step('Pastilles et filtres combinés', async () => {
    toggleQuick('under30'); await wait();
    ok(tiles().length > 0 && filteredRecipes().every(r => totalMin(r) <= 30), 'moins de 30 min');
    setCourse('main'); await wait();
    ok(filteredRecipes().every(r => r.tags.course === 'main' && totalMin(r) <= 30), 'plat + moins de 30 min');
    toggleQuick('under30'); setCourse('main'); await wait();
    toggleQuick('todo'); await wait();
    ok(filteredRecipes().length === 4 && filteredRecipes().every(r => r.status === 'todo'), 'à compléter : ' + filteredRecipes().length);
    toggleQuick('todo'); await wait();
    openFilters(); await wait();
    ok($('#sheet .fgroup') && !$('#sheet').classList.contains('hidden'), 'panneau des filtres');
    toggleFacet('diet', 'vegan'); await wait();
    ok(filteredRecipes().length > 0 && filteredRecipes().every(r => r.tags.diet.includes('vegan')), 'filtre vegan');
    ok($('#sheet .sheet-actions .btn:not(.ghost)').textContent.includes(String(filteredRecipes().length)), 'compteur du panneau');
    clearFacets(); closeSheet(); await wait(250);
    ok(filteredRecipes().length === 20, 'filtres non effacés');
  });

  await step('Avec ce que j’ai', async () => {
    toggleFridge(); await wait();
    ok($('#fridge-in'), 'champ ingrédients absent');
    addFridge('courgette'); addFridge('feta'); addFridge('Feta'); render(); await wait();
    ok(UI.fridge.length === 2, 'doublon d’ingrédient accepté');
    const first = tiles()[0];
    ok(first && first.textContent.includes('Frittata'), 'la frittata devrait venir en premier : ' + (first && first.textContent.slice(0, 40)));
    ok(first.querySelector('.match') && first.querySelector('.match').textContent.startsWith('Il manque'), 'ingrédients manquants non affichés');
    ok(!tiles().some(x => x.textContent.includes('Cookies')), 'recette sans aucun ingrédient commun affichée');
    removeFridge(0); toggleFridge(); resetUI(); render(); await wait();
  });

  await step('Fiche : portions et quantités', async () => {
    await nav('r/DmChicken03');
    ok($('h1.title').textContent.includes('Poulet rôti'), 'titre de la fiche');
    ok($('.by a.pillbtn').getAttribute('href').startsWith('https://www.instagram.com/reel/'), 'lien vers la vidéo');
    ok($('.notice'), 'explication des champs incertains');
    const garlic = () => $$('.ings li').find(li => li.textContent.includes('Ail')).querySelector('.q').textContent;
    ok(garlic() === '6 gousses', 'ail : ' + garlic());
    changeServings('DmChicken03', 1); changeServings('DmChicken03', 1); await wait();
    ok($('#serv-val').textContent === '6', 'portions');
    ok(garlic() === '9 gousses', 'ail pour 6 : ' + garlic());
    ok($$('.ings li').some(li => li.textContent.includes('150 g') && li.textContent.includes('Olives')), 'olives pour 6');
    ok($('.ings li.unsure') && $('.hint'), 'ligne « à vérifier »');
    setIngTab('DmChicken03', 'steps'); await wait();
    ok($$('.steps li').length === 5 && $('.steps .tm'), 'étapes et minuteurs');
    setIngTab('DmChicken03', 'ing'); await wait();
  });

  await step('Fiche : compléter une quantité, statut, note', async () => {
    window.prompt = () => '1 c. à s.';
    const idx = recipeById('DmChicken03').ingredients.findIndex(i => i.uncertain);
    fixQty('DmChicken03', idx); await wait();
    const ing = recipeById('DmChicken03').ingredients[idx];
    ok(ing.qty === 1 && ing.unit === 'tbsp' && !ing.uncertain, 'quantité complétée : ' + JSON.stringify(ing));
    ok(parseQty('½ c. à c.').unit === 'tsp' && parseQty('150 g').qty === 150 && parseQty('2 gousses').unit === 'clove', 'lecture des quantités');
    setRating('DmChicken03', 4); await wait();
    let r = recipeById('DmChicken03');
    ok(r.rating === 4 && r.status === 'tested', 'note : la recette passe en « testée »');
    ok($$('.stars button.on').length === 4, 'étoiles affichées');
    setRedo('DmChicken03', true); setNote('DmChicken03', '  Moins de sel  '); await wait();
    r = recipeById('DmChicken03');
    ok(r.redo && r.note === 'Moins de sel', 'à refaire et note');
    setStatus('DmChicken03', 'ready'); await wait();
    ok(recipeById('DmChicken03').status === 'ready' && $('.statusbar button.st-ready'), 'statut');
  });

  await step('Fiche « à compléter »', async () => {
    await nav('r/DmShaksh07');
    ok($('.notice.warn').textContent.includes('message'), 'raison « commente pour recevoir »');
    ok($('.cta .btn:not(.sq)').disabled, '« Cuisiner » devrait être désactivé sans étapes');
    toggleCaption('DmShaksh07'); await wait();
    ok($('.caption').textContent.includes('RECETTE'), 'légende');
  });

  await step('Liste de courses', async () => {
    Backend.putShopping([]);
    UI.servings.DmChicken03 = 6;
    addRecipeToShopping('DmChicken03'); addRecipeToShopping('DmLentil01a');
    addRecipeToShopping('DmLentil01a'); // une deuxième fois : pas de double compte
    await nav('shopping');
    const row = name => $$('.shop-row').find(b => b.querySelector('.n').textContent === name);
    ok(row('Ail') && row('Ail').querySelector('.q').textContent === '11 gousses', 'ail fusionné : ' + (row('Ail') && row('Ail').querySelector('.q').textContent));
    ok($$('.chip.removable').length === 2, 'recettes de la liste');
    addManualItem('papier cuisson'); addManualItem('Papier cuisson'); await wait();
    ok(Data.shopping.filter(i => i.manual).length === 1 && row('Papier cuisson'), 'article ajouté à la main');
    toggleItem(row('Ail').closest('li') && Data.shopping.find(i => i.name === 'Ail').key); await wait();
    ok(row('Ail').classList.contains('done'), 'article coché');
    clearDone(); await wait();
    ok(!row('Ail'), 'articles cochés retirés');
    removeRecipeFromShopping('DmLentil01a'); await wait();
    ok(!row('Lentilles corail') && row('Olives vertes') && row('Papier cuisson'), 'retrait d’une recette');
    UI.servings = {};
  });

  await step('Mode cuisine', async () => {
    startCook('DmChicken03'); await wait();
    ok($('.cook') && $('.cook-n').textContent === '1' && $$('.cook .bars i').length === 5, 'première étape');
    ok($('.cook-foot .btn.sq').disabled, 'pas d’étape avant la première');
    cookMove(1); cookMove(1); await wait();
    ok($('.cook-n').textContent === '3' && $('#timer-btn'), 'étape 3 et son minuteur');
    toggleTimer(70); await wait(300);
    ok(cookTimer && $('#timer-btn').classList.contains('running'), 'minuteur lancé');
    toggleTimer(70); await wait();
    ok(!cookTimer, 'minuteur arrêté');
    $$('.pill-c')[0].click(); await wait();
    ok($$('.pill-c')[0].classList.contains('done'), 'ingrédient coché');
    cookMove(5); await wait();
    ok($('.cook-n').textContent === '5' && $('.cook-foot .btn:not(.sq)').textContent === t('finish'), 'dernière étape');
    finishCook('DmChicken03'); await wait();
    ok(route().name === 'recipe', 'retour à la fiche');
  });

  await step('Ajouter une vidéo', async () => {
    await nav('add');
    ok($('#add-url') && $('#add-caption'), 'formulaire');
    let res = createRecipeFromInput({ url: 'https://www.instagram.com/reel/TestAbc123/?igsh=xyz', caption: 'Pâtes au citron #pasta #quick' });
    ok(res.created === 'TestAbc123', 'fiche créée : ' + JSON.stringify(res));
    const r = recipeById('TestAbc123');
    ok(r.status === 'todo' && r.url === 'https://www.instagram.com/reel/TestAbc123/' && r.hashtags.join() === 'pasta,quick', 'contenu de la fiche');
    ok(createRecipeFromInput({ url: 'https://instagram.com/p/TestAbc123' }).duplicate === 'TestAbc123', 'doublon non détecté');
    ok(createRecipeFromInput({ url: 'https://www.instagram.com/someone/reel/DmCurry06vv/' }).duplicate === 'DmCurry06vv', 'doublon (lien avec compte)');
    ok(createRecipeFromInput({ url: 'https://example.com/recette' }).error === 'badLink', 'mauvais lien accepté');
    ok(createRecipeFromInput({}).error === 'needSomething', 'formulaire vide accepté');
    res = createRecipeFromInput({ caption: 'Une recette copiée sans lien' });
    ok(res.created && res.created.startsWith('m-'), 'fiche sans lien');
    await nav('');
    ok(Data.recipes.length === 22 && $('.count').textContent === '22 recettes', 'compteur après ajout');
  });

  await step('Supprimer une fiche', async () => {
    addRecipeToShopping('DmGnocchi04');
    await nav('r/TestAbc123');
    confirmDelete('TestAbc123'); await wait();
    ok(!recipeById('TestAbc123') && route().name === 'library', 'fiche supprimée');
    deleteRecipe('DmGnocchi04'); await wait();
    ok(!Data.shopping.some(it => it.parts.some(p => p.recipeId === 'DmGnocchi04')), 'ingrédients d’une fiche supprimée restés dans les courses');
  });

  await step('Import de l’export Instagram', async () => {
    // Faux export, avec l'encodage cassé des vrais (UTF-8 relu comme du Latin-1)
    const broken = s => unescape(encodeURIComponent(s));
    const post = (url, caption, user) => ({ title: '', dict: [
      ...(url ? [{ label: 'URL', value: url, href: url }] : []),
      { label: 'Caption', value: broken(caption) }, { label: 'Title', value: '' },
      { dict: [{ dict: [{ label: 'Name', value: '#dessert' }], title: '' }], title: 'Hashtags' },
      { dict: [{ dict: [{ label: 'URL', value: '' }, { label: 'Name', value: '' }, { label: 'Username', value: user }], title: '' }], title: 'Owner' },
      { dict: [], title: 'Brand partner' }] });
    const coll = (name, ts, posts) => ({ timestamp: ts, media: [], label_values: [{ label: 'Name', value: broken(name) },
      { label: 'Type', value: 'Default' }, { label: 'Update time', timestamp_value: ts }, { dict: posts }] });
    const json = JSON.stringify([
      coll('Sport', 1780000000, [post('https://www.instagram.com/reel/SportZZ999/', 'Gainage', 'coach.test')]),
      coll('Idées repas', 1785000000, [
        post('https://www.instagram.com/reel/FakeSmoke01/', 'Crème brûlée 🍮 en 10 min\n4 jaunes, 50 g de sucre', 'sucre.test'),
        post('https://www.instagram.com/reel/DmCurry06vv/', 'Déjà dans la démo', 'wok.test'),
        post('', 'Publication sans lien', 'x.test')]),
    ]);
    const file = new File([json], 'saved_collections.json', { type: 'application/json' });
    await nav('add');
    ok($('.big-opt.main') && !$('.big-opt.main').disabled, 'option « export » désactivée');
    $('.big-opt.main').click(); await wait();
    ok(route().name === 'import' && $('.drop'), 'écran d’import');
    await onImportFile(new File(['pas du json'], 'saved_collections.json')); await wait();
    ok(importState.status === 'error' && $('.notice.warn'), 'erreur de fichier non affichée');
    await onImportFile(file); await wait();
    ok(importState.status === 'ready' && $$('.radio').length === 2, 'collections listées');
    ok($('.radio.on') && $('.radio.on').textContent.includes('Idées repas'), 'la collection de recettes devrait être proposée');
    // Publications, déjà présentes, sans lien, nouvelles
    const sum = $$('.sum b').map(b => b.textContent).join();
    ok(sum === '3,1,1,1', 'résumé : ' + sum);
    runImport(); await wait();
    const r = recipeById('FakeSmoke01');
    ok(r && r.status === 'todo' && r.title === 'Crème brûlée en 10 min' && r.caption.startsWith('Crème brûlée 🍮'), 'fiche importée : ' + (r && r.title));
    ok(r.owner.username === 'sucre.test' && r.hashtags.join() === 'dessert' && r.source === 'export', 'compte et hashtags');
    ok($('.done-box') && $('.done-box').textContent.includes('1 fiche créée') && $('.nolink'), 'résultat de l’import');
    resetImport(); await onImportFile(file); await wait(); // relancer avec le même export
    ok($('.btn.full').disabled && $('.sum .tot b').textContent === '0', 'un second import ne devrait rien créer');
    showImported(); await wait();
    ok(UI.quick.has('todo') && tiles().some(x => x.textContent.includes('Crème brûlée')), 'fiches à compléter après l’import');
    resetUI(); resetImport(); deleteRecipe('FakeSmoke01'); await nav('');
  });

  await step('Anglais', async () => {
    setLanguage('en'); await nav('');
    ok($('h1.big').textContent.startsWith('What’s for') && recipeById('DmLentil01a').title === 'Red lentil dahl with coconut milk', 'textes et recettes en anglais');
    await nav('r/DmLentil01a');
    ok($$('.ings li').some(li => li.textContent.includes('2 cloves')), 'unités en anglais');
    setLanguage('fr'); await nav('');
    ok($('.count').textContent === '20 recettes', 'retour au français');
  });

  await step('Panneau du compte', async () => {
    openAccount(); await wait();
    ok($$('#sheet .seg button').length === 2, 'choix de la langue');
    closeSheet(); await wait(250);
  });

  await step('Aucune erreur JavaScript', async () => { ok(!errors.length, errors.join(' | ')); });

  window.confirm = realConfirm; window.prompt = realPrompt;
  Backend.reset(); resetUI(); go('');
  if (currentLang !== startLang) setLanguage(startLang);
  const failed = results.filter(r => !r.ok);
  window.SMOKE_RESULT = { passed: results.length - failed.length, total: results.length, failed };
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:auto 8px 100px 8px;z-index:99;padding:12px 14px;border-radius:14px;font:14px/1.4 sans-serif;background:' + (failed.length ? '#FF8A7A' : '#6CCB8E') + ';color:#0E0E0E;max-height:50vh;overflow:auto';
  box.innerHTML = `<b>Test : ${results.length - failed.length} / ${results.length} OK</b>` + failed.map(f => `<div>✗ ${esc(f.name)} : ${esc(f.err)}</div>`).join('');
  document.body.appendChild(box);
  console.log('SMOKE', JSON.stringify(window.SMOKE_RESULT));
})();
