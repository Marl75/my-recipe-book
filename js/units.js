// ===== INGRÉDIENTS : lecture des lignes, équivalences au verre doseur, parts =====
// Fonctions sans effet de bord, utilisées par app.js et vérifiées par tests/units.test.mjs.
//
// Une recette garde ses ingrédients tels qu'ils ont été tapés, une ligne par ingrédient :
//   150 g de farine            → quantité 150, unité g, reste « de farine »
//   4 pommes                   → quantité 4, sans unité
//   150 g de farine = 2 verres → équivalence écrite à la main (remplace celle calculée)
//   Pour la pâte :             → intertitre (ligne qui finit par deux-points)
// L'équivalence au verre doseur est calculée pour les ingrédients courants pesés en grammes
// (densités ci-dessous) et pour les liquides en cL, dL ou L. Le beurre se compte en plaquettes.

const UNIT_ALIASES = [
  // [unité affichée, formes reconnues (minuscules, sans accents, sans point final)]
  ['kg', ['kg', 'kilo', 'kilos', 'kilogramme', 'kilogrammes']],
  ['g', ['g', 'gr', 'gramme', 'grammes', 'grams', 'gram']],
  ['mg', ['mg']],
  ['L', ['l', 'litre', 'litres', 'liter', 'liters']],
  ['dL', ['dl']],
  ['cL', ['cl']],
  ['mL', ['ml']],
  ['c. à soupe', ['c. a soupe', 'c.a soupe', 'c a soupe', 'cuillere a soupe', 'cuilleres a soupe', 'c. a s', 'c.a.s', 'cas', 'cs', 'cuil. a soupe']],
  ['c. à café', ['c. a cafe', 'c.a cafe', 'c a cafe', 'cuillere a cafe', 'cuilleres a cafe', 'c. a c', 'c.a.c', 'cac', 'cc', 'cuil. a cafe']],
  ['tbsp', ['tbsp', 'tablespoon', 'tablespoons']],
  ['tsp', ['tsp', 'teaspoon', 'teaspoons']],
  ['cup', ['cup', 'cups']],
  ['oz', ['oz']],
  ['lb', ['lb', 'lbs']],
  ['pincée', ['pincee', 'pincees', 'pinch', 'pinches']],
  ['sachet', ['sachet', 'sachets']],
  ['gousse', ['gousse', 'gousses', 'clove', 'cloves']],
  ['tranche', ['tranche', 'tranches', 'slice', 'slices']],
  ['boîte', ['boite', 'boites', 'can', 'cans']],
  ['verre', ['verre', 'verres']],
  ['brin', ['brin', 'brins']],
  ['botte', ['botte', 'bottes']],
];

// Grammes par millilitre, mesurés au verre doseur (ingrédient versé sans tasser).
// Le premier mot-clé trouvé dans le nom gagne : les plus précis viennent d'abord.
const DENSITIES = [
  [['sucre glace', 'icing sugar', 'powdered sugar'], 0.55],
  [['sucre roux', 'cassonade', 'vergeoise', 'sucre complet', 'brown sugar'], 0.8],
  [['sucre', 'sugar'], 0.85],
  [['farine', 'flour'], 0.55],
  [['maizena', 'fecule', 'cornstarch'], 0.6],
  [['poudre d\'amande', 'amandes en poudre', 'amande en poudre', 'poudre de noisette', 'ground almond', 'almond flour'], 0.45],
  [['cacao', 'cocoa'], 0.45],
  [['flocons d\'avoine', 'flocons', 'oats'], 0.4],
  [['noix de coco', 'coco rapee', 'coconut'], 0.35],
  [['semoule', 'couscous', 'polenta'], 0.65],
  [['riz', 'rice', 'quinoa', 'lentille', 'lentil', 'boulgour', 'bulgur'], 0.85],
  [['pepites', 'chocolate chips'], 0.6],
  [['chapelure', 'breadcrumbs'], 0.45],
  [['raisins secs', 'raisins', 'cranberries', 'raisin'], 0.65],
  [['noix', 'amandes', 'noisettes', 'pistaches', 'cacahuetes', 'walnut', 'almonds', 'hazelnut', 'nuts'], 0.55],
  [['graines', 'seeds', 'sesame'], 0.6],
  [['pates', 'pasta', 'macaroni', 'coquillettes'], 0.45],
  [['lait en poudre', 'milk powder'], 0.5],
  [['fromage blanc', 'yaourt', 'yogurt', 'skyr', 'mascarpone', 'ricotta', 'creme fraiche', 'sour cream'], 1.05],
  [['levure', 'bicarbonate', 'baking powder', 'baking soda'], 0.9],
  [['sel', 'salt'], 1.2],
  [['parmesan', 'fromage rape', 'gruyere rape', 'emmental rape'], 0.4],
  [['miel', 'honey'], 1.4],
  [['huile', 'oil'], 0.92],
  [['lait', 'milk', 'eau', 'water', 'creme', 'cream', 'bouillon', 'stock', 'jus', 'juice', 'vin', 'wine', 'sirop', 'syrup', 'rhum', 'rum'], 1],
];
const BUTTER = ['beurre', 'butter'];
const PLAQUETTE = 250;   // grammes

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'");
}

