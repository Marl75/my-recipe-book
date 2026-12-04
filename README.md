# My Recipe Book

A progressive web app to keep your own recipes: photos you took, rating, tips, tags, starter / main / dessert, measuring-jug amounts for when you don't have scales, and a read-only link to lend your recipe book to someone. Available in English and French.

Same family as [My Collection](https://github.com/Marl75/mes-livres) and [Routine](https://github.com/Marl75/fitness-coach).

**Live app: [marl75.github.io/my-recipe-book](https://marl75.github.io/my-recipe-book/)** · **[demo without an account](https://marl75.github.io/my-recipe-book/?demo)** (sample recipe book, nothing is saved)

## Features

- **Recipe book**: two-column photo grid, search (title, ingredients, tags, tips; accents ignored), filters by category and tag, sorting (recent, best rated, A to Z, quickest)
- **Recipe card**: photos (up to 6, swipe), category, rating out of 5 (tap the stars), tags, a cooking box with temperature, gas mark and cooking time, ingredients on two columns with sub-headings (“For the topping:”), numbered steps, “My tips”
- **Servings**: − / + recalculates every amount, rounded sensibly (½ egg, 5 g steps above 100 g)
- **Weight / measuring jug switch**: amounts in grams are converted automatically from typical densities (flour, sugars, rice, cocoa, ground almonds, oats, nuts, liquids…), butter is counted in 250 g blocks. Nothing to type, no AI (`js/units.js`)
- **Fill in from text**: paste a recipe from ChatGPT, a website or a message and the form fills itself in (title, category, servings, times, temperature, ingredients, steps, tips, tags). It's read on the device with simple rules, no AI (`js/paste.js`). An optional instruction to copy into ChatGPT makes its answer easy to read
- **Photos** are shrunk on the phone before upload (JPEG, at most 1280 px, about 150–300 KB) and stored in Firestore, so the free Firebase plan is enough
- **Lend my recipe book**: one switch creates a read-only link; anyone with it can read, nobody can change anything; switching it off makes the link show nothing
- **Install on a phone** (web app manifest), **works offline** (service worker plus Firestore's local copy), **backup** download as JSON

## Stack

- Plain HTML, CSS and JavaScript, no build step
- [Firebase](https://firebase.google.com/) Authentication (email and password) and Firestore, project `my-recipe-book-c8lff`; security rules in `firestore.rules`, deployed with `firebase deploy --only firestore:rules`
- Without a Firebase configuration (`js/config.js`), or with `?demo` in the address, the app opens in demo mode (`js/demo.js`)
- Language follows the browser; `?lang=en` or `?lang=fr` forces it, and the choice made in the menu is remembered

## Data model

```
users/{uid}                  { bookId, name }
books/{bookId}               { owner, ownerName, shared, updatedAt }    bookId = the share link
books/{bookId}/recipes/{id}  title, category, tags, rating, servings, prepMin, cookMin, temp,
                             ingredients (text, one per line), steps (text), notes, thumb, photoIds
books/{bookId}/photos/{id}   { recipeId, n, data }
```

## Development

- **Run locally**: `python3 -m http.server 8000`, then open http://localhost:8000/?demo
- **Tests**: `node --test tests/*.test.mjs` (ingredient parsing, measuring-jug conversions, servings, pasted-text reading, backup restore)
- **Icons**: drawn in `icon.svg` (wooden spoon on white); the PNGs are exported with `tools/export-icons.html` (open it through a local server)
- The previous attempt (Instagram import, “Cookbook”) is kept on the `dev` branch
