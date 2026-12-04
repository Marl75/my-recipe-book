// ===== DONNÉES : mode démo, compte Firebase, carnet partagé =====
// Firestore :
//   users/{uid}                    { bookId, name }
//   books/{bookId}                 { owner, ownerName, shared, updatedAt }
//   books/{bookId}/recipes/{id}    une recette (sans ses photos en taille réelle, avec une vignette)
//   books/{bookId}/photos/{id}     { recipeId, n, data }  une photo réduite (JPEG en data URL)
// bookId est un identifiant aléatoire de 24 caractères : c'est lui qui figure dans le lien de
// partage (?book=…). Quand le partage est coupé (shared: false), le lien ne montre plus rien.
// Les photos restent dans Firestore (pas de Firebase Storage, qui demande l'offre payante).

const PARAMS = new URLSearchParams(location.search);
const SHARE_ID = PARAMS.get('book');
const DEMO = !SHARE_ID && (PARAMS.has('demo') || !FIREBASE_CONFIG);

let fb = null;   // { auth, db } une fois Firebase lancé

const Store = {
  mode: SHARE_ID ? 'shared' : DEMO ? 'demo' : 'account',
  user: null,
  book: null,           // { id, owner, ownerName, shared }
  recipes: [],
  ready: false,
  error: null,
  listeners: new Set(),
  photoCache: new Map(),
  unsub: null,

  onChange(fn) { this.listeners.add(fn); },
  emit() { this.listeners.forEach(fn => fn()); },
  get readOnly() { return this.mode === 'shared'; },
  byId(id) { return this.recipes.find(r => r.id === id) || null; },
};

function newId(len = 20) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
}

function initFirebase() {
  if (fb || !FIREBASE_CONFIG || typeof firebase === 'undefined') return fb;
  firebase.initializeApp(FIREBASE_CONFIG);
  const db = firebase.firestore();
  // Copie locale des données : l'appli s'ouvre et s'utilise sans connexion,
  // les modifications partent dès que le réseau revient
  db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  fb = { auth: firebase.auth(), db };
  return fb;
}

// ----- Démarrage -----
function startStore() {
  if (Store.mode === 'demo') {
    Store.recipes = demoRecipes();
    Store.book = { id: 'demo', ownerName: 'Camille', shared: false };
    Store.ready = true;
    Store.emit();
    return;
  }
  if (!initFirebase()) {
    Store.error = 'noConfig';
    Store.ready = true;
    Store.emit();
    return;
  }
  if (Store.mode === 'shared') return startShared(SHARE_ID);
  fb.auth.onAuthStateChanged(user => {
    if (Store.unsub) { Store.unsub(); Store.unsub = null; }
    Store.user = user;
    Store.recipes = [];
    Store.book = null;
    Store.photoCache.clear();
    if (!user) { Store.ready = true; Store.emit(); return; }
    Store.ready = false;
    Store.emit();
    openOwnBook(user).catch(e => { console.error(e); Store.error = 'load'; Store.ready = true; Store.emit(); });
  });
}

async function openOwnBook(user) {
  const userRef = fb.db.collection('users').doc(user.uid);
  const snap = await userRef.get();
  let bookId = snap.exists ? snap.data().bookId : null;
  const name = (snap.exists && snap.data().name) || user.displayName || '';
  if (!bookId) {
    bookId = newId(24);
    await fb.db.collection('books').doc(bookId).set({ owner: user.uid, ownerName: name, shared: false, updatedAt: Date.now() });
    await userRef.set({ bookId, name }, { merge: true });
  }
  const bookRef = fb.db.collection('books').doc(bookId);
  const bookSnap = await bookRef.get();
  Store.book = { id: bookId, ...bookSnap.data() };
  Store.unsub = bookRef.collection('recipes').onSnapshot(qs => {
    Store.recipes = qs.docs.map(d => ({ id: d.id, ...d.data() }));
    Store.ready = true;
    Store.emit();
  }, e => { console.error(e); Store.error = 'load'; Store.ready = true; Store.emit(); });
}

async function startShared(bookId) {
  try {
    const bookSnap = await fb.db.collection('books').doc(bookId).get();
    if (!bookSnap.exists || !bookSnap.data().shared) throw new Error('not shared');
    Store.book = { id: bookId, ...bookSnap.data() };
    const qs = await fb.db.collection('books').doc(bookId).collection('recipes').get();
    Store.recipes = qs.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn(e);
    Store.error = 'shareGone';
  }
  Store.ready = true;
  Store.emit();
}

// ----- Compte -----
async function signIn(email, password) { await fb.auth.signInWithEmailAndPassword(email, password); }
async function signUp(email, password, name) {
  const cred = await fb.auth.createUserWithEmailAndPassword(email, password);
  if (name) await cred.user.updateProfile({ displayName: name });
  await fb.db.collection('users').doc(cred.user.uid).set({ name: name || '' }, { merge: true });
}
async function resetPassword(email) { await fb.auth.sendPasswordResetEmail(email); }
// Appareil partagé : à la déconnexion, on efface aussi la copie locale gardée pour le hors connexion
async function signOut() {
  await fb.auth.signOut();
  await clearLocalCopy();
  location.reload();
}
async function clearLocalCopy() {
  try { await fb.db.terminate(); await fb.db.clearPersistence(); } catch (e) { console.warn('Copie locale non effacée :', e); }
}

