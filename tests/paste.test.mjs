// Tests du pré-remplissage par texte collé (js/paste.js) : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { parseRecipeText, PASTE_PROMPT } = createRequire(import.meta.url)('../js/paste.js');

test('texte de ChatGPT en Markdown', () => {
  const r = parseRecipeText(`Voici une recette de crumble ! 🍏

## 🍐 Crumble pommes-poires

**Pour 6 personnes** · Préparation : 15 min · Cuisson : 35 min à 180 °C

### Ingrédients
**Pour les fruits :**
- 4 pommes
- 2 poires
**Pour la pâte :**
- 150 g de farine
- 100 g de sucre roux
- 100 g de beurre froid

### Préparation
1. Préchauffer le four à 180 °C.
2. Couper les fruits en dés.
3. **Étape 3 :** Sabler la farine, le sucre et le beurre.

### Astuces
- Doubler la cannelle.`);
  assert.equal(r.title, 'Crumble pommes-poires');
  assert.equal(r.servings, 6);
  assert.equal(r.prepMin, 15);
  assert.equal(r.cookMin, 35);
  assert.equal(r.temp, 180);
  assert.equal(r.category, 'dessert');
  assert.equal(r.ingredients, 'Pour les fruits :\n4 pommes\n2 poires\nPour la pâte :\n150 g de farine\n100 g de sucre roux\n100 g de beurre froid');
  assert.equal(r.steps, 'Préchauffer le four à 180 °C.\nCouper les fruits en dés.\nSabler la farine, le sucre et le beurre.');
  assert.match(r.notes, /Doubler la cannelle/);
});

test('format de la consigne', () => {
  const r = parseRecipeText(`Velouté de potimarron
Catégorie : entrée
Pour : 4 personnes
Préparation : 15 min
Cuisson : 25 min
Tags : automne, rapide

Ingrédients :
- 1 potimarron
- 75 cl de bouillon

Préparation :
1. Couper le potimarron.
2. Cuire 25 minutes puis mixer.

Astuces :
Graines de courge grillées.`);
  assert.equal(r.title, 'Velouté de potimarron');
  assert.equal(r.category, 'entree');
  assert.equal(r.servings, 4);
  assert.equal(r.prepMin, 15);
  assert.equal(r.cookMin, 25);
  assert.equal(r.temp, null);
  assert.deepEqual(r.tags, ['automne', 'rapide']);
  assert.equal(r.ingredients, '1 potimarron\n75 cl de bouillon');
  assert.equal(r.steps, 'Couper le potimarron.\nCuire 25 minutes puis mixer.');
  assert.equal(r.notes, 'Graines de courge grillées.');
});

test('texte anglais avec heures et thermostat', () => {
  const r = parseRecipeText(`Recipe: Gratin dauphinois
Serves 6
Prep time: 20 minutes
Cook time: 1 h 15
Ingredients
1.2 kg potatoes
50 cl milk
Method
Step 1: Slice the potatoes.
Step 2: Bake at gas mark 5 / th. 5.`);
  assert.equal(r.title, 'Gratin dauphinois');
  assert.equal(r.servings, 6);
  assert.equal(r.prepMin, 20);
  assert.equal(r.cookMin, 75);
  assert.equal(r.temp, 150);
  assert.equal(r.ingredients, '1.2 kg potatoes\n50 cl milk');
  assert.equal(r.steps, 'Slice the potatoes.\nBake at gas mark 5 / th. 5.');
});

test('texte sans intertitres', () => {
  const r = parseRecipeText(`Fondant au chocolat
200 g de chocolat noir
125 g de beurre
3 oeufs
Faire fondre le chocolat et le beurre au bain-marie, puis ajouter les oeufs un à un.
Enfourner 12 min à 200°C.`);
  assert.equal(r.title, 'Fondant au chocolat');
  assert.equal(r.ingredients, '200 g de chocolat noir\n125 g de beurre\n3 oeufs');
  assert.equal(r.steps.split('\n').length, 2);
  assert.equal(r.temp, 200);
  assert.equal(r.category, 'dessert');
});

test('une étape qui dit « pour 10 minutes » ne change pas les parts', () => {
  const r = parseRecipeText(`Riz\nIngrédients\n200 g de riz\nPréparation\nLaisser gonfler pour 10 minutes.`);
  assert.equal(r.servings, null);
});

test('« Pour 12 cookies » donne 12 parts et un dessert', () => {
  const r = parseRecipeText(`## Cookies\n**Pour 12 cookies** · Cuisson : 10 min\n### Ingrédients\n- 200 g de farine\n### Étapes\n1. Mélanger.`);
  assert.equal(r.servings, 12);
  assert.equal(r.category, 'dessert');
});

test('la consigne existe dans les deux langues', () => {
  assert.ok(PASTE_PROMPT.fr.includes('Ingrédients'));
  assert.ok(PASTE_PROMPT.en.includes('Ingredients'));
});
