// ===== LANGUES (français, anglais) =====
// La langue suit le navigateur ; ?lang=fr ou ?lang=en dans l'adresse la force,
// et le choix fait dans le menu est gardé sur l'appareil.
const STRINGS = {
  fr: {
    appName: 'Mon carnet de recettes', homeName: 'Mes recettes',
    loading: 'Ouverture du carnet…',
    tryDemo: 'Essayer sans compte (démo)',
    otherLang: 'English',
    authSubtitle: 'Ton carnet de recettes, avec tes photos, tes notes et tes astuces.',
    login: 'Se connecter', register: 'Créer un compte', createAccount: 'Créer mon carnet',
    firstName: 'Prénom', email: 'E-mail', password: 'Mot de passe',
    passwordHint: '6 caractères minimum.', forgot: 'Mot de passe oublié ?',
    resetNeedEmail: 'Écris ton e-mail ci-dessus, puis appuie de nouveau sur « Mot de passe oublié ».',
    resetSent: 'E-mail envoyé : suis le lien pour choisir un nouveau mot de passe.',
    errCredentials: 'E-mail ou mot de passe incorrect.', errEmailUsed: 'Un compte existe déjà avec cet e-mail : connecte-toi.',
    errEmail: 'Cet e-mail ne semble pas valide.', errNetwork: 'Pas de connexion internet. Réessaie dans un instant.',
    errGeneric: 'Ça n\'a pas marché. Réessaie dans un instant.',
    shareGoneTitle: 'Ce carnet n\'est plus partagé', shareGoneBody: 'Son ou sa propriétaire a arrêté le partage, ou le lien est incomplet.',
    noConfigTitle: 'Appli pas encore reliée', noConfigBody: 'Le carnet partagé ne peut pas s\'ouvrir tant que l\'appli n\'est pas reliée à sa base de données.',
    loadErrorTitle: 'Le carnet ne s\'ouvre pas', loadErrorBody: 'Vérifie ta connexion, puis recharge la page.',
    sharedTitle: 'Le carnet de {name}', someone: 'quelqu\'un', readOnly: 'lecture seule',
    countOne: '{n} recette', countMany: '{n} recettes',
    shownOne: '{n} recette affichée', shownMany: '{n} recettes affichées',
    demoBar: 'Démo : tu peux tout essayer, rien n\'est enregistré.', demoCreate: 'Créer mon carnet',
    menu: 'Menu', searchPh: 'Une recette, un ingrédient, un tag…',
    all: 'Tout', cat_entree: 'Entrée', cat_plat: 'Plat', cat_dessert: 'Dessert',
    cat_entrees: 'Entrées', cat_plats: 'Plats', cat_desserts: 'Desserts',
    sortBy: 'Trier', sort_recent: 'Les plus récentes', sort_rating: 'Les mieux notées', sort_alpha: 'De A à Z', sort_quick: 'Les plus rapides',
    addRecipe: 'Noter une nouvelle recette',
    emptyTitle: 'Ton carnet attend sa première recette',
    emptyBody: 'Commence par la dernière recette que tu as adorée.',
    addFirst: 'Ajouter ma première recette', emptySharedTitle: 'Ce carnet est encore vide.',
    emptyCat: 'Pas encore de {cat} dans ton carnet.', emptyFilter: 'Aucune recette ne correspond.', clearFilters: 'Tout afficher',
    rating: 'Ma note', ratingOf: 'Note : {n} sur 5',
    notFound: 'Cette recette n\'est plus dans le carnet', backToBook: 'Retour au carnet',
    thermostat: 'th. {n}', cooking: 'de cuisson', prepLine: 'préparation {t}',
    edit: 'Modifier', delete: 'Supprimer',
    ingredients: 'Ingrédients', steps: 'Préparation', notes: 'Mes astuces',
    fewer: 'Moins de parts', more: 'Plus de parts', servingOne: '{n} part', servingMany: '{n} parts',
    unitLabel: 'Quantités', unitWeight: 'Poids', unitCup: 'Verre doseur',
    deleteTitle: 'Supprimer cette recette ?', deleteBody: '« {title} » disparaîtra de ton carnet, et du carnet partagé s\'il l\'est.', deleted: 'Recette supprimée',
    editTitle: 'Modifier la recette', newTitle: 'Nouvelle recette', cancel: 'Annuler', save: 'Enregistrer',
    addPhoto: 'Ajouter une photo', photoHint: 'Jusqu\'à 6 photos. La première sert de couverture.',
    photoMax: '6 photos au maximum.', photoWorking: 'Préparation de la photo…', photoFailed: 'Cette photo n\'a pas pu être lue.',
    makeCover: 'Couverture', cover: 'Couverture', removePhoto: 'Retirer la photo',
    fTitle: 'Nom de la recette', fTitlePh: 'Crumble pommes-poires', fCategory: 'Catégorie',
    fTags: 'Tags', fTagsPh: 'automne, famille…',
    fServings: 'Parts', fPrep: 'Préparation (min)', fCooking: 'Cuisson',
    fTemp: 'Température (°C)', fCookTime: 'Temps de cuisson (min)',
    fIngPh: '150 g de farine\n100 g de sucre roux\n4 pommes',
    fIngHint: 'Une ligne par ingrédient, quantité en premier (150 g de farine). Une ligne qui finit par « : » devient un intertitre (Pour la pâte :). Les quantités au verre doseur sont calculées toutes seules.',
    pasteBtn: 'Remplir à partir d\'un texte', pasteBtnSub: 'Colle une recette (ChatGPT, site, message) : la fiche se remplit toute seule.',
    pasteTitle: 'Coller une recette', pasteBody: 'Colle le texte complet : titre, ingrédients, étapes, temps… Tu pourras tout vérifier et corriger avant d\'enregistrer.',
    pastePh: 'Colle ta recette ici', pasteFill: 'Remplir la fiche',
    pasteNothing: 'Je n\'ai trouvé ni ingrédients ni étapes dans ce texte. Vérifie qu\'il contient bien la recette entière.',
    pasteDone: 'Fiche remplie : vérifie et ajuste si besoin.',
    pastePromptTitle: 'Astuce pour ChatGPT', pastePromptBody: 'Ajoute cette consigne à ta demande : ChatGPT rendra la recette dans un format que l\'appli lit sans erreur.',
    pastePromptCopy: 'Copier la consigne',
    fStepsPh: 'Préchauffer le four.\nCouper les pommes en dés.',
    fStepsHint: 'Une ligne par étape, numérotées automatiquement.',
    fNotesPh: 'Ce que je changerais la prochaine fois, avec quoi la servir…',
    needTitle: 'Donne un nom à ta recette.', saved: 'Recette enregistrée', added: 'Recette ajoutée au carnet',
    saveFailed: 'L\'enregistrement n\'a pas marché. Vérifie ta connexion et réessaie.',
    install: 'Installer sur mon téléphone', export: 'Télécharger une sauvegarde', importBackup: 'Restaurer une sauvegarde',
    importDone: '{n} recette(s) restaurée(s).', importNone: 'Rien à restaurer : ces recettes sont déjà dans ton carnet.',
    importBad: 'Ce fichier n\'est pas une sauvegarde de My Recipe Book.', signOut: 'Se déconnecter', privacy: 'Confidentialité', deleteAccount: 'Supprimer mon compte',
    deleteBody: 'Ton compte, tes {n} recette(s), leurs photos et le lien de partage seront effacés pour de bon. Pense à télécharger une sauvegarde avant. Pour confirmer, entre ton mot de passe.',
    deleteConfirm: 'Supprimer définitivement', ownBook: 'Créer mon propre carnet',
    shareTitle: 'Prêter mon carnet', shareBody: 'Toute personne qui a le lien peut lire tes recettes, sans pouvoir les modifier.',
    demoNoShare: 'Le partage est disponible avec un compte.', copy: 'Copier', copied: 'Lien copié',
    shareStop: 'Décoche pour arrêter le partage : le lien ne montrera plus rien.',
    installIos: 'Dans Safari, appuie sur le bouton Partager (le carré avec une flèche), puis sur « Sur l\'écran d\'accueil ».',
    installOther: 'Dans le menu du navigateur, choisis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».',
    ok: 'Compris',
  },
  en: {
    appName: 'My Recipe Book', homeName: 'Recipe Book',
    loading: 'Opening your recipe book…',
    tryDemo: 'Try it without an account (demo)',
    otherLang: 'Français',
    authSubtitle: 'Your recipe book, with your photos, notes and tips.',
    login: 'Sign in', register: 'Create an account', createAccount: 'Start my recipe book',
    firstName: 'First name', email: 'Email', password: 'Password',
    passwordHint: 'At least 6 characters.', forgot: 'Forgot your password?',
    resetNeedEmail: 'Type your email above, then tap “Forgot your password?” again.',
    resetSent: 'Email sent: follow the link to choose a new password.',
    errCredentials: 'Wrong email or password.', errEmailUsed: 'There is already an account with this email: sign in instead.',
    errEmail: 'This email doesn\'t look valid.', errNetwork: 'No internet connection. Try again in a moment.',
    errGeneric: 'That didn\'t work. Try again in a moment.',
    shareGoneTitle: 'This recipe book is no longer shared', shareGoneBody: 'Its owner stopped sharing it, or the link is incomplete.',
    noConfigTitle: 'App not connected yet', noConfigBody: 'Shared recipe books can\'t open until the app is connected to its database.',
    loadErrorTitle: 'The recipe book won\'t open', loadErrorBody: 'Check your connection, then reload the page.',
    sharedTitle: '{name}\'s recipe book', someone: 'Someone', readOnly: 'read only',
    countOne: '{n} recipe', countMany: '{n} recipes',
    shownOne: '{n} recipe shown', shownMany: '{n} recipes shown',
    demoBar: 'Demo: try everything, nothing is saved.', demoCreate: 'Start my recipe book',
    menu: 'Menu', searchPh: 'A recipe, an ingredient, a tag…',
    all: 'All', cat_entree: 'Starter', cat_plat: 'Main', cat_dessert: 'Dessert',
    cat_entrees: 'Starters', cat_plats: 'Mains', cat_desserts: 'Desserts',
    sortBy: 'Sort', sort_recent: 'Most recent', sort_rating: 'Best rated', sort_alpha: 'A to Z', sort_quick: 'Quickest',
    addRecipe: 'Write down a new recipe',
    emptyTitle: 'Your recipe book is waiting for its first recipe',
    emptyBody: 'Start with the last recipe you loved.',
    addFirst: 'Add my first recipe', emptySharedTitle: 'This recipe book is still empty.',
    emptyCat: 'No {cat} in your recipe book yet.', emptyFilter: 'No recipe matches.', clearFilters: 'Show everything',
    rating: 'My rating', ratingOf: 'Rated {n} out of 5',
    notFound: 'This recipe is no longer in the book', backToBook: 'Back to the recipe book',
    thermostat: 'gas mark {n}', cooking: 'cooking', prepLine: '{t} prep',
    edit: 'Edit', delete: 'Delete',
    ingredients: 'Ingredients', steps: 'Method', notes: 'My tips',
    fewer: 'Fewer servings', more: 'More servings', servingOne: '{n} serving', servingMany: '{n} servings',
    unitLabel: 'Amounts', unitWeight: 'Weight', unitCup: 'Measuring jug',
    deleteTitle: 'Delete this recipe?', deleteBody: '“{title}” will be removed from your recipe book, and from the shared one if you share it.', deleted: 'Recipe deleted',
    editTitle: 'Edit recipe', newTitle: 'New recipe', cancel: 'Cancel', save: 'Save',
    addPhoto: 'Add a photo', photoHint: 'Up to 6 photos. The first one is the cover.',
    photoMax: '6 photos at most.', photoWorking: 'Preparing the photo…', photoFailed: 'This photo couldn\'t be read.',
    makeCover: 'Cover', cover: 'Cover', removePhoto: 'Remove photo',
    fTitle: 'Recipe name', fTitlePh: 'Apple and pear crumble', fCategory: 'Category',
    fTags: 'Tags', fTagsPh: 'autumn, family…',
    fServings: 'Servings', fPrep: 'Prep (min)', fCooking: 'Cooking',
    fTemp: 'Temperature (°C)', fCookTime: 'Cooking time (min)',
    fIngPh: '150 g flour\n100 g brown sugar\n4 apples',
    fIngHint: 'One ingredient per line, amount first (150 g flour). A line ending with “:” becomes a heading (For the topping:). Measuring-jug amounts are worked out automatically.',
    pasteBtn: 'Fill in from text', pasteBtnSub: 'Paste a recipe (ChatGPT, a website, a message): the card fills itself in.',
    pasteTitle: 'Paste a recipe', pasteBody: 'Paste the whole text: title, ingredients, steps, times… You can check and fix everything before saving.',
    pastePh: 'Paste your recipe here', pasteFill: 'Fill in the card',
    pasteNothing: 'I couldn\'t find ingredients or steps in this text. Check that it contains the whole recipe.',
    pasteDone: 'Card filled in: check it and adjust if needed.',
    pastePromptTitle: 'Tip for ChatGPT', pastePromptBody: 'Add this instruction to your request: ChatGPT will give the recipe in a format the app reads without mistakes.',
    pastePromptCopy: 'Copy the instruction',
    fStepsPh: 'Preheat the oven.\nDice the apples.',
    fStepsHint: 'One step per line, numbered automatically.',
    fNotesPh: 'What I\'d change next time, what to serve it with…',
    needTitle: 'Give your recipe a name.', saved: 'Recipe saved', added: 'Recipe added to your book',
    saveFailed: 'Saving didn\'t work. Check your connection and try again.',
    install: 'Install on my phone', export: 'Download a backup', importBackup: 'Restore a backup',
    importDone: '{n} recipe(s) restored.', importNone: 'Nothing to restore: these recipes are already in your book.',
    importBad: 'This file is not a My Recipe Book backup.', signOut: 'Sign out', privacy: 'Privacy', deleteAccount: 'Delete my account',
    deleteBody: 'Your account, your {n} recipe(s), their photos and the share link will be erased for good. Download a backup first. To confirm, enter your password.',
    deleteConfirm: 'Delete for good', ownBook: 'Start my own recipe book',
    shareTitle: 'Lend my recipe book', shareBody: 'Anyone with the link can read your recipes, without being able to change them.',
    demoNoShare: 'Sharing is available with an account.', copy: 'Copy', copied: 'Link copied',
    shareStop: 'Untick to stop sharing: the link will no longer show anything.',
    installIos: 'In Safari, tap the Share button (the square with an arrow), then “Add to Home Screen”.',
    installOther: 'In your browser\'s menu, choose “Install app” or “Add to Home screen”.',
    ok: 'Got it',
  },
};