const VULGAR = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

function parseNumber(s) {
  s = s.trim();
  let total = 0;
  const vulgar = s.match(/[½¼¾⅓⅔⅛]/);
  if (vulgar) { total += VULGAR[vulgar[0]]; s = s.replace(vulgar[0], '').trim(); if (!s) return total; }
  const frac = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (frac) return total + Number(frac[1]) / Number(frac[2]);
  const mixed = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? total + n : null;
}

const NUM_RE = /^\s*((?:\d+\s+)?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?\s*[½¼¾⅓⅔⅛]?|[½¼¾⅓⅔⅛])/;

function matchUnit(rest) {
  // Renvoie [unité affichée, longueur reconnue] pour le début de rest, ou null
  const n = norm(rest);
  let best = null;
  for (const [unit, forms] of UNIT_ALIASES) {
    for (const f of forms) {
      if (n.startsWith(f)) {
        const next = n.charAt(f.length);
        // l'unité doit être suivie d'une fin de mot (« g farine », « gr. », pas « gros »)
        if (next && /[a-z]/.test(next)) continue;
        if (!best || f.length > best[1]) best = [unit, f.length];
      }
    }
  }
  if (!best) return null;
  let len = best[1];
  if (rest.charAt(len) === '.') len++;   // « c. à s. », « gr. »
  return [best[0], len];
}

// Lit une ligne d'ingrédient. Renvoie {kind:'group', text} ou
// {kind:'item', qty, unit, rest, manualEq, raw}
function parseLine(raw) {
  const line = String(raw || '').trim();
  if (!line) return null;
  if (/[:：]$/.test(line)) return { kind: 'group', text: line.replace(/\s*[:：]$/, '') };
  let main = line, manualEq = null;
  const eq = line.split(/\s+=\s+|\s*≈\s*/);
  if (eq.length > 1) { main = eq[0].trim(); manualEq = eq.slice(1).join(' ').trim() || null; }
  const m = main.match(NUM_RE);
  if (!m) return { kind: 'item', qty: null, unit: null, rest: main, manualEq, raw: line };
  const qty = parseNumber(m[1]);
  let rest = main.slice(m[0].length).replace(/^\s+/, '');
  let unit = null;
  const u = matchUnit(rest);
  if (u) { unit = u[0]; rest = rest.slice(u[1]).replace(/^\s+/, ''); }
  return { kind: 'item', qty, unit, rest, manualEq, raw: line };
}

function parseIngredients(text) {
  return String(text || '').split('\n').map(parseLine).filter(Boolean);
}

// Étapes : une par ligne (numéros en tête retirés) ; une ligne qui finit par « : » est un intertitre
function parseSteps(text) {
  return String(text || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    if (/[:：]$/.test(l) && l.length < 60) return { kind: 'group', text: l.replace(/\s*[:：]$/, '') };
    return { kind: 'step', text: l.replace(/^\d+\s*[.)\-–]\s*/, '') };
  });
}

function densityFor(name) {
  const n = norm(name);
  for (const [keys, d] of DENSITIES) if (keys.some(k => n.includes(norm(k)))) return d;
  return null;
}

function isButter(name) {
  const n = norm(name);
  return BUTTER.some(k => n.includes(k)) && !n.includes('cacahuete') && !n.includes('peanut');
}

function grams(qty, unit) {
  if (qty == null) return null;
  if (unit === 'g') return qty;
  if (unit === 'kg') return qty * 1000;
  return null;
}

function millilitres(qty, unit) {
  if (qty == null) return null;
  if (unit === 'mL') return qty;
  if (unit === 'cL') return qty * 10;
  if (unit === 'dL') return qty * 100;
  if (unit === 'L') return qty * 1000;
  return null;
}

function roundMl(ml) {
  if (ml < 30) return Math.max(5, Math.round(ml / 5) * 5);
  if (ml < 200) return Math.round(ml / 5) * 5;
  return Math.round(ml / 10) * 10;
}

const FRACTIONS = [[1 / 8, '1/8'], [1 / 5, '1/5'], [1 / 4, '1/4'], [1 / 3, '1/3'], [2 / 5, '2/5'], [1 / 2, '1/2'],
  [3 / 5, '3/5'], [2 / 3, '2/3'], [3 / 4, '3/4'], [4 / 5, '4/5']];

