// Tests des fonctions d'ingrédients (js/units.js) : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const u = createRequire(import.meta.url)('../js/units.js');

test('lit quantité, unité et reste', () => {
  assert.deepEqual(pick(u.parseLine('150 g de farine')), [150, 'g', 'de farine']);
  assert.deepEqual(pick(u.parseLine('150g farine')), [150, 'g', 'farine']);
  assert.deepEqual(pick(u.parseLine('4 pommes')), [4, null, 'pommes']);
  assert.deepEqual(pick(u.parseLine('1 c. à café de cannelle')), [1, 'c. à café', 'de cannelle']);
  assert.deepEqual(pick(u.parseLine('2 c. à s. d\'huile')), [2, 'c. à soupe', 'd\'huile']);
  assert.deepEqual(pick(u.parseLine('1/2 citron')), [0.5, null, 'citron']);
  assert.deepEqual(pick(u.parseLine('½ citron')), [0.5, null, 'citron']);
  assert.deepEqual(pick(u.parseLine('1,5 kg de pommes de terre')), [1.5, 'kg', 'de pommes de terre']);
  assert.deepEqual(pick(u.parseLine('20 cl de crème')), [20, 'cL', 'de crème']);
  assert.deepEqual(pick(u.parseLine('3 gros oeufs')), [3, null, 'gros oeufs']);
  assert.deepEqual(pick(u.parseLine('sel, poivre')), [null, null, 'sel, poivre']);
  assert.equal(u.parseLine('Pour la pâte :').kind, 'group');
});

test('équivalences au verre doseur', () => {
  assert.equal(u.equivalence(u.parseLine('150 g de farine')).value, 270);
  assert.equal(u.equivalence(u.parseLine('100 g de sucre roux')).value, 125);
  assert.equal(u.equivalence(u.parseLine('100 g de sucre')).value, 120);
  assert.equal(u.equivalence(u.parseLine('20 cl de crème')).value, 200);
  assert.equal(u.equivalence(u.parseLine('100 g de beurre froid')).text, '2/5 de plaquette');
  assert.equal(u.equivalence(u.parseLine('250 g de beurre')).text, '1 plaquette');
  assert.equal(u.equivalence(u.parseLine('4 pommes')), null);
  assert.equal(u.equivalence(u.parseLine('200 g de chocolat noir')), null);
  assert.equal(u.equivalence(u.parseLine('150 g de farine = 2 verres')).text, '2 verres');
  assert.equal(u.equivalence(u.parseLine('150 g de farine = 2 verres'), 2).text, '4 verres');
});

test('parts et arrondis', () => {
  assert.equal(u.scaleLabel(u.parseLine('4 pommes'), 1.5), '6');
  assert.equal(u.scaleLabel(u.parseLine('3 oeufs'), 0.5), '1½');
  assert.equal(u.scaleLabel(u.parseLine('150 g de farine'), 4 / 6), '100 g');
  assert.equal(u.scaleLabel(u.parseLine('1 c. à café de cannelle'), 0.5), '½ c. à café');
  assert.equal(u.formatMinutes(35), '35 min');
  assert.equal(u.formatMinutes(90), '1 h 30');
  assert.equal(u.thermostat(180), 6);
});

test('étapes', () => {
  const s = u.parseSteps('1. Préchauffer\n\nPour la pâte :\n2) Sabler');
  assert.deepEqual(s.map(x => x.kind + ':' + x.text), ['step:Préchauffer', 'group:Pour la pâte', 'step:Sabler']);
});

function pick(i) { return [i.qty, i.unit, i.rest]; }
