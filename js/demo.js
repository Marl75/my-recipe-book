// ===== MODE DÉMO (?demo, ou sans configuration Firebase) =====
// Un carnet d'exemple, sans compte. Les modifications restent dans l'onglet ouvert :
// rien n'est enregistré, tout revient à l'état d'origine au rechargement.
// Les photos sont dessinées (SVG) pour ne rien télécharger.

const DEMO_ART = {
  crumble: ['#8f4f26', '#e1b56e', [[30, 35, 14, '#e8c27a'], [65, 55, 18, '#d9a75a'], [45, 72, 12, '#c98b45'], [72, 28, 9, '#f0d39a']]],
  soup: ['#3e4d36', '#6b7f5c', [[50, 50, 40, '#fff6e6'], [50, 50, 35, '#f0a040'], [44, 44, 4, '#fff6e6'], [56, 52, 3, '#5f7d3a']]],
  risotto: ['#2f3a44', '#4b5966', [[50, 50, 44, '#dddddd'], [50, 50, 39, '#efe2c4'], [40, 45, 7, '#7a5a3a'], [62, 58, 6, '#6b4d30'], [55, 38, 5, '#7a5a3a']]],
  tabbouleh: ['#a8916b', '#c9b38f', [[50, 50, 44, '#f3efe6'], [50, 50, 39, '#7fae4a'], [36, 40, 6, '#d94a3a'], [60, 60, 5, '#d94a3a'], [58, 36, 4, '#e8d27a']]],
  gratin: ['#c48a3a', '#e8c47b', [[38, 38, 11, '#c9862f'], [62, 60, 10, '#b5701f'], [55, 30, 7, '#d29a45'], [30, 66, 8, '#b5701f']]],
  choco: ['#b89a7a', '#d9c7b0', [[50, 50, 37, '#5a3322'], [50, 50, 31, '#3b2116'], [58, 42, 5, '#f2e6d8']]],
  tarte: ['#36505e', '#5d7d8f', [[50, 50, 42, '#e2b569'], [50, 50, 35, '#f3d64e'], [50, 50, 8, '#fff5c4']]],
  quiche: ['#55613e', '#7d8a5c', [[50, 50, 42, '#d9a75a'], [50, 50, 36, '#f1d48a'], [40, 44, 6, '#5f8a3a'], [60, 56, 5, '#b5553a']]],
};