// Suppression du compte : recettes, photos, carnet, fiche du compte, puis le compte lui-même.
// Firebase exige une connexion récente : on redemande le mot de passe. Il faut être en ligne,
// sinon les suppressions resteraient en attente sur l'appareil.
async function deleteAccount(password) {
  if (!navigator.onLine) { const e = new Error('offline'); e.code = 'network'; throw e; }
  const user = fb.auth.currentUser;
  await user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email, password));
  if (Store.unsub) { Store.unsub(); Store.unsub = null; }
  const book = bookRef();
  for (const sub of ['photos', 'recipes']) await deleteAllDocs(book.collection(sub));
  await book.delete();
  await fb.db.collection('users').doc(user.uid).delete();
  await user.delete();
  await clearLocalCopy();
  location.reload();
}
async function deleteAllDocs(col) {
  for (;;) {
    const qs = await col.limit(300).get({ source: 'server' });
    if (qs.empty) return;
    const batch = fb.db.batch();
    qs.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
  }
}

// ----- Recettes -----
function bookRef() { return fb.db.collection('books').doc(Store.book.id); }

// photos : liste finale de la recette, chaque élément { id } (photo déjà enregistrée)
// ou { data } (nouvelle photo, data URL réduite). Renvoie l'identifiant de la recette.
async function saveRecipe(recipe, photos) {
  const now = Date.now();
  const id = recipe.id || newId();
  const photoIds = photos.map(p => p.id || newId());
  const kept = photos.filter(p => p.id).map(p => p.id);
  const toWrite = photos.map((p, n) => p.id ? null : { id: photoIds[n], data: p.data, n }).filter(Boolean);
  const previous = Store.byId(id);
  const removed = ((previous && previous.photoIds) || []).filter(pid => !kept.includes(pid));
  const first = photos[0];
  let thumb = recipe.thumb || null;
  if (!first) thumb = null;
  else if (!first.id || !previous || (previous.photoIds || [])[0] !== first.id) thumb = await makeThumb(first.data || await photoData(first.id));
  const data = { ...recipe, photoIds, thumb, updatedAt: now, createdAt: recipe.createdAt || now };
  delete data.id;

  if (Store.mode === 'demo') {
    const full = { ...data, id };
    toWrite.forEach(p => Store.photoCache.set(p.id, p.data));
    const i = Store.recipes.findIndex(r => r.id === id);
    if (i >= 0) Store.recipes[i] = full; else Store.recipes.unshift(full);
    Store.emit();
    return id;
  }
  const ref = bookRef();
  const batch = fb.db.batch();
  toWrite.forEach(p => {
    batch.set(ref.collection('photos').doc(p.id), { recipeId: id, n: p.n, data: p.data });
    Store.photoCache.set(p.id, p.data);
  });
  removed.forEach(pid => { batch.delete(ref.collection('photos').doc(pid)); Store.photoCache.delete(pid); });
  batch.set(ref.collection('recipes').doc(id), data);
  batch.update(ref, { updatedAt: now });
  // Sans connexion, la promesse n'aboutit qu'au retour du réseau : on n'attend pas,
  // la copie locale (et donc l'écran) est déjà à jour
  batch.commit().catch(e => { console.error(e); toast(t('saveFailed'), true); });
  return id;
}

async function deleteRecipe(id) {
  const r = Store.byId(id);
  if (Store.mode === 'demo') {
    Store.recipes = Store.recipes.filter(x => x.id !== id);
    Store.emit();
    return;
  }
  const ref = bookRef();
  const batch = fb.db.batch();
  ((r && r.photoIds) || []).forEach(pid => batch.delete(ref.collection('photos').doc(pid)));
  batch.delete(ref.collection('recipes').doc(id));
  batch.commit().catch(e => { console.error(e); toast(t('saveFailed'), true); });
}

async function photoData(pid) {
  if (Store.photoCache.has(pid)) return Store.photoCache.get(pid);
  if (Store.mode === 'demo') return null;
  const snap = await fb.db.collection('books').doc(Store.book.id).collection('photos').doc(pid).get();
  const data = snap.exists ? snap.data().data : null;
  if (data) Store.photoCache.set(pid, data);
  return data;
}

async function setShared(shared) {
  Store.book.shared = shared;
  if (Store.mode === 'demo') { Store.emit(); return; }
  const name = (Store.user && Store.user.displayName) || Store.book.ownerName || '';
  await bookRef().update({ shared, ownerName: name, updatedAt: Date.now() });
  Store.emit();
}

function shareLink() {
  return `${location.origin}${location.pathname}?book=${Store.book.id}`;
}

// Sauvegarde complète (recettes et photos) dans un fichier JSON
async function exportBackup() {
  const recipes = [];
  for (const r of Store.recipes) {
    const photos = [];
    for (const pid of r.photoIds || []) { const d = await photoData(pid); if (d) photos.push(d); }
    const copy = { ...r, photos };
    delete copy.thumb; delete copy.photoIds;
    recipes.push(copy);
  }
  return { app: 'my-recipe-book', version: 1, exportedAt: new Date().toISOString(), recipes };
}

// Restauration d'une sauvegarde (lecture dans js/backup.js) : ajoute les recettes absentes, n'écrase rien.
// Renvoie { added, skipped }.
async function importBackup(data) {
  const { toAdd, skipped } = readBackup(data, Store.recipes.map(r => r.id));
  for (const { recipe, photos } of toAdd) await saveRecipe(recipe, photos);
  return { added: toAdd.length, skipped };
}