function plaquetteText(g, lang) {
  const whole = Math.floor(g / PLAQUETTE + 0.05);
  const part = g / PLAQUETTE - whole;
  let frac = '';
  if (part > 0.08) {
    frac = FRACTIONS.reduce((a, b) => Math.abs(b[0] - part) < Math.abs(a[0] - part) ? b : a)[1];
    if (part > 0.9) { return plaquetteText((whole + 1) * PLAQUETTE, lang); }
  }
  const word = lang === 'en' ? 'block' : 'plaquette';
  if (!whole) return `${frac} ${lang === 'en' ? 'of a' : 'de'} ${word}`;
  const s = whole > 1 ? 's' : '';
  return frac ? `${whole} ${word}${s} ${frac}` : `${whole} ${word}${s}`;
}

// Équivalence d'un ingrédient lu par parseLine, pour factor fois la quantité.
// Renvoie {value, unit, text} (value et unit pour l'interrupteur g / verre) ou null.
function equivalence(item, factor = 1, lang = 'fr') {
  if (!item || item.kind !== 'item') return null;
  if (item.manualEq) {
    const m = item.manualEq.match(NUM_RE);
    if (m && factor !== 1) {
      const n = parseNumber(m[1]);
      if (n != null) return { text: formatQty(n * factor, null, lang) + item.manualEq.slice(m[0].trimEnd().length), manual: true };
    }
    return { text: item.manualEq, manual: true };
  }
  const q = item.qty == null ? null : item.qty * factor;
  const g = grams(q, item.unit);
  if (g != null) {
    if (isButter(item.rest)) return { text: plaquetteText(g, lang), short: plaquetteText(g, lang) };
    const d = densityFor(item.rest);
    if (d == null) return null;
    const ml = roundMl(g / d);
    return { value: ml, unit: 'mL', text: `${ml} mL ${lang === 'en' ? 'in a jug' : 'au verre'}` };
  }
  const ml = millilitres(q, item.unit);
  if (ml != null && item.unit !== 'mL') {
    const r = roundMl(ml);
    return { value: r, unit: 'mL', text: `${r} mL ${lang === 'en' ? 'in a jug' : 'au verre'}` };
  }
  return null;
}

const COUNT_UNITS = [null, 'pincée', 'sachet', 'gousse', 'tranche', 'boîte', 'verre', 'brin', 'botte', 'c. à soupe', 'c. à café', 'tbsp', 'tsp', 'cup'];

function formatNumber(n, lang = 'fr') {
  const s = String(Math.round(n * 100) / 100);
  return lang === 'fr' ? s.replace('.', ',') : s;
}

// Quantité arrondie de façon lisible : les pièces et cuillères au demi ou au quart,
// les grammes à 5 g près au-delà de 100 g
function formatQty(q, unit, lang = 'fr') {
  if (q == null) return '';
  if (COUNT_UNITS.includes(unit)) {
    const whole = Math.floor(q + 1e-9);
    const part = q - whole;
    const quarters = Math.round(part * 4);
    const thirds = Math.round(part * 3);
    let frac = '';
    if (Math.abs(part - thirds / 3) < 0.04 && (thirds === 1 || thirds === 2)) frac = thirds === 1 ? '⅓' : '⅔';
    else if (quarters === 4) return String(whole + 1);
    else frac = ['', '¼', '½', '¾'][quarters];
    if (!whole && !frac) return q > 0 ? '¼' : '0';
    return whole ? `${whole}${frac}` : frac;
  }
  if (unit === 'g' || unit === 'mL') {
    if (q >= 100) return String(Math.round(q / 5) * 5);
    if (q >= 10) return String(Math.round(q));
    return formatNumber(Math.round(q * 2) / 2, lang);
  }
  return formatNumber(q < 10 ? Math.round(q * 10) / 10 : Math.round(q), lang);
}

function scaleLabel(item, factor, lang = 'fr') {
  if (!item || item.qty == null) return '';
  const q = formatQty(item.qty * factor, item.unit, lang);
  return item.unit ? `${q} ${item.unit}` : q;
}

function formatMinutes(min, lang = 'fr') {
  min = Math.round(Number(min) || 0);
  if (!min) return '';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

// Thermostat des fours à gaz français : 30 °C par cran
function thermostat(celsius) {
  const t = Number(celsius);
  if (!t) return null;
  return Math.max(1, Math.min(10, Math.round(t / 30)));
}

if (typeof module !== 'undefined') {
  module.exports = { norm, parseNumber, parseLine, parseIngredients, parseSteps, densityFor, equivalence,
    formatQty, scaleLabel, formatMinutes, thermostat, plaquetteText };
}
