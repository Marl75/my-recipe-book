// Tests de la lecture des sauvegardes (js/backup.js) : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { readBackup } = createRequire(import.meta.url)('../js/backup.js');

const file = recipes => ({ app: 'my-recipe-book', version: 1, recipes });
const tarte = { id: 'abc123', title: 'Tarte aux pommes', category: 'dessert', tags: ['automne'], rating: 4, servings: 6,
  prepMin: 20, cookMin: 35, temp: 180, ingredients: '4 pommes', steps: 'Cuire', notes: '', createdAt: 1700000000000,
  photos: ['data:image/jpeg;base64,AAAA'] };

test('refuse un fichier qui n\'est pas une sauvegarde', () => {
  assert.throws(() => readBackup({ recipes: [] }, []));
  assert.throws(() => readBackup(null, []));
  assert.throws(() => readBackup({ app: 'my-recipe-book' }, []));
});

test('ajoute une recette absente, avec ses photos et son identifiant', () => {
  const { toAdd, skipped } = readBackup(file([tarte]), []);
  assert.equal(skipped, 0);
  assert.equal(toAdd.length, 1);
  assert.equal(toAdd[0].recipe.id, 'abc123');
  assert.equal(toAdd[0].recipe.title, 'Tarte aux pommes');
  assert.deepEqual(toAdd[0].photos, [{ data: 'data:image/jpeg;base64,AAAA' }]);
});

test('n\'écrase pas une recette déjà dans le carnet et ne la double pas', () => {
  assert.equal(readBackup(file([tarte]), ['abc123']).toAdd.length, 0);
  assert.equal(readBackup(file([tarte, tarte]), []).toAdd.length, 1);
});

test('nettoie les champs inattendus', () => {
  const { toAdd } = readBackup(file([{ ...tarte, id: '../x', category: 'poison', rating: 9, owner: 'quelqu\'un',
    tags: Array(20).fill('t'), photos: ['javascript:alert(1)', 'data:image/png;base64,B'] }]), []);
  const r = toAdd[0].recipe;
  assert.equal(r.id, null);
  assert.equal(r.category, 'plat');
  assert.equal(r.rating, 0);
  assert.equal(r.tags.length, 15);
  assert.equal('owner' in r, false);
  assert.deepEqual(toAdd[0].photos, [{ data: 'data:image/png;base64,B' }]);
});

test('ignore une recette sans titre', () => {
  const { toAdd, skipped } = readBackup(file([{ title: '  ' }, { title: 'Soupe' }]), []);
  assert.equal(toAdd.length, 1);
  assert.equal(skipped, 1);
});
