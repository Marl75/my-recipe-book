# Recettes : plan de construction (étape 2)

Design retenu : **B · Étal** (`design/b-etal.html`). Ce plan attend ton accord avant toute ligne de code.

## 0. Ce que je changerais au cahier des charges

1. **La grille de B a besoin d'images, et Instagram n'en donne pas.** L'export ne contient pas de miniatures. L'oEmbed demande une application Meta validée, et je ne compte pas sur lui pour les miniatures (à vérifier à l'étape 5). Je propose donc deux solutions :
   - une **tuile typographique soignée** quand il n'y a pas de photo : le titre en grand, sur une couleur liée au type de plat. La grille reste belle avec 0 photo sur 102 ;
   - l'ajout d'une capture d'écran en un geste depuis la fiche. L'image est réduite sur le téléphone avant l'envoi (WebP, environ 100 Ko).
2. **iPhone : pas de détection automatique du presse-papiers.** Safari n'autorise la lecture du presse-papiers qu'après un geste. À l'ouverture, l'appli affichera donc un bouton « Coller le lien » (un tap, puis le « Coller » d'iOS). Le Raccourci iOS reste la voie principale.
3. **L'import ne peut pas « continuer appli fermée »** sans infrastructure lourde (file de tâches côté serveur). Je propose un import par lots de 5 lancé depuis l'appli, qui **reprend où il s'était arrêté** à la réouverture. La maquette promettait trop, je corrigerai le texte.
4. **Données dans des sous-collections**, contrairement à Collection, qui range tout dans un seul document par compte. Une fiche avec sa légende pèse 3 à 5 Ko. Au-delà d'environ 250 recettes, on dépasserait la limite de 1 Mo par document Firestore.
5. **Photos dans Firebase Storage.** Cela demande l'offre Blaze, déjà nécessaire pour les Cloud Functions.

## 1. Modèle de données (Firestore)

```
users/{uid}/recipes/{code}     code = identifiant du lien Instagram (/reel/<code>/) → anti-doublon naturel
                               fiche sans lien : identifiant aléatoire
users/{uid}/meta/settings      langue, préférences
users/{uid}/meta/shopping      liste de courses : [{name, qty, unit, recipeIds, done}]
users/{uid}/imports/{id}       import en cours : collection, total, faits, coût, statut (pour reprendre)
usage/{uid}                    stats d'usage pour Marl75/admin (même format que Collection)
extractUsage/{uid}, extractDaily/{jour}   quota et coûts, écrits seulement par la fonction serveur
```

Une recette :

```
url, kind (reel|post), owner {username, name, bioUrl}, caption (légende réparée), hashtags[]
source: export|share|manual, importedAt, updatedAt
status: todo | ready | tested        rating (1-5), redo (bool), note (texte perso)
title, photo (chemin Storage ou null), servings, prepMin, cookMin, totalMin
ingredients: [{name, canonical, qty (nombre|null), unit, note, uncertain}]
steps: [{text, timerMin|null}]
tags: {course, cuisine, diet[], season[], difficulty}   (proposés par Claude, modifiables)
extraction: {model, at, verdict: complete|partial|video_only|comment_to_receive|not_recipe,
             uncertain: [champs], why}
```

`canonical` (« courgette » pour « 2 petites courgettes bio ») sert à la recherche « avec ce que j'ai » et au regroupement des courses.

Règles : chaque compte ne lit et n'écrit que `users/{uid}/**`. Les règles vérifient le format des champs, et le quota et les coûts ne sont pas modifiables depuis l'appli. Tout cela est testé par `tests/rules.cjs` sur l'émulateur Firebase. Pour Storage : `users/{uid}/photos/*`, images de 500 Ko maximum.

## 2. Écrans (design B)

- **Recettes** : grille 2 colonnes, recherche plein texte et pastilles de filtres combinables : type, moins de 30 min, régime, saison, statut. Il y a aussi le mode « Avec ce que j'ai » : tu saisis des ingrédients, les recettes sont triées par nombre d'ingrédients manquants, avec « il manque : … ». Toute la recherche se fait sur le téléphone (quelques centaines de fiches tiennent en mémoire), sans service externe.
- **Fiche** : photo ou tuile, portions avec recalcul (arrondi à l'unité pour ce qui se compte, comme « 2 œufs »), ingrédients et étapes, champs « à vérifier », note perso, statut et note sur 5, « à refaire », lien vers la vidéo, compte d'origine. L'édition se fait dans la fiche même.
- **Relecture** : « À relire » regroupe les fiches sorties de Claude. Tu valides ou corriges, puis la fiche passe en « prête ».
- **Mode cuisine** : toujours sombre, une étape par écran, minuteur quand l'étape donne une durée, ingrédients cochables. L'écran reste allumé grâce à l'API Wake Lock (à vérifier sur ton iPhone en appli installée).
- **Courses** : depuis une ou plusieurs fiches. Les ingrédients identiques sont fusionnés quand l'unité est la même, sinon ils restent côte à côte.
- **Ajouter** : export Instagram, lien, légende collée, captures d'écran.
- **Compte** : connexion, langue, export de sauvegarde, « Idées ou soucis ? » (comme dans Routine).

## 3. Les flux d'import

**Export Instagram, entièrement dans le navigateur.**
1. Tu glisses le .zip ou le .json. Le .zip est lu par une petite bibliothèque recopiée dans le dépôt (fflate, aucun envoi).
2. L'appli lit `saved_collections.json`, avec les champs lus par `label` ou `title`. Elle répare l'encodage et identifie chaque collection par sa position et sa date, pour que les deux « Sport » ne se confondent pas.
3. Tu choisis la collection. L'appli affiche : publications, déjà présentes (même code), sans lien (signalées), coût et durée estimés.
4. Les fiches brutes sont créées tout de suite : statut « à compléter », avec la légende visible. Tout est donc rangé avant même l'appel à Claude.
5. Claude les complète par lots de 5, avec une barre de progression et une reprise possible. Relancer l'import avec un export plus récent n'ajoute que les nouvelles publications.

**Android** : `share_target` dans le manifest, comme Collection. Instagram partage le lien seul, et la fiche s'ouvre avec le lien rempli.

**iPhone** : un Raccourci « Ajouter à Recettes », disponible dans la feuille de partage. Il ouvre `…/recettes/?add=<lien>`, et je te fournis le lien d'installation et un mode d'emploi. En secours, le bouton « Coller le lien ».

**Récupération automatique de la légende** : un essai côté serveur via les balises Open Graph de la page publique, sans identifiants. Il est considéré comme fragile, et en cas d'échec l'appli demande de coller la légende ou d'ajouter des captures.

## 4. Extraction par Claude (Cloud Function `extractRecipes`)

- **Appel** : `onCall` en Node 22, avec la clé Anthropic dans Secret Manager, comme `mes-livres/functions/`.
- **Entrée** : jusqu'à 5 publications `{code, caption, owner, hashtags}`, ou une publication avec du texte collé et jusqu'à 4 captures réduites.
- **Modèle** : `claude-sonnet-5-5`, avec une sortie au format JSON imposé par un schéma (`output_config.format`, comme Collection) et un effort `low`. Ce réglage est à valider sur l'essai de 10 recettes. Le repli automatique en cas de refus du modèle (`fallbacks`) est activé.
- **Consignes données à Claude** :
  - n'utiliser que le texte et les images fournis ;
  - quantité absente → `qty: null` et `uncertain: true`, jamais de devinette ;
  - recette seulement dans la vidéo, ou « commente RECETTE » → fiche « à compléter » avec la raison ;
  - les tags et le titre peuvent être proposés et sont affichés comme tels ;
  - les fiches sont rédigées dans la langue choisie.
- **Sortie** : un tableau de fiches au format du §1, plus `verdict` et `why`. La fonction vérifie le JSON avant de le renvoyer, et c'est l'appli qui écrit les fiches.
- **Quota** : un nombre de recettes par jour et par compte, par exemple 150, pour que ton import passe en une fois. Il y a aussi un plafond global en euros par jour. Les tokens et le coût sont suivis comme dans Collection (`usage/{uid}` et `extractDaily/{jour}`).
- **Coût estimé pour tes 102 recettes : environ 1 €.** Le calcul suppose 21 appels, environ 70 000 tokens en entrée et 100 000 en sortie, au tarif de Sonnet 5.5 (2 $ et 10 $ par million de tokens). L'API Batches diviserait ce coût par deux, mais avec des délais et plus de code : pas utile pour cette somme.
- **Avant le grand import** : un essai sur 10 de tes vraies légendes (environ 0,10 €, avec ton accord), pour régler les consignes. Je te montre le résultat fiche par fiche.

## 5. Étapes livrables

Après chaque étape : je te montre l'appli dans le navigateur, je lance le test `?demo&smoke` et je te dis ce qui n'est pas vérifié.

1. **Mode démo, sans compte** : squelette PWA (manifest, service worker, icônes), FR/EN avec `?lang=`, design B, 20 recettes inventées. Bibliothèque, recherche, filtres, « avec ce que j'ai », fiche avec portions, mode cuisine, courses, test smoke.
2. **Import de l'export dans le navigateur** : lecture du zip ou du json, choix de la collection, encodage, doublons, entrées sans lien, fiches brutes. Tests Node du lecteur sur un faux export inventé.
3. **Firebase** : Auth (email et mot de passe), Firestore, Storage pour les photos, fonctionnement hors ligne, règles avec `tests/rules.cjs`, stats d'usage. Le projet Firebase n'est créé qu'avec ton accord.
4. **Extraction par Claude** : fonction, quota, coût estimé, progression et reprise, écran de relecture. Puis l'essai sur 10 de tes légendes.
5. **Ajout au fil de l'eau** : partage Android, Raccourci iOS, bouton Coller, captures lues par Claude, essai Open Graph.
6. **Finitions** : politique de confidentialité (légendes envoyées à Claude, photos stockées), Content-Security-Policy, README, scripts `release.sh` et `bump-version.sh`, branche `dev` et version bêta. Pour l'ajout de Recettes à `Marl75/admin`, il faut toucher à l'autre dépôt : je te le proposerai à part. Rien n'est publié ni poussé sans ta demande.

Hors V1 (noté) : planning de la semaine, partage d'une recette par lien, serveur MCP « que cuisiner ce soir ».
