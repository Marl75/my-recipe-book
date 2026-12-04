// Lecture d'un fichier de sauvegarde (« Télécharger une sauvegarde ») pour le restaurer.
// Restaurer n'écrase rien : seules les recettes absentes du carnet sont ajoutées, avec leur identifiant
// d'origine (restaurer deux fois le même fichier ne crée pas de doublons).
const BACKUP_CATS = ['entree', 'plat', 'dessert'];

// Renvoie { toAdd: [{ recipe, photos }], skipped } ou lève une erreur si le fichier n'est pas une sauvegarde.
function readBackup(data, existingIds) {
  if (!data || data.app !== 'my-recipe-book' || !Array.isArray(data.recipes)) throw new Error('not a backup');
  const have = new Set(existingIds);
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : null);
  const toAdd = [];
  let skipped = 0;
  for (const r of data.recipes) {
    if (!r || typeof r !== 'object') { skipped++; continue; }
    const title = str(r.title, 120).trim();
    const id = typeof r.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(r.id) ? r.id : null;
    if (!title || (id && have.has(id))) { skipped++; continue; }
    if (id) have.add(id);
    const recipe = {
      id,
      title,
      category: BACKUP_CATS.includes(r.category) ? r.category : 'plat',
      tags: (Array.isArray(r.tags) ? r.tags : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.slice(0, 30)).slice(0, 15),
      rating: [0, 1, 2, 3, 4, 5].includes(r.rating) ? r.rating : 0,
      servings: num(r.servings), prepMin: num(r.prepMin), cookMin: num(r.cookMin), temp: num(r.temp),
      ingredients: str(r.ingredients, 20000), steps: str(r.steps, 40000), notes: str(r.notes, 10000),
    };
    if (num(r.createdAt)) recipe.createdAt = r.createdAt;
    const photos = (Array.isArray(r.photos) ? r.photos : [])
      .filter(p => typeof p === 'string' && p.startsWith('data:image/') && p.length <= 900000)
      .slice(0, 6).map(p => ({ data: p }));
    toAdd.push({ recipe, photos });
  }
  return { toAdd, skipped };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { readBackup };
