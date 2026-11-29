// ===== PRÉ-REMPLISSAGE D'UNE FICHE À PARTIR D'UN TEXTE COLLÉ =====
// Sans IA : on repère les intertitres (Ingrédients, Préparation, Astuces…), les lignes qui
// commencent par une quantité, les étapes numérotées, et les informations comme « pour 6
// personnes », « cuisson : 35 min », « 180 °C » ou « dessert ». Marche avec un texte de
// ChatGPT, d'un site de recettes ou d'un message, en français ou en anglais.
// Fonctions sans effet de bord, vérifiées par tests/paste.test.mjs.

const SECTION_WORDS = {
  ingredients: ['ingredients', 'ingredient', 'il vous faut', 'il te faut', 'liste des courses', 'what you need', 'you will need'],
  steps: ['preparation', 'etapes', 'etape', 'instructions', 'deroulement', 'realisation', 'la recette', 'recette', 'method', 'directions', 'steps', 'how to make', 'procede'],
  notes: ['astuces', 'astuce', 'conseils', 'conseil', 'notes', 'note', 'remarques', 'variantes', 'variante', 'tips', 'tip', 'serving suggestion', 'suggestion', 'pour servir', 'a savoir', 'mes astuces', 'bon appetit'],
  ignore: ['informations', 'infos', 'details', 'temps', 'materiel', 'ustensiles', 'equipment', 'nutrition', 'valeurs nutritionnelles'],
};

function pNorm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'");
}