function currentLang() {
  const forced = new URLSearchParams(location.search).get('lang');
  if (forced === 'fr' || forced === 'en') return forced;
  try { const saved = localStorage.getItem('mrb-lang'); if (saved === 'fr' || saved === 'en') return saved; } catch (e) {}
  return (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

function t(key, vars) {
  const lang = currentLang();
  let s = (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.fr[key] ?? key;
  if (vars) Object.entries(vars).forEach(([k, v]) => { s = s.replaceAll(`{${k}}`, v); });
  return s;
}

function toggleLang() {
  const next = currentLang() === 'fr' ? 'en' : 'fr';
  try { localStorage.setItem('mrb-lang', next); } catch (e) {}
  const p = new URLSearchParams(location.search);
  p.delete('lang');
  const qs = p.toString().replace(/=(&|$)/g, '$1');
  location.href = location.pathname + (qs ? '?' + qs : '') + location.hash;
}

function applyI18n() {
  const lang = currentLang();
  document.documentElement.lang = lang;
  document.title = t('appName');
  // Nom sous l'icône quand on installe l'appli : lu par Safari (meta) et par Android (manifest)
  const meta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (meta) meta.content = t('homeName');
  const manifest = document.querySelector('link[rel="manifest"]');
  if (manifest) manifest.href = lang === 'fr' ? 'manifest.fr.json' : 'manifest.json';
}