function demoPhoto(kind) {
  const [a, b, circles] = DEMO_ART[kind];
  const c = circles.map(([x, y, r, f]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><rect width="100" height="80" fill="url(#g)"/><g transform="translate(0,-10)">${c}</g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const DEMO_DATA = [
  { art: 'crumble', category: 'dessert', rating: 5, servings: 6, prepMin: 15, cookMin: 35, temp: 180, days: 3,
    fr: { title: 'Crumble pommes-poires', tags: ['automne', 'famille'],
      ingredients: '4 pommes\n2 poires\n1 c. à café de cannelle\nPour la pâte :\n150 g de farine\n100 g de sucre roux\n100 g de beurre froid\n1 pincée de sel',
      steps: 'Préchauffer le four. Éplucher les fruits, les couper en dés et les répartir dans un plat beurré. Saupoudrer de cannelle.\nDans un saladier, sabler du bout des doigts la farine, le sucre, le sel et le beurre coupé en dés, jusqu\'à obtenir de grosses miettes.\nParsemer sur les fruits sans tasser et enfourner jusqu\'à ce que le dessus soit bien doré.',
      notes: 'Doubler la cannelle. Meilleur avec des Boskoop, et encore tiède avec une boule de glace vanille.' },
    en: { title: 'Apple and pear crumble', tags: ['autumn', 'family'],
      ingredients: '4 apples\n2 pears\n1 tsp cinnamon\nFor the topping:\n150 g flour\n100 g brown sugar\n100 g cold butter\n1 pinch of salt',
      steps: 'Preheat the oven. Peel and dice the fruit and spread it in a buttered dish. Sprinkle with cinnamon.\nIn a bowl, rub the flour, sugar, salt and diced butter together with your fingertips until you get large crumbs.\nScatter over the fruit without pressing down and bake until the top is golden.',
      notes: 'Double the cinnamon. Best with Bramley apples, still warm with a scoop of vanilla ice cream.' } },
  { art: 'soup', category: 'entree', rating: 4, servings: 4, prepMin: 15, cookMin: 25, temp: null, days: 8,
    fr: { title: 'Velouté de potimarron', tags: ['automne', 'rapide'],
      ingredients: '1 potimarron (environ 1 kg)\n1 oignon\n2 pommes de terre\n75 cl de bouillon de légumes\n20 cl de crème liquide\nSel, poivre, muscade',
      steps: 'Laver le potimarron (inutile de l\'éplucher), retirer les graines et le couper en morceaux.\nFaire revenir l\'oignon émincé dans une cocotte, ajouter le potimarron et les pommes de terre en cubes.\nCouvrir de bouillon et cuire à feu moyen jusqu\'à ce que tout soit tendre.\nMixer avec la crème, assaisonner et râper un peu de muscade.',
      notes: 'Quelques graines de courge grillées sur le dessus, et un filet d\'huile de noisette.' },
    en: { title: 'Red kuri squash soup', tags: ['autumn', 'quick'],
      ingredients: '1 red kuri squash (about 1 kg)\n1 onion\n2 potatoes\n75 cl vegetable stock\n20 cl single cream\nSalt, pepper, nutmeg',
      steps: 'Wash the squash (no need to peel it), remove the seeds and cut it into chunks.\nSoften the sliced onion in a casserole, then add the squash and diced potatoes.\nCover with stock and simmer over medium heat until everything is tender.\nBlend with the cream, season and grate over a little nutmeg.',
      notes: 'Toasted pumpkin seeds on top and a drizzle of hazelnut oil.' } },
  { art: 'risotto', category: 'plat', rating: 5, servings: 4, prepMin: 10, cookMin: 25, temp: null, days: 12,
    fr: { title: 'Risotto aux champignons', tags: ['hiver', 'végétarien'],
      ingredients: '300 g de riz arborio\n400 g de champignons de Paris\n1 échalote\n10 cl de vin blanc\n1 L de bouillon chaud\n50 g de parmesan râpé\n30 g de beurre',
      steps: 'Faire dorer les champignons émincés à la poêle, réserver.\nFaire suer l\'échalote dans un peu de beurre, ajouter le riz et le nacrer 2 minutes.\nDéglacer au vin blanc, puis ajouter le bouillon louche par louche en remuant, en attendant qu\'il soit absorbé.\nHors du feu, ajouter les champignons, le parmesan et le reste du beurre. Couvrir 2 minutes avant de servir.',
      notes: 'Le bouillon doit rester très chaud. Un peu de persil plat à la fin.' },
    en: { title: 'Mushroom risotto', tags: ['winter', 'vegetarian'],
      ingredients: '300 g arborio rice\n400 g button mushrooms\n1 shallot\n10 cl white wine\n1 L hot stock\n50 g grated parmesan\n30 g butter',
      steps: 'Brown the sliced mushrooms in a pan and set aside.\nSoften the shallot in a little butter, add the rice and toast it for 2 minutes.\nDeglaze with the wine, then add the stock one ladle at a time, stirring until each is absorbed.\nOff the heat, stir in the mushrooms, parmesan and remaining butter. Cover for 2 minutes before serving.',
      notes: 'Keep the stock very hot. A little flat-leaf parsley at the end.' } },
  { art: 'gratin', category: 'plat', rating: 4, servings: 6, prepMin: 20, cookMin: 75, temp: 160, days: 20,
    fr: { title: 'Gratin dauphinois', tags: ['hiver', 'famille'],
      ingredients: '1,2 kg de pommes de terre\n50 cl de lait entier\n25 cl de crème liquide\n1 gousse d\'ail\n20 g de beurre\nSel, poivre, muscade',
      steps: 'Éplucher les pommes de terre et les couper en fines rondelles, sans les laver.\nPorter le lait et la crème à frémissement avec l\'ail écrasé, saler, poivrer, ajouter la muscade.\nY cuire les rondelles 10 minutes en remuant délicatement.\nVerser dans un plat beurré et enfourner jusqu\'à ce que le dessus soit doré et le couteau entre sans résistance.',
      notes: 'Ne pas rincer les pommes de terre : c\'est l\'amidon qui fait le moelleux.' },
    en: { title: 'Gratin dauphinois', tags: ['winter', 'family'],
      ingredients: '1.2 kg potatoes\n50 cl whole milk\n25 cl single cream\n1 garlic clove\n20 g butter\nSalt, pepper, nutmeg',
      steps: 'Peel the potatoes and slice them thinly, without rinsing.\nBring the milk and cream to a simmer with the crushed garlic; season with salt, pepper and nutmeg.\nCook the slices in it for 10 minutes, stirring gently.\nPour into a buttered dish and bake until golden and a knife goes in easily.',
      notes: 'Don\'t rinse the potatoes: the starch is what makes it creamy.' } },
  { art: 'choco', category: 'dessert', rating: 5, servings: 6, prepMin: 10, cookMin: 12, temp: 200, days: 26,
    fr: { title: 'Fondant au chocolat', tags: ['rapide', 'chocolat'],
      ingredients: '200 g de chocolat noir\n125 g de beurre\n100 g de sucre\n3 œufs\n50 g de farine',
      steps: 'Faire fondre le chocolat et le beurre au bain-marie.\nFouetter les œufs avec le sucre, ajouter le chocolat fondu puis la farine.\nVerser dans des ramequins beurrés et enfourner : le centre doit rester tremblotant.',
      notes: 'Se prépare la veille : garder les ramequins au frais et ajouter 2 minutes de cuisson.' },
    en: { title: 'Chocolate fondant', tags: ['quick', 'chocolate'],
      ingredients: '200 g dark chocolate\n125 g butter\n100 g sugar\n3 eggs\n50 g flour',
      steps: 'Melt the chocolate and butter over a pan of simmering water.\nWhisk the eggs with the sugar, add the melted chocolate, then the flour.\nPour into buttered ramekins and bake: the centre should still wobble.',
      notes: 'Can be made the day before: keep the ramekins in the fridge and add 2 minutes of baking.' } },
  { art: 'tabbouleh', category: 'entree', rating: 3, servings: 4, prepMin: 25, cookMin: null, temp: null, days: 40,
    fr: { title: 'Taboulé libanais', tags: ['été', 'végétarien'],
      ingredients: '3 bottes de persil plat\n1 botte de menthe\n50 g de boulgour fin\n4 tomates\n1 oignon nouveau\n2 citrons\n6 c. à soupe d\'huile d\'olive',
      steps: 'Faire tremper le boulgour dans le jus des citrons 15 minutes.\nCiseler finement le persil et la menthe, couper les tomates en petits dés et émincer l\'oignon.\nMélanger le tout avec l\'huile d\'olive, saler et servir bien frais.',
      notes: 'Beaucoup plus d\'herbes que de boulgour : c\'est une salade de persil.' },
    en: { title: 'Lebanese tabbouleh', tags: ['summer', 'vegetarian'],
      ingredients: '3 bunches flat-leaf parsley\n1 bunch mint\n50 g fine bulgur\n4 tomatoes\n1 spring onion\n2 lemons\n6 tbsp olive oil',
      steps: 'Soak the bulgur in the lemon juice for 15 minutes.\nFinely chop the parsley and mint, dice the tomatoes and slice the onion.\nMix everything with the olive oil, season with salt and serve well chilled.',
      notes: 'Far more herbs than bulgur: it\'s a parsley salad.' } },
  { art: 'tarte', category: 'dessert', rating: 4, servings: 8, prepMin: 40, cookMin: 25, temp: 170, days: 55,
    fr: { title: 'Tarte au citron', tags: ['été'],
      ingredients: '1 pâte sablée\n3 citrons non traités\n3 œufs\n120 g de sucre\n80 g de beurre',
      steps: 'Cuire la pâte à blanc, couverte de papier cuisson et de légumes secs.\nChauffer le zeste et le jus des citrons avec le sucre et les œufs en fouettant jusqu\'à épaississement.\nHors du feu, incorporer le beurre en morceaux, verser sur le fond de tarte et laisser prendre au frais.',
      notes: 'À faire la veille. Une meringue italienne si j\'ai le courage.' },
    en: { title: 'Lemon tart', tags: ['summer'],
      ingredients: '1 sweet shortcrust pastry\n3 unwaxed lemons\n3 eggs\n120 g sugar\n80 g butter',
      steps: 'Blind-bake the pastry, covered with baking paper and baking beans.\nHeat the lemon zest and juice with the sugar and eggs, whisking until thick.\nOff the heat, whisk in the butter, pour into the tart case and chill until set.',
      notes: 'Make it the day before. Italian meringue if I feel brave.' } },
  { art: 'quiche', category: 'plat', rating: 4, servings: 6, prepMin: 15, cookMin: 35, temp: 180, days: 70,
    fr: { title: 'Quiche poireaux et chèvre', tags: ['rapide', 'végétarien'],
      ingredients: '1 pâte brisée\n3 poireaux\n150 g de chèvre frais\n3 œufs\n20 cl de crème\n10 cl de lait',
      steps: 'Émincer les poireaux et les faire fondre 15 minutes à la poêle avec un peu de beurre.\nBattre les œufs avec la crème et le lait, saler, poivrer.\nGarnir la pâte de poireaux et de chèvre émietté, verser l\'appareil et enfourner.',
      notes: 'Ajouter des noix concassées sur le dessus.' },
    en: { title: 'Leek and goat\'s cheese quiche', tags: ['quick', 'vegetarian'],
      ingredients: '1 shortcrust pastry\n3 leeks\n150 g soft goat\'s cheese\n3 eggs\n20 cl cream\n10 cl milk',
      steps: 'Slice the leeks and soften them in a pan with a little butter for 15 minutes.\nBeat the eggs with the cream and milk; season.\nFill the pastry with the leeks and crumbled cheese, pour over the egg mixture and bake.',
      notes: 'Add crushed walnuts on top.' } },
];

function demoRecipes() {
  const lang = currentLang();
  return DEMO_DATA.map((d, i) => {
    const pid = `demo-photo-${i}`;
    const photo = demoPhoto(d.art);
    Store.photoCache.set(pid, photo);
    const at = Date.now() - d.days * 86400000;
    const { art, days, fr, en, ...rest } = d;
    return { id: `demo-${i}`, ...rest, ...(lang === 'en' ? en : fr), photoIds: [pid], thumb: photo, createdAt: at, updatedAt: at };
  });
}
