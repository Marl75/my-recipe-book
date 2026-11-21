// ===== LANGUE (FR / EN) =====
// Même principe que Routine et Collection : langue du téléphone par défaut, ?lang=en|fr pour la forcer,
// choix mémorisé. t('clé', {n: 3}) remplace {n} ; tn('clé', n) choisit le singulier ou le pluriel.
const APP_NAME = 'Cookbook';

const I18N = {
  fr: {
    locale: 'fr-FR', close: 'Fermer', cancel: 'Annuler', save: 'Enregistrer', delete: 'Supprimer', back: 'Retour', more: 'Plus d’options',
    demoBar: 'Démo · recettes d’exemple, gardées dans ce navigateur', resetDemo: 'Remettre la démo à zéro', resetDemoDone: 'Démo remise à zéro',
    account: 'Compte', language: 'Langue', accountDemo: 'Tu es en mode démo : rien n’est envoyé, tout reste dans ce navigateur.',
    navRecipes: 'Recettes', navShopping: 'Courses', navAdd: 'Ajouter',
    // Bibliothèque
    libTitle: 'On mange\nquoi ?', recipeCount_one: '{n} recette', recipeCount_other: '{n} recettes',
    searchPh: 'Plat, ingrédient, compte…', clearSearch: 'Effacer la recherche',
    fridge: 'Avec ce que j’ai', fridgePh: 'Ajoute un ingrédient puis Entrée', fridgeHint: 'Ajoute ce que tu as dans ton frigo : les recettes où il manque le moins passent en premier.',
    removeIng: 'Retirer {x}', haveAll: 'Tu as tout', missing: 'Il manque : {list}', missingMore: '{list} et {n} autres',
    under30: 'Moins de 30 min', filters: 'Filtres', filtersTitle: 'Filtres', resetFilters: 'Tout effacer', showResults_one: 'Voir {n} recette', showResults_other: 'Voir {n} recettes',
    st_todo_n: '{n} à compléter', st_tested_chip: 'Testées', redoChip: 'À refaire',
    featureLabel: 'Pas encore testée', results_one: '{n} résultat', results_other: '{n} résultats',
    emptyTitle: 'Rien ne correspond', emptyText: 'Essaie avec moins de filtres ou un autre mot.',
    noTime: '?',
    // Rangement
    f_course: 'Type de plat', f_cuisine: 'Cuisine', f_diet: 'Régime', f_season: 'Saison', f_difficulty: 'Difficulté', f_status: 'Statut',
    c_main: 'Plat', c_starter: 'Entrée', c_appetizer: 'Apéro', c_dessert: 'Dessert', c_breakfast: 'Petit-déj', c_drink: 'Boisson',
    c_main_pl: 'Plats', c_starter_pl: 'Entrées', c_appetizer_pl: 'Apéros', c_dessert_pl: 'Desserts', c_breakfast_pl: 'Petit-déj', c_drink_pl: 'Boissons',
    d_vegetarian: 'Végé', d_vegan: 'Vegan', d_glutenfree: 'Sans gluten', d_dairyfree: 'Sans lactose',
    s_spring: 'Printemps', s_summer: 'Été', s_autumn: 'Automne', s_winter: 'Hiver',
    l_easy: 'Facile', l_medium: 'Moyen', l_hard: 'Difficile',
    st_todo: 'À compléter', st_ready: 'Prête', st_tested: 'Testée',
    // Fiche
    video: 'La vidéo', prep: 'Prépa', cook: 'Cuisson', total: 'Au total', servings: 'Portions', servingsLess: 'Une portion de moins', servingsMore: 'Une portion de plus',
    ingredients: 'Ingrédients', steps: 'Étapes', stepsN: 'Étapes · {n}', toCheck: 'À vérifier',
    uncertainHint: 'Quantité absente de la légende : Claude n’a rien inventé. Touche la ligne pour la compléter.',
    qtyPrompt: 'Quantité pour {x} (pour {n} portions), par exemple « 2 c. à s. »',
    myReview: 'Mon avis', rateN: 'Noter {n} sur 5', redo: 'À refaire', notePh: 'Ma note : ce que je changerais la prochaine fois…',
    caption: 'Légende Instagram', showCaption: 'Voir la légende', hideCaption: 'Masquer la légende', from: 'par {who}',
    v_video_only: 'La recette n’est que dans la vidéo. Regarde-la, puis complète la fiche ou ajoute des captures.',
    v_comment_to_receive: 'Le compte envoie la recette par message à qui commente. La fiche reste à compléter.',
    v_partial: 'Certaines quantités manquent dans la légende : elles sont marquées « à vérifier ».',
    v_pending: 'Fiche créée avec la légende. Claude la complétera (bientôt) ; en attendant, tu peux l’écrire toi-même.',
    cookBtn: 'Cuisiner', addToList: 'Ajouter aux courses', addedToList: 'Ingrédients ajoutés aux courses',
    noSteps: 'Pas encore d’étapes', noIngredients: 'Pas encore d’ingrédients',
    menuPhoto: 'Ajouter une capture', menuPhotoChange: 'Changer la capture', menuPhotoRemove: 'Retirer la capture', menuDelete: 'Supprimer la fiche',
    confirmDelete: 'Supprimer « {x} » ? La vidéo reste dans tes enregistrements Instagram.', deleted: 'Fiche supprimée',
    photoTooBig: 'Image illisible. Essaie une capture d’écran au format PNG ou JPEG.', photoAdded: 'Capture ajoutée',
    statusSaved: 'Statut : {x}',
    // Mode cuisine
    awakeOn: 'Écran maintenu allumé', awakeOff: 'Pense à laisser l’écran allumé', quitCook: 'Quitter le mode cuisine',
    stepOf: 'Étape {i} sur {n}', next: 'Suivant', prev: 'Étape précédente', finish: 'Terminé',
    timer: 'Minuteur {n} min', timerLeft: '{t}', timerStop: 'Arrêter le minuteur', timerDone: 'Minuteur terminé',
    cookDone: 'Bon appétit. Tu peux noter la recette.',
    // Courses
    shopTitle: 'Courses', shopEmpty: 'Ta liste est vide', shopEmptyText: 'Ouvre une recette et touche le panier pour ajouter ses ingrédients.',
    shopAddPh: 'Ajouter un article', shopFrom: 'Pour', shopClearDone: 'Retirer les articles cochés', shopClearAll: 'Vider la liste',
    confirmClearAll: 'Vider toute la liste de courses ?', removeRecipeFromList: 'Retirer les ingrédients de {x}',
    // Ajouter
    addTitle: 'Ajouter des\nrecettes', optExport: 'Mon export Instagram', optExportSub: 'Toutes tes vidéos enregistrées d’un coup',
    optLink: 'Une vidéo', optLinkSub: 'Le lien, et la légende si tu l’as', optShots: 'Captures d’écran', optShotsSub: 'Quand la recette n’est que dans la vidéo · bientôt',
    soon: 'Bientôt', linkLabel: 'Lien de la vidéo', linkPh: 'https://www.instagram.com/reel/…', paste: 'Coller',
    pasteFailed: 'Le presse-papiers n’est pas accessible : colle le lien à la main.', noLinkInClipboard: 'Pas de lien Instagram dans le presse-papiers.',
    titleLabel: 'Nom de la recette', titlePh: 'Facultatif : Claude le proposera',
    captionLabel: 'Légende', captionPh: 'Copie la légende sur Instagram (… > Copier) et colle-la ici',
    createCard: 'Créer la fiche', badLink: 'Ce n’est pas un lien de publication Instagram.', needSomething: 'Colle au moins un lien ou une légende.',
    duplicate: 'Cette vidéo est déjà dans ta liste : je l’ouvre.', created: 'Fiche créée, à compléter',
    untitled: 'Recette sans nom',
    // Unités (quantité affichée devant)
    u_g: 'g', u_kg: 'kg', u_ml: 'ml', u_cl: 'cl', u_l: 'l', u_tbsp: 'c. à s.', u_tsp: 'c. à c.', u_pinch: 'pincée', u_bunch: 'botte', u_clove: 'gousse', u_can: 'boîte', u_cm: 'cm',
    // Import de l'export Instagram
    impTitle: 'Importer\nmon export',
    impHow1: 'Sur Instagram : Paramètres › Espace Comptes › « Vos informations et autorisations » › « Télécharger vos informations » (ou « Exporter vos informations »).',
    impHow2: 'Ne coche que « Enregistré » parmi les informations, et choisis le format JSON. Instagram t’envoie un lien par e-mail.',
    impHow3: 'Télécharge le .zip reçu et dépose-le ici (ou le fichier saved_collections.json qu’il contient).',
    impDrop: 'Choisir le .zip ou le .json', impReading: 'Lecture du fichier…', impLocal: 'Lu sur ton appareil : rien n’est envoyé',
    impErr_notZip: 'Ce fichier n’est pas un .zip lisible. Retélécharge l’export, ou dépose directement saved_collections.json.',
    impErr_noSaved: 'Pas de collections enregistrées dans ce zip. Vérifie que « Enregistré » était coché dans la demande d’export.',
    impErr_htmlExport: 'Cet export est au format HTML. Redemande-le à Instagram au format JSON.',
    impErr_badJson: 'Ce fichier n’est pas du JSON valide.',
    impErr_postsFile: 'C’est saved_posts.json (tes enregistrements sans les collections). Il faut saved_collections.json, dans le même dossier.',
    impErr_badFormat: 'Ce fichier n’a pas la forme d’un export Instagram (saved_collections.json).',
    impErr_noCollections: 'Aucune collection trouvée dans ce fichier.',
    impErr_unsupported: 'Ce navigateur ne sait pas ouvrir ce zip. Décompresse-le et dépose saved_collections.json.',
    impErr_other: 'Lecture impossible. Réessaie, ou dépose directement saved_collections.json.',
    impCollections_one: '{n} collection', impCollections_other: '{n} collections', impChange: 'Changer',
    impWhich: 'Quelle collection ?', impUpdated: 'Modifiée le {d}', impPick: 'Choisis la collection de tes recettes.',
    impBefore: 'Avant d’importer', impPosts: 'Publications', impAlready: 'Déjà dans Cookbook', impNoLink: 'Sans lien (ignorées)', impNew: 'Nouvelles fiches',
    impWhat: 'Chaque fiche est créée « à compléter », avec la légende, le compte et les hashtags. Le titre vient de la légende en attendant que Claude lise les recettes (prochaine étape).',
    impCreate_one: 'Créer {n} fiche', impCreate_other: 'Créer {n} fiches', impNothing: 'Rien de nouveau à importer',
    impDone_one: '{n} fiche créée', impDone_other: '{n} fiches créées',
    impDoneAlready_one: '{n} déjà là', impDoneAlready_other: '{n} déjà là',
    impDoneNoLink_one: '{n} sans lien, ignorée', impDoneNoLink_other: '{n} sans lien, ignorées',
    impNoLinkList: 'Voir les publications sans lien', impSee: 'Voir les fiches à compléter', impAnother: 'Importer un autre fichier',
    u_pinch_pl: 'pincées', u_bunch_pl: 'bottes', u_clove_pl: 'gousses', u_can_pl: 'boîtes',
  },
  en: {
    locale: 'en-GB', close: 'Close', cancel: 'Cancel', save: 'Save', delete: 'Delete', back: 'Back', more: 'More options',
    demoBar: 'Demo · sample recipes, kept in this browser', resetDemo: 'Reset the demo', resetDemoDone: 'Demo reset',
    account: 'Account', language: 'Language', accountDemo: 'You’re in demo mode: nothing is sent, everything stays in this browser.',
    navRecipes: 'Recipes', navShopping: 'Shopping', navAdd: 'Add',
    libTitle: 'What’s for\ndinner?', recipeCount_one: '{n} recipe', recipeCount_other: '{n} recipes',
    searchPh: 'Dish, ingredient, account…', clearSearch: 'Clear search',
    fridge: 'What I have', fridgePh: 'Add an ingredient, then Enter', fridgeHint: 'Add what’s in your fridge: recipes missing the fewest ingredients come first.',
    removeIng: 'Remove {x}', haveAll: 'You have everything', missing: 'Missing: {list}', missingMore: '{list} and {n} more',
    under30: 'Under 30 min', filters: 'Filters', filtersTitle: 'Filters', resetFilters: 'Clear all', showResults_one: 'Show {n} recipe', showResults_other: 'Show {n} recipes',
    st_todo_n: '{n} to complete', st_tested_chip: 'Tested', redoChip: 'Make again',
    featureLabel: 'Not tried yet', results_one: '{n} result', results_other: '{n} results',
    emptyTitle: 'Nothing matches', emptyText: 'Try fewer filters or another word.',
    noTime: '?',
    f_course: 'Course', f_cuisine: 'Cuisine', f_diet: 'Diet', f_season: 'Season', f_difficulty: 'Difficulty', f_status: 'Status',
    c_main: 'Main', c_starter: 'Starter', c_appetizer: 'Nibbles', c_dessert: 'Dessert', c_breakfast: 'Breakfast', c_drink: 'Drink',
    c_main_pl: 'Mains', c_starter_pl: 'Starters', c_appetizer_pl: 'Nibbles', c_dessert_pl: 'Desserts', c_breakfast_pl: 'Breakfast', c_drink_pl: 'Drinks',
    d_vegetarian: 'Veggie', d_vegan: 'Vegan', d_glutenfree: 'Gluten-free', d_dairyfree: 'Dairy-free',
    s_spring: 'Spring', s_summer: 'Summer', s_autumn: 'Autumn', s_winter: 'Winter',
    l_easy: 'Easy', l_medium: 'Medium', l_hard: 'Hard',
    st_todo: 'To complete', st_ready: 'Ready', st_tested: 'Tested',
    video: 'The video', prep: 'Prep', cook: 'Cook', total: 'Total', servings: 'Servings', servingsLess: 'One serving less', servingsMore: 'One serving more',
    ingredients: 'Ingredients', steps: 'Steps', stepsN: 'Steps · {n}', toCheck: 'To check',
    uncertainHint: 'Amount missing from the caption: Claude didn’t make one up. Tap the line to fill it in.',
    qtyPrompt: 'Amount of {x} (for {n} servings), for example “2 tbsp”',
    myReview: 'My review', rateN: 'Rate {n} out of 5', redo: 'Make again', notePh: 'My note: what I’d change next time…',
    caption: 'Instagram caption', showCaption: 'Show the caption', hideCaption: 'Hide the caption', from: 'by {who}',
    v_video_only: 'The recipe is only in the video. Watch it, then complete the card or add screenshots.',
    v_comment_to_receive: 'The account sends the recipe by message to people who comment. The card stays to complete.',
    v_partial: 'Some amounts are missing from the caption: they’re marked “to check”.',
    v_pending: 'Card created with the caption. Claude will complete it (soon); meanwhile you can write it yourself.',
    cookBtn: 'Cook', addToList: 'Add to shopping list', addedToList: 'Ingredients added to the shopping list',
    noSteps: 'No steps yet', noIngredients: 'No ingredients yet',
    menuPhoto: 'Add a screenshot', menuPhotoChange: 'Change the screenshot', menuPhotoRemove: 'Remove the screenshot', menuDelete: 'Delete the card',
    confirmDelete: 'Delete “{x}”? The video stays in your Instagram saved posts.', deleted: 'Card deleted',
    photoTooBig: 'Couldn’t read this image. Try a PNG or JPEG screenshot.', photoAdded: 'Screenshot added',
    statusSaved: 'Status: {x}',
    awakeOn: 'Screen kept on', awakeOff: 'Remember to keep the screen on', quitCook: 'Leave cooking mode',
    stepOf: 'Step {i} of {n}', next: 'Next', prev: 'Previous step', finish: 'Done',
    timer: 'Timer {n} min', timerLeft: '{t}', timerStop: 'Stop the timer', timerDone: 'Timer done',
    cookDone: 'Enjoy. You can rate the recipe.',
    shopTitle: 'Shopping', shopEmpty: 'Your list is empty', shopEmptyText: 'Open a recipe and tap the basket to add its ingredients.',
    shopAddPh: 'Add an item', shopFrom: 'For', shopClearDone: 'Remove checked items', shopClearAll: 'Clear the list',
    confirmClearAll: 'Clear the whole shopping list?', removeRecipeFromList: 'Remove the ingredients of {x}',
    addTitle: 'Add\nrecipes', optExport: 'My Instagram export', optExportSub: 'All your saved videos at once',
    optLink: 'One video', optLinkSub: 'The link, and the caption if you have it', optShots: 'Screenshots', optShotsSub: 'When the recipe is only in the video · soon',
    soon: 'Soon', linkLabel: 'Video link', linkPh: 'https://www.instagram.com/reel/…', paste: 'Paste',
    pasteFailed: 'Can’t read the clipboard: paste the link by hand.', noLinkInClipboard: 'No Instagram link in the clipboard.',
    titleLabel: 'Recipe name', titlePh: 'Optional: Claude will suggest one',
    captionLabel: 'Caption', captionPh: 'Copy the caption on Instagram (… > Copy) and paste it here',
    createCard: 'Create the card', badLink: 'That’s not an Instagram post link.', needSomething: 'Paste at least a link or a caption.',
    duplicate: 'This video is already in your list: opening it.', created: 'Card created, to complete',
    untitled: 'Untitled recipe',
    u_g: 'g', u_kg: 'kg', u_ml: 'ml', u_cl: 'cl', u_l: 'l', u_tbsp: 'tbsp', u_tsp: 'tsp', u_pinch: 'pinch', u_bunch: 'bunch', u_clove: 'clove', u_can: 'can', u_cm: 'cm',
    impTitle: 'Import my\nexport',
    impHow1: 'On Instagram: Settings › Accounts Centre › “Your information and permissions” › “Download your information” (or “Export your information”).',
    impHow2: 'Tick only “Saved” in the information list, and choose the JSON format. Instagram emails you a link.',
    impHow3: 'Download the .zip and drop it here (or the saved_collections.json file inside it).',
    impDrop: 'Choose the .zip or .json', impReading: 'Reading the file…', impLocal: 'Read on your device: nothing is sent',
    impErr_notZip: 'This isn’t a readable .zip. Download the export again, or drop saved_collections.json directly.',
    impErr_noSaved: 'No saved collections in this zip. Check that “Saved” was ticked in the export request.',
    impErr_htmlExport: 'This export is in HTML format. Request it again from Instagram in JSON format.',
    impErr_badJson: 'This file isn’t valid JSON.',
    impErr_postsFile: 'This is saved_posts.json (your saved posts without collections). You need saved_collections.json, in the same folder.',
    impErr_badFormat: 'This file doesn’t look like an Instagram export (saved_collections.json).',
    impErr_noCollections: 'No collections found in this file.',
    impErr_unsupported: 'This browser can’t open this zip. Unzip it and drop saved_collections.json.',
    impErr_other: 'Couldn’t read it. Try again, or drop saved_collections.json directly.',
    impCollections_one: '{n} collection', impCollections_other: '{n} collections', impChange: 'Change',
    impWhich: 'Which collection?', impUpdated: 'Updated {d}', impPick: 'Choose the collection with your recipes.',
    impBefore: 'Before importing', impPosts: 'Posts', impAlready: 'Already in Cookbook', impNoLink: 'No link (skipped)', impNew: 'New cards',
    impWhat: 'Each card is created “to complete”, with the caption, account and hashtags. The title comes from the caption until Claude reads the recipes (next step).',
    impCreate_one: 'Create {n} card', impCreate_other: 'Create {n} cards', impNothing: 'Nothing new to import',
    impDone_one: '{n} card created', impDone_other: '{n} cards created',
    impDoneAlready_one: '{n} already there', impDoneAlready_other: '{n} already there',
    impDoneNoLink_one: '{n} without a link, skipped', impDoneNoLink_other: '{n} without a link, skipped',
    impNoLinkList: 'Show posts without a link', impSee: 'See the cards to complete', impAnother: 'Import another file',
    u_pinch_pl: 'pinches', u_bunch_pl: 'bunches', u_clove_pl: 'cloves', u_can_pl: 'cans',
  },
};

const LANG_KEY = 'cookbook-lang';
let currentLang = 'fr';
try {
  const urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang === 'en' || urlLang === 'fr') localStorage.setItem(LANG_KEY, urlLang);
  const saved = localStorage.getItem(LANG_KEY);
  currentLang = saved === 'en' || saved === 'fr' ? saved
    : ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
} catch (e) {}

function t(key, params) {
  let str = I18N[currentLang][key] ?? I18N.fr[key] ?? key;
  if (params) Object.entries(params).forEach(([k, v]) => { str = str.split(`{${k}}`).join(v); });
  return str;
}
// Pluriel : en français 0 et 1 sont au singulier, en anglais seul 1 l'est
function tn(key, n, params) {
  const one = currentLang === 'fr' ? n <= 1 : n === 1;
  return t(key + (one ? '_one' : '_other'), { n, ...params });
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}

function setLanguage(lang) {
  if (lang === currentLang) return;
  currentLang = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  applyTranslations();
  if (typeof onLanguageChange === 'function') onLanguageChange();
}