// Retire la mise en forme Markdown et les puces d'une ligne
function cleanLine(line) {
  return line
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1')
    .replace(/^\s*[-*•·–—▪︎◦✔️✅☐]\s+/u, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]️?\s*/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Une ligne est un intertitre si elle est courte et que son début est un mot de section
function sectionOf(raw) {
  const line = cleanLine(raw);
  const n = pNorm(line).replace(/[:：.!]+$/, '').replace(/\(.*\)/, '').trim();
  if (!n || n.length > 45) return null;
  for (const [kind, words] of Object.entries(SECTION_WORDS)) {
    for (const w of words) {
      if (n === w || n.startsWith(w + ' ') || n.startsWith(w + ':')) {
        // « Préparation : 15 min » est une durée, pas un intertitre
        if (/\d/.test(n) && kind !== 'ingredients') return null;
        if (kind === 'ingredients' && /\d+\s*(g|kg|ml|cl)\b/.test(n)) return null;
        return kind;
      }
    }
  }
  return null;
}

function toMinutes(s) {
  const n = pNorm(s);
  let min = 0, found = false;
  const h = n.match(/(\d+(?:[.,]\d+)?)\s*(?:h|heures?|hours?|hrs?)\b\s*(\d+)?/);
  if (h) { min += Math.round(parseFloat(h[1].replace(',', '.')) * 60) + (h[2] ? Number(h[2]) : 0); found = true; }
  const m = n.match(/(\d+)\s*(?:min|minutes?|mn)\b/);
  if (m && !(h && h[2])) { min += Number(m[1]); found = true; }
  return found ? min : null;
}

// Informations repérées dans une ligne (parts, temps, température, catégorie, tags)
function readMeta(line, out) {
  const n = pNorm(line);
  let used = false;
  const serv = n.match(/(?:pour|serves?|makes?|portions?|parts?|personnes?|for)\s*:?\s*(\d+)\s*(?:a\s*\d+\s*)?(personnes?|parts?|portions?|people|servings?|pers\.?)?/)
    || n.match(/(\d+)\s*(personnes?|parts?|portions?|people|servings?|pers\.?)\b/);
  if (serv && (serv[2] || /serves?|portions?|parts?|personnes?/.test(serv[0]))) { out.servings = out.servings || Number(serv[1]); used = true; }
  // « Pour 12 cookies », « Makes 24 » : seulement en début de morceau de ligne,
  // pour ne pas lire « laisser gonfler pour 10 minutes » comme 10 parts
  else if (!serv || !serv[2]) {
    for (const part of n.split(/[·|•;,]/)) {
      const m = part.trim().match(/^(?:pour|for|makes|serves|donne)\s*:?\s*(\d+)\b(?!\s*(?:min|minutes?|h|heures?|hours?|s|sec|°))/);
      if (m) { out.servings = out.servings || Number(m[1]); used = true; break; }
    }
  }
  const prep = n.match(/(?:preparation|prep(?:aration)? time|prep)\b\s*[:：]?\s*([^|·,;]*?\d[^|·,;]*)/);
  if (prep) { const v = toMinutes(prep[1]); if (v != null) { out.prepMin = out.prepMin ?? v; used = true; } }
  const cook = n.match(/(?:cuisson|temps de cuisson|cook(?:ing)? time|cooking|cook|bake|baking|four)\b\s*[:：]?\s*([^|·,;]*?\d[^|·,;]*)/);
  if (cook) { const v = toMinutes(cook[1]); if (v != null) { out.cookMin = out.cookMin ?? v; used = true; } }
  const temp = n.match(/(\d{2,3})\s*°\s*c?\b/) || n.match(/(\d{2,3})\s*degres/);
  if (temp) { out.temp = out.temp ?? Number(temp[1]); used = true; }
  else {
    const th = n.match(/(?:th\.?|thermostat)\s*(\d{1,2})\b/);
    if (th) { out.temp = out.temp ?? Number(th[1]) * 30; used = true; }
    const f = n.match(/(\d{3})\s*°?\s*f\b/);
    if (f) { out.temp = out.temp ?? Math.round((Number(f[1]) - 32) * 5 / 9 / 5) * 5; used = true; }
  }
  const cat = n.match(/(?:categorie|category|type(?: de plat)?|course)\s*[:：]\s*(\w+)/);
  if (cat) { const c = catWord(cat[1]); if (c) { out.category = c; used = true; } }
  const tags = line.match(/^\s*(?:tags?|mots[- ]cl[ée]s|keywords)\s*[:：]\s*(.+)$/i);
  if (tags) { out.tags = tags[1].split(/[,;#]/).map(x => x.trim().toLowerCase()).filter(Boolean).slice(0, 15); used = true; }
  return used;
}

function catWord(w) {
  w = pNorm(w);
  if (/^(entree|starter|appetizer|apero|aperitif)/.test(w)) return 'entree';
  if (/^(plat|main|dish|dinner|diner|dejeuner|lunch)/.test(w)) return 'plat';
  if (/^(dessert|gouter|sweet|patisserie|gateau|cake)/.test(w)) return 'dessert';
  return null;
}

function guessCategory(text) {
  const n = pNorm(text);
  if (/\b(desserts?|gateaux?|tartes? (au|aux) (citron|chocolat|pommes|fraises|poires|framboises)|tarte tatin|crumbles?|cookies?|mousses? au chocolat|brownies?|cakes?|muffins?|cupcakes?|clafoutis|fondants?|creme brulee|tiramisu|panna cotta|crepes?|madeleines?|biscuits?|financiers?|sables?|macarons?|gaufres?|glaces?|sorbets?|cheesecake|pancakes?|banana bread|riz au lait|flan|ile flottante)\b/.test(n)) return 'dessert';
  if (/\b(entree|veloute|soupe|salade|tartare|gaspacho|starter|soup|salad|apero|verrine)\b/.test(n)) return 'entree';
  return null;
}

// Phrases d'introduction d'un assistant (« Voici une recette… », « Sure! Here's… »)
function isIntro(line) {
  return /^(voici|voila|bien s[uû]r|avec plaisir|here('s| is)|sure|of course|absolument|ok\b|d'accord)/i.test(line)
    || (/!$/.test(line) && line.length < 80 && !QTY_START.test(line));
}

function titleText(line) {
  return line.replace(/^(recette|recipe)\s*(de|du|des|:|-)?\s*/i, '').replace(/[:：]$/, '').trim();
}

// Titre : le premier intertitre Markdown avant les ingrédients, sinon la première ligne courte
// qui n'est ni une introduction, ni une information, ni une quantité
function findTitle(lines) {
  let fallback = '';
  for (const raw of lines) {
    if (!raw.trim() || /^\s*([-*_=]\s*){3,}$/.test(raw)) continue;
    if (sectionOf(raw)) break;
    const line = cleanLine(raw);
    if (!line || isIntro(line)) continue;
    const tl = titleText(line);
    if (!tl || tl.length > 90 || QTY_START.test(tl) || readMeta(tl, { tags: [] })) continue;
    if (/^\s*#{1,6}\s/.test(raw) || /^\s*\*\*[^*]+\*\*\s*$/.test(raw)) return tl;
    if (!fallback) fallback = tl;
  }
  return fallback;
}

const QTY_START = /^\s*(\d|½|¼|¾|⅓|⅔|une?\s|deux\s|trois\s|quatre\s|cinq\s|six\s|a\s(?:few|pinch)|quelques\s|1\/2)/i;

function looksLikeIngredient(line) {
  if (QTY_START.test(line) && line.length < 90) return true;
  const n = pNorm(line);
  return line.length < 50 && /^(sel|poivre|huile|beurre|sucre|farine|salt|pepper|oil|butter|sugar|flour)\b/.test(n);
}

// Renvoie { title, category, tags, servings, prepMin, cookMin, temp, ingredients, steps, notes, found }
// ingredients, steps et notes sont du texte au format de la fiche (une ligne par élément)
function parseRecipeText(text) {
  const out = { title: '', category: null, tags: [], servings: null, prepMin: null, cookMin: null, temp: null };
  const ing = [], steps = [], notes = [], loose = [];
  let section = null;
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  out.title = findTitle(lines);
  let titleSkipped = false;

  for (const raw of lines) {
    if (!raw.trim() || /^\s*([-*_=]\s*){3,}$/.test(raw)) continue;
    const kind = sectionOf(raw);
    if (kind) {
      section = kind;
      // « Ingrédients (pour 6 personnes) : »
      readMeta(cleanLine(raw), out);
      continue;
    }
    const isHeading = /^\s*#{1,6}\s/.test(raw) || /^\s*\*\*[^*]+\*\*\s*:?\s*$/.test(raw);
    let line = cleanLine(raw);
    if (!line) continue;

    if (!titleSkipped && !section && titleText(line) === out.title) { titleSkipped = true; continue; }
    if (!section && isIntro(line)) continue;
    // Les informations (temps, parts…) sont lues partout ; une ligne d'informations
    // (pas une phrase) hors des étapes est consommée
    const meta = readMeta(line, out);
    if (meta && section !== 'steps' && section !== 'notes' && !/[.!]$/.test(line)) continue;
    if (meta && section === 'steps' && line.length < 60 && !/[.!]$/.test(line)) continue;

    if (section === 'ignore') continue;
    if (section === 'ingredients') {
      if (isHeading || (/:$/.test(line) && !QTY_START.test(line))) { ing.push(line.replace(/\s*:$/, '') + ' :'); continue; }
      ing.push(line.replace(/\s*\.$/, ''));
      continue;
    }
    if (section === 'steps') {
      if (isHeading && line.length < 60) { steps.push(line.replace(/\s*:$/, '') + ' :'); continue; }
      line = line.replace(/^\d+\s*[.)\-–:]\s*/, '').replace(/^(?:etape|étape|step)\s*\d+\s*[:.)\-–]?\s*/i, '');
      if (line) steps.push(line);
      continue;
    }
    if (section === 'notes') { notes.push(line); continue; }
    loose.push(line);
  }

  // Texte sans intertitres : on trie ligne par ligne
  if (!ing.length && !steps.length) {
    for (const l of loose) {
      if (looksLikeIngredient(l)) ing.push(l);
      else if (/^\s*\d+\s*[.)]/.test(l) || l.length > 60 || /[.!]$/.test(l)) steps.push(l.replace(/^\d+\s*[.)\-–:]\s*/, ''));
      else notes.push(l);
    }
  } else if (loose.length && !notes.length) {
    // Une phrase d'introduction avant les ingrédients : gardée dans les astuces
    notes.push(...loose);
  }

  out.category = out.category || guessCategory(out.title) || guessCategory(ing.join(' ') + ' ' + steps.join(' '));
  out.ingredients = ing.join('\n');
  out.steps = steps.join('\n');
  out.notes = notes.join('\n');
  out.found = ['title', 'servings', 'prepMin', 'cookMin', 'temp', 'category'].filter(k => out[k]).length
    + (ing.length ? 1 : 0) + (steps.length ? 1 : 0) + (notes.length ? 1 : 0) + (out.tags.length ? 1 : 0);
  return out;
}

// Consigne à copier dans ChatGPT (ou autre) pour obtenir une recette que l'appli lit sans erreur
const PASTE_PROMPT = {
  fr: `Mets cette recette exactement dans ce format, sans rien ajouter avant ni après :

Titre de la recette
Catégorie : entrée, plat ou dessert
Pour : X personnes
Préparation : X min
Cuisson : X min à X °C
Tags : mot1, mot2

Ingrédients :
- quantité unité ingrédient (une ligne par ingrédient, en grammes ou en mL si possible)

Préparation :
1. première étape
2. étape suivante

Astuces :
conseils, variantes`,
  en: `Put this recipe exactly in this format, with nothing before or after:

Recipe title
Category: starter, main or dessert
Serves: X people
Prep: X min
Cooking: X min at X °C
Tags: word1, word2

Ingredients:
- quantity unit ingredient (one line per ingredient, in grams or mL if possible)

Method:
1. first step
2. next step

Tips:
advice, variations`,
};

if (typeof module !== 'undefined') module.exports = { parseRecipeText, cleanLine, sectionOf, toMinutes, PASTE_PROMPT };
